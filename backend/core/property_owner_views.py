from django.db import transaction
from django.db.models import Count, Q

from django.shortcuts import get_object_or_404

from rest_framework import serializers, status
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.exceptions import (
    APIException,
    PermissionDenied,
)

from .models import (
    Business,
    PropertyListing,
)

from .property_permissions import (
    IsPropertyOwner,
    owner_properties,
    owner_property_businesses,
)

from .property_serializers import (
    PropertyWriteSerializer,
    OwnerPropertySerializer,
)

from .property_views import PropertyPagination


# ==========================================
# PROPERTY CONFLICT RESPONSE
# ==========================================

class PropertyConflict(APIException):

    status_code = 409

    default_detail = (
        "This property has changed. Refresh and try again."
    )

    default_code = "property_conflict"


# ==========================================
# OWNER BASE VIEW
# ==========================================

class PropertyOwnerBaseView(APIView):

    permission_classes = [IsPropertyOwner]


# ==========================================
# RECORD VERSION VALIDATION
# ==========================================

class PropertyVersionSerializer(
    serializers.Serializer
):

    expected_updated_at = serializers.DateTimeField()


def validate_record_version(request, listing):

    serializer = PropertyVersionSerializer(
        data=request.data
    )

    serializer.is_valid(raise_exception=True)

    expected = serializer.validated_data[
        "expected_updated_at"
    ]

    if expected != listing.updated_at:
        raise PropertyConflict()


# ==========================================
# LOCK OWNER PROPERTY AND BUSINESS
# ==========================================

def lock_owner_property(user, property_id):

    business_id = get_object_or_404(
        PropertyListing.objects.filter(
            business__owner=user,
            business__category="Property",
        ).only("business_id"),
        pk=property_id,
    ).business_id

    business = get_object_or_404(
        Business.objects.select_for_update(),
        pk=business_id,
        owner=user,
        category="Property",
    )

    listing = get_object_or_404(
        PropertyListing.objects.select_for_update(),
        pk=property_id,
        business=business,
    )

    listing.business = business

    return listing


def require_approved_business(listing):

    if listing.business.status != "approved":
        raise PermissionDenied(
            "An approved property business is required."
        )


# ==========================================
# OWNER PROPERTY FILTERS
# ==========================================

class OwnerPropertyFilterSerializer(
    serializers.Serializer
):

    status = serializers.ChoiceField(
        choices=[
            ("all", "All"),
            *PropertyListing.Status.choices,
        ],
        default="all",
        required=False,
    )

    purpose = serializers.ChoiceField(
        choices=[
            ("all", "All"),
            *PropertyListing.Purpose.choices,
        ],
        default="all",
        required=False,
    )

    search = serializers.CharField(
        max_length=120,
        allow_blank=True,
        default="",
        required=False,
    )


# ==========================================
# 1. OWNER PROPERTY LIST AND CREATE
# ==========================================

class OwnerPropertiesView(
    PropertyOwnerBaseView
):

    def get(self, request):

        filters = OwnerPropertyFilterSerializer(
            data=request.query_params
        )

        filters.is_valid(raise_exception=True)

        data = filters.validated_data

        queryset = owner_properties(request.user)

        if data["status"] != "all":
            queryset = queryset.filter(
                status=data["status"]
            )

        if data["purpose"] != "all":
            queryset = queryset.filter(
                purpose=data["purpose"]
            )

        search = data["search"].strip()

        if search:

            queryset = queryset.filter(
                Q(title__icontains=search)
                | Q(town__icontains=search)
                | Q(locality__icontains=search)
                | Q(district__icontains=search)
            )

        queryset = queryset.order_by(
            "-created_at",
            "-id",
        )

        paginator = PropertyPagination()

        page = paginator.paginate_queryset(
            queryset,
            request,
            view=self,
        )

        result = OwnerPropertySerializer(
            page,
            many=True,
            context={"request": request},
        ).data

        return paginator.property_response(result)

    @transaction.atomic
    def post(self, request):

        serializer = PropertyWriteSerializer(
            data=request.data,
            context={"request": request},
        )

        serializer.is_valid(raise_exception=True)

        business_id = serializer.validated_data[
            "business"
        ].pk

        business = get_object_or_404(
            owner_property_businesses(
                request.user
            ).select_for_update(),
            pk=business_id,
        )

        listing = serializer.save(
            business=business,
            status=PropertyListing.Status.DRAFT,
            is_featured=False,
        )

        return Response(
            {
                "success": True,
                "message": "Property draft created successfully.",
                "property": OwnerPropertySerializer(
                    listing
                ).data,
            },
            status=status.HTTP_201_CREATED,
        )


# ==========================================
# 2. OWNER PROPERTY DETAILS AND EDIT
# ==========================================

class OwnerPropertyDetailView(
    PropertyOwnerBaseView
):

    def get(self, request, property_id):

        listing = get_object_or_404(
            owner_properties(request.user),
            pk=property_id,
        )

        return Response({
            "success": True,
            "property": OwnerPropertySerializer(
                listing
            ).data,
        })

    @transaction.atomic
    def patch(self, request, property_id):

        listing = lock_owner_property(
            request.user,
            property_id,
        )

        require_approved_business(listing)

        validate_record_version(request, listing)

        if listing.status not in [
            PropertyListing.Status.DRAFT,
            PropertyListing.Status.REJECTED,
        ]:
            raise serializers.ValidationError({
                "status": (
                    "Only draft or rejected properties "
                    "can be edited."
                )
            })

        serializer = PropertyWriteSerializer(
            listing,
            data=request.data,
            partial=True,
            context={"request": request},
        )

        serializer.is_valid(raise_exception=True)

        updated = serializer.save()

        return Response({
            "success": True,
            "message": "Property updated successfully.",
            "property": OwnerPropertySerializer(
                updated
            ).data,
        })


