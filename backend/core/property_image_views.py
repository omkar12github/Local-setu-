from django.db import transaction
from django.shortcuts import get_object_or_404

from rest_framework import serializers, status
from rest_framework.response import Response
from rest_framework.parsers import (
    MultiPartParser,
    FormParser,
)

from .models import (
    PropertyListing,
    PropertyImage,
)

from .property_permissions import (
    public_properties,
    owner_properties,
)

from .property_owner_views import (
    PropertyOwnerBaseView,
    lock_owner_property,
    require_approved_business,
    validate_record_version,
)

from .property_views import PublicPropertyBaseView

from .property_serializers import PropertyImageSerializer

from .property_image_utils import (
    MAX_PROPERTY_IMAGES,
    optimize_property_image,
    store_property_image,
    cleanup_property_image,
    serve_property_image,
)


# ==========================================
# IMAGE UPLOAD VALIDATION
# ==========================================

class PropertyImageUploadSerializer(
    serializers.Serializer
):

    image = serializers.FileField()

    alt_text = serializers.CharField(
        max_length=200,
        required=False,
        allow_blank=True,
        default="",
    )

    expected_updated_at = serializers.DateTimeField()


# ==========================================
# IMAGE REORDER VALIDATION
# ==========================================

class PropertyImageOrderSerializer(
    serializers.Serializer
):

    image_ids = serializers.ListField(
        child=serializers.IntegerField(
            min_value=1
        ),
        min_length=1,
        max_length=MAX_PROPERTY_IMAGES,
    )

    expected_updated_at = serializers.DateTimeField()

    def validate_image_ids(self, value):

        if len(value) != len(set(value)):
            raise serializers.ValidationError(
                "Duplicate image IDs are not allowed."
            )

        return value


# ==========================================
# IMAGE MODIFICATION RULES
# ==========================================

def verify_image_edit_permission(listing):

    require_approved_business(listing)

    if listing.status not in [
        PropertyListing.Status.DRAFT,
        PropertyListing.Status.REJECTED,
    ]:

        raise serializers.ValidationError({
            "status": (
                "Images can only be modified for "
                "draft or rejected properties."
            )
        })


def update_property_version(listing):

    listing.save(update_fields=["updated_at"])


# ==========================================
# 1. PUBLIC PROPERTY IMAGE
# ==========================================

class PublicPropertyImageView(
    PublicPropertyBaseView
):

    def get(self, request, property_id, image_id):

        listing = get_object_or_404(
            public_properties(),
            pk=property_id,
        )

        image = get_object_or_404(
            PropertyImage,
            pk=image_id,
            listing=listing,
        )

        return serve_property_image(image)


# ==========================================
# 2. OWNER IMAGE LIST AND UPLOAD
# ==========================================

class OwnerPropertyImagesView(
    PropertyOwnerBaseView
):

    parser_classes = [
        MultiPartParser,
        FormParser,
    ]

    def get(self, request, property_id):

        listing = get_object_or_404(
            owner_properties(request.user),
            pk=property_id,
        )

        images = listing.images.all()

        data = PropertyImageSerializer(
            images,
            many=True,
        ).data

        return Response({
            "success": True,
            "property_id": listing.id,
            "count": len(data),
            "maximum_images": MAX_PROPERTY_IMAGES,
            "updated_at": listing.updated_at,
            "images": data,
        })

    def post(self, request, property_id):

        serializer = PropertyImageUploadSerializer(
            data=request.data
        )

        serializer.is_valid(raise_exception=True)

        initial_listing = get_object_or_404(
            owner_properties(request.user),
            pk=property_id,
        )

        verify_image_edit_permission(initial_listing)

        validate_record_version(
            request,
            initial_listing,
        )

        optimized = optimize_property_image(
            serializer.validated_data["image"]
        )

        storage_key = None

        try:

            with transaction.atomic():

                listing = lock_owner_property(
                    request.user,
                    property_id,
                )

                verify_image_edit_permission(listing)

                validate_record_version(
                    request,
                    listing,
                )

                existing_images = list(
                    PropertyImage.objects
                    .select_for_update()
                    .filter(listing=listing)
                    .order_by("display_order", "id")
                )

                if len(existing_images) >= MAX_PROPERTY_IMAGES:

                    raise serializers.ValidationError({
                        "image": (
                            "Maximum 10 images per property."
                        )
                    })

                storage_key = store_property_image(
                    listing.id,
                    optimized,
                )

                next_order = max(
                    [
                        item.display_order
                        for item in existing_images
                    ],
                    default=-1,
                ) + 1

                image = PropertyImage.objects.create(
                    listing=listing,
                    storage_key=storage_key,
                    alt_text=serializer.validated_data[
                        "alt_text"
                    ],
                    display_order=next_order,
                    is_cover=not any(
                        item.is_cover
                        for item in existing_images
                    ),
                )

                update_property_version(listing)

        except Exception:

            if storage_key:
                cleanup_property_image(storage_key)

            raise

        return Response(
            {
                "success": True,
                "message": "Property image uploaded.",
                "image": PropertyImageSerializer(
                    image
                ).data,
                "updated_at": listing.updated_at,
            },
            status=status.HTTP_201_CREATED,
        )


