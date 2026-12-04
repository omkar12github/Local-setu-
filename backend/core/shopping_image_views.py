import logging

from django.db import transaction
from django.http import FileResponse, Http404
from django.shortcuts import get_object_or_404

from rest_framework import serializers, status

from rest_framework.parsers import (
    MultiPartParser,
    FormParser,
)

from rest_framework.permissions import AllowAny
from rest_framework.response import Response

from core.models import (
    ShopProductImage,
    ShopModerationStatus,
)

from core.shopping_permissions import (
    IsShoppingOwner,
    public_products,
    owner_products,
)

from core.shopping_serializers import (
    ShopProductImageSerializer,
)

from core.shopping_views import ShoppingBaseView

from core.shopping_product_views import (
    lock_owned_product,
)

from core.shopping_image_utils import (
    optimize_product_image,
    validate_product_image_slot,
)


logger = logging.getLogger(__name__)


# ==========================================
# IMAGE UPLOAD SERIALIZER
# ==========================================

class ProductImageUploadSerializer(serializers.Serializer):

    image = serializers.FileField(
        allow_empty_file=False,
    )

    alt_text = serializers.CharField(
        max_length=200,
        required=False,
        allow_blank=True,
        default="",
        trim_whitespace=True,
    )


# ==========================================
# SAFE FILE CLEANUP
# ==========================================

def cleanup_product_image(storage, filename):

    if not filename:
        return

    try:

        storage.delete(filename)

    except OSError:

        logger.exception(
            "Unable to delete product image: %s",
            filename,
        )


# ==========================================
# RESET PRODUCT APPROVAL
# ==========================================

def reset_product_image_approval(product):

    product.status = ShopModerationStatus.PENDING

    product.moderation_note = ""

    product.save(
        update_fields=[
            "status",
            "moderation_note",
            "updated_at",
        ]
    )


# ==========================================
# PRIVATE FILE RESPONSE
# ==========================================

def serve_product_image(image):

    if not image.image or not image.image.name:

        raise Http404("Product image not found.")

    try:

        file_handle = image.image.open("rb")

    except OSError:

        raise Http404("Product image not found.")

    response = FileResponse(
        file_handle,
        content_type="image/jpeg",
        as_attachment=False,
        filename="product.jpg",
    )

    response["Cache-Control"] = (
        "private, no-store, max-age=0"
    )

    response["X-Content-Type-Options"] = "nosniff"

    return response


# ==========================================
# 1. PUBLIC PRODUCT IMAGE
# ==========================================

class PublicProductImageView(ShoppingBaseView):

    permission_classes = [AllowAny]

    authentication_classes = []

    def get(self, request, product_id, slot):

        validate_product_image_slot(slot)

        product = get_object_or_404(
            public_products(),
            pk=product_id,
        )

        image = get_object_or_404(
            ShopProductImage,
            product_id=product.pk,
            slot=slot,
        )

        return serve_product_image(image)


# ==========================================
# 2. OWNER PRODUCT IMAGE LIST
# ==========================================

class OwnerProductImageListView(ShoppingBaseView):

    permission_classes = [IsShoppingOwner]

    def get(self, request, product_id):

        product = get_object_or_404(
            owner_products(request.user),
            pk=product_id,
        )

        self.check_object_permissions(
            request,
            product,
        )

        images = ShopProductImage.objects.filter(
            product_id=product.pk,
        ).order_by("slot")

        serializer = ShopProductImageSerializer(
            images,
            many=True,
        )

        return Response({

            "success": True,

            "product_id": product.pk,

            "product_name": product.name,

            "status": product.status,

            "maximum_images": 5,

            "count": len(serializer.data),

            "images": serializer.data,

        })


# ==========================================
# 3. OWNER PRODUCT IMAGE MANAGEMENT
# ==========================================