# ==========================================
# 3. SUBMIT PROPERTY FOR APPROVAL
# ==========================================

class SubmitPropertyView(
    PropertyOwnerBaseView
):

    @transaction.atomic
    def post(self, request, property_id):

        listing = lock_owner_property(
            request.user,
            property_id,
        )

        require_approved_business(listing)

        validate_record_version(request, listing)

        if listing.status not in [
            PropertyListing.Status.DRAFT,
            PropertyListing.Status.REJECTED,
        ]:
            raise serializers.ValidationError({
                "status": (
                    "This property cannot be submitted."
                )
            })

        if not listing.category.is_active:
            raise serializers.ValidationError({
                "category": "Property category is inactive."
            })

        validator = PropertyWriteSerializer(
            listing,
            data={},
            partial=True,
            context={"request": request},
        )

        validator.is_valid(raise_exception=True)

        listing.status = PropertyListing.Status.PENDING

        listing.rejection_reason = ""
        listing.reviewed_by = None
        listing.reviewed_at = None
        listing.published_at = None
        listing.is_featured = False

        listing.save(
            update_fields=[
                "status",
                "rejection_reason",
                "reviewed_by",
                "reviewed_at",
                "published_at",
                "is_featured",
                "updated_at",
            ]
        )

        return Response({
            "success": True,
            "message": (
                "Property submitted for admin approval."
            ),
            "property": OwnerPropertySerializer(
                listing
            ).data,
        })


# ==========================================
# 4. MARK RENTED OR SOLD
# ==========================================

class ClosePropertyView(
    PropertyOwnerBaseView
):

    @transaction.atomic
    def post(self, request, property_id):

        listing = lock_owner_property(
            request.user,
            property_id,
        )

        validate_record_version(request, listing)

        if listing.status != PropertyListing.Status.APPROVED:

            raise serializers.ValidationError({
                "status": (
                    "Only approved properties can be closed."
                )
            })

        if listing.purpose == PropertyListing.Purpose.RENT:

            listing.status = PropertyListing.Status.RENTED

        else:

            listing.status = PropertyListing.Status.SOLD

        listing.is_featured = False

        listing.save(
            update_fields=[
                "status",
                "is_featured",
                "updated_at",
            ]
        )

        return Response({
            "success": True,
            "message": (
                f"Property marked as "
                f"{listing.get_status_display()}."
            ),
            "property": OwnerPropertySerializer(
                listing
            ).data,
        })


# ==========================================
# 5. ARCHIVE PROPERTY
# ==========================================

class ArchivePropertyView(
    PropertyOwnerBaseView
):

    @transaction.atomic
    def post(self, request, property_id):

        listing = lock_owner_property(
            request.user,
            property_id,
        )

        validate_record_version(request, listing)

        allowed = [
            PropertyListing.Status.DRAFT,
            PropertyListing.Status.REJECTED,
            PropertyListing.Status.APPROVED,
            PropertyListing.Status.RENTED,
            PropertyListing.Status.SOLD,
        ]

        if listing.status not in allowed:

            raise serializers.ValidationError({
                "status": (
                    "This property cannot currently "
                    "be archived."
                )
            })

        listing.status = PropertyListing.Status.ARCHIVED

        listing.is_featured = False

        listing.save(
            update_fields=[
                "status",
                "is_featured",
                "updated_at",
            ]
        )

        return Response({
            "success": True,
            "message": "Property archived successfully.",
            "property": OwnerPropertySerializer(
                listing
            ).data,
        })


# ==========================================
# 6. OWNER DASHBOARD STATISTICS
# ==========================================

class OwnerPropertyStatisticsView(
    PropertyOwnerBaseView
):

    def get(self, request):

        queryset = owner_properties(request.user)

        statistics = queryset.aggregate(

            total=Count("id"),

            draft=Count(
                "id",
                filter=Q(status="draft"),
            ),

            pending=Count(
                "id",
                filter=Q(status="pending"),
            ),

            approved=Count(
                "id",
                filter=Q(status="approved"),
            ),

            rejected=Count(
                "id",
                filter=Q(status="rejected"),
            ),

            rented=Count(
                "id",
                filter=Q(status="rented"),
            ),

            sold=Count(
                "id",
                filter=Q(status="sold"),
            ),

            suspended=Count(
                "id",
                filter=Q(status="suspended"),
            ),

            archived=Count(
                "id",
                filter=Q(status="archived"),
            ),

            rental_properties=Count(
                "id",
                filter=Q(purpose="rent"),
            ),

            sale_properties=Count(
                "id",
                filter=Q(purpose="sale"),
            ),
        )

        return Response({
            "success": True,
            "statistics": statistics,
        })


# ==========================================
# 7. ELIGIBLE OWNER BUSINESSES
# ==========================================

class OwnerPropertyBusinessesView(
    PropertyOwnerBaseView
):

    def get(self, request):

        businesses = (
            owner_property_businesses(request.user)
            .order_by("business_name")
            .values(
                "id",
                "business_name",
                "district",
                "town",
            )
        )

        return Response({
            "success": True,
            "businesses": list(businesses),
        })