# ==========================================
# 3. OWNER IMAGE PREVIEW AND DELETE
# ==========================================

class OwnerPropertyImageDetailView(
    PropertyOwnerBaseView
):

    def get(self, request, property_id, image_id):

        listing = get_object_or_404(
            owner_properties(request.user),
            pk=property_id,
        )

        image = get_object_or_404(
            PropertyImage,
            pk=image_id,
            listing=listing,
        )

        return serve_property_image(image)

    @transaction.atomic
    def delete(self, request, property_id, image_id):

        listing = lock_owner_property(
            request.user,
            property_id,
        )

        verify_image_edit_permission(listing)

        validate_record_version(
            request,
            listing,
        )

        image = get_object_or_404(
            PropertyImage.objects.select_for_update(),
            pk=image_id,
            listing=listing,
        )

        storage_key = image.storage_key

        was_cover = image.is_cover

        image.delete()

        if was_cover:

            replacement = (
                PropertyImage.objects
                .select_for_update()
                .filter(listing=listing)
                .order_by("display_order", "id")
                .first()
            )

            if replacement:

                replacement.is_cover = True

                replacement.save(
                    update_fields=["is_cover"]
                )

        update_property_version(listing)

        transaction.on_commit(
            lambda: cleanup_property_image(storage_key)
        )

        return Response({
            "success": True,
            "message": "Property image removed.",
            "updated_at": listing.updated_at,
        })


# ==========================================
# 4. SET COVER IMAGE
# ==========================================

class SetPropertyCoverView(
    PropertyOwnerBaseView
):

    @transaction.atomic
    def post(self, request, property_id, image_id):

        listing = lock_owner_property(
            request.user,
            property_id,
        )

        verify_image_edit_permission(listing)

        validate_record_version(
            request,
            listing,
        )

        image = get_object_or_404(
            PropertyImage.objects.select_for_update(),
            pk=image_id,
            listing=listing,
        )

        PropertyImage.objects.filter(
            listing=listing,
            is_cover=True,
        ).exclude(
            pk=image.id
        ).update(
            is_cover=False
        )

        image.is_cover = True

        image.save(
            update_fields=["is_cover"]
        )

        update_property_version(listing)

        return Response({
            "success": True,
            "message": "Cover image updated.",
            "image": PropertyImageSerializer(
                image
            ).data,
            "updated_at": listing.updated_at,
        })


# ==========================================
# 5. REORDER PROPERTY IMAGES
# ==========================================

class ReorderPropertyImagesView(
    PropertyOwnerBaseView
):

    @transaction.atomic
    def post(self, request, property_id):

        serializer = PropertyImageOrderSerializer(
            data=request.data
        )

        serializer.is_valid(raise_exception=True)

        listing = lock_owner_property(
            request.user,
            property_id,
        )

        verify_image_edit_permission(listing)

        validate_record_version(
            request,
            listing,
        )

        images = list(
            PropertyImage.objects
            .select_for_update()
            .filter(listing=listing)
        )

        image_ids = serializer.validated_data[
            "image_ids"
        ]

        existing_ids = {
            image.id for image in images
        }

        if existing_ids != set(image_ids):

            raise serializers.ValidationError({
                "image_ids": (
                    "Provide every image belonging "
                    "to this property exactly once."
                )
            })

        positions = {
            image_id: index
            for index, image_id in enumerate(image_ids)
        }

        for image in images:
            image.display_order = positions[image.id]

        PropertyImage.objects.bulk_update(
            images,
            ["display_order"],
        )

        update_property_version(listing)

        return Response({
            "success": True,
            "message": "Image order updated.",
            "updated_at": listing.updated_at,
        })