class OwnerProductImageDetailView(ShoppingBaseView):

    permission_classes = [IsShoppingOwner]

    parser_classes = [
        MultiPartParser,
        FormParser,
    ]

    # ======================================
    # OWNER IMAGE PREVIEW
    # ======================================

    def get(self, request, product_id, slot):

        validate_product_image_slot(slot)

        product = get_object_or_404(
            owner_products(request.user),
            pk=product_id,
        )

        self.check_object_permissions(
            request,
            product,
        )

        image = get_object_or_404(
            ShopProductImage,
            product_id=product.pk,
            slot=slot,
        )

        return serve_product_image(image)

    # ======================================
    # UPLOAD OR REPLACE IMAGE
    # ======================================

    def put(self, request, product_id, slot):

        validate_product_image_slot(slot)

        # Verify ownership before processing a file.
        product_reference = get_object_or_404(
            owner_products(request.user),
            pk=product_id,
        )

        self.check_object_permissions(
            request,
            product_reference,
        )

        serializer = ProductImageUploadSerializer(
            data=request.data,
        )

        serializer.is_valid(
            raise_exception=True,
        )

        optimized_file = optimize_product_image(
            serializer.validated_data["image"]
        )

        alt_text = serializer.validated_data[
            "alt_text"
        ]

        new_filename = None
        new_storage = None

        try:

            with transaction.atomic():

                # Lock and recheck ownership.
                product = lock_owned_product(
                    request.user,
                    product_id,
                )

                self.check_object_permissions(
                    request,
                    product,
                )

                image = (
                    ShopProductImage.objects
                    .select_for_update()
                    .filter(
                        product_id=product.pk,
                        slot=slot,
                    )
                    .first()
                )

                created = image is None

                old_filename = None
                old_storage = None

                if created:

                    image = ShopProductImage(
                        product=product,
                        slot=slot,
                    )

                else:

                    old_filename = image.image.name
                    old_storage = image.image.storage

                image.alt_text = alt_text

                # Save the optimized file privately.
                image.image.save(
                    "product.jpg",
                    optimized_file,
                    save=False,
                )

                new_filename = image.image.name
                new_storage = image.image.storage

                image.save()

                reset_product_image_approval(product)

                # Remove replaced file after DB commit.
                if (
                    old_filename
                    and old_filename != new_filename
                ):

                    transaction.on_commit(
                        lambda: cleanup_product_image(
                            old_storage,
                            old_filename,
                        ),
                        robust=True,
                    )

                response_data = {

                    "success": True,

                    "message": (
                        "Image uploaded successfully. "
                        "Product approval is pending."
                        if created
                        else
                        "Image replaced successfully. "
                        "Product approval is pending."
                    ),

                    "product_id": product.pk,

                    "product_status": product.status,

                    "image": ShopProductImageSerializer(
                        image
                    ).data,

                }

        except Exception:

            # Remove newly saved file on failure.
            if new_storage and new_filename:

                cleanup_product_image(
                    new_storage,
                    new_filename,
                )

            raise

        finally:

            optimized_file.close()

        return Response(
            response_data,
            status=(
                status.HTTP_201_CREATED
                if created
                else status.HTTP_200_OK
            ),
        )

    # ======================================
    # DELETE PRODUCT IMAGE
    # ======================================

    @transaction.atomic
    def delete(self, request, product_id, slot):

        validate_product_image_slot(slot)

        product = lock_owned_product(
            request.user,
            product_id,
            require_retail=False,
        )

        self.check_object_permissions(
            request,
            product,
        )

        image = (
            ShopProductImage.objects
            .select_for_update()
            .filter(
                product_id=product.pk,
                slot=slot,
            )
            .first()
        )

        if image is None:

            return Response({

                "success": True,

                "removed": False,

                "message": (
                    "No image exists in this slot."
                ),

                "product_status": product.status,

            })

        # Existing post_delete signal handles file cleanup.
        image.delete()

        reset_product_image_approval(product)

        return Response({

            "success": True,

            "removed": True,

            "message": (
                "Image deleted successfully. "
                "Product approval is pending."
            ),

            "product_id": product.pk,

            "product_status": product.status,

            "slot": slot,

        })