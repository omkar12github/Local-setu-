from django.db import transaction
from django.db.models import Count, Q
from django.shortcuts import get_object_or_404
from django.utils import timezone

from rest_framework import serializers
from rest_framework.views import APIView
from rest_framework.response import Response

from .models import (
    Business,
    PropertyListing,
    PropertyImage,
    PropertyReport,
    PropertyModerationLog,
)

from .districts import JHARKHAND_DISTRICTS

from .property_permissions import IsPropertyAdmin

from .property_serializers import (
    OwnerPropertySerializer,
    PropertyModerationSerializer,
    PropertyModerationLogSerializer,
)

from .property_views import PropertyPagination

from .property_owner_views import (
    validate_record_version,
)

from .property_image_utils import serve_property_image


# ==========================================
# ADMIN BASE VIEW
# ==========================================

class PropertyAdminBaseView(APIView):

    permission_classes = [IsPropertyAdmin]


# ==========================================
# ADMIN PROPERTY QUERYSET
# ==========================================

def admin_properties():

    return (
        PropertyListing.objects
        .select_related(
            "business",
            "business__owner",
            "category",
            "reviewed_by",
        )
        .prefetch_related(
            "images",
            "amenities",
        )
    )


# ==========================================
# LOCK PROPERTY FOR MODERATION
# ==========================================

def lock_admin_property(property_id):

    business_id = get_object_or_404(
        PropertyListing.objects.only("business_id"),
        pk=property_id,
    ).business_id

    business = get_object_or_404(
        Business.objects.select_for_update(),
        pk=business_id,
    )

    listing = get_object_or_404(
        PropertyListing.objects.select_for_update(),
        pk=property_id,
        business=business,
    )

    listing.business = business

    return listing


# ==========================================
# VALIDATE PUBLICATION REQUIREMENTS
# ==========================================

def validate_property_publication(listing):

    errors = {}

    if listing.business.status != "approved":
        errors["business"] = (
            "Business approval is required."
        )

    if listing.business.category != "Property":
        errors["category"] = (
            "An eligible property business is required."
        )

    if not listing.business.owner.is_active:
        errors["owner"] = (
            "Business owner account is inactive."
        )

    if listing.business.owner.role != "business":
        errors["owner_role"] = (
            "A business owner account is required."
        )

    if not listing.category.is_active:
        errors["property_category"] = (
            "Property category is inactive."
        )

    if errors:
        raise serializers.ValidationError(errors)


# ==========================================
# ADMIN FILTER VALIDATION
# ==========================================

class AdminPropertyFilterSerializer(
    serializers.Serializer
):

    search = serializers.CharField(
        max_length=120,
        required=False,
        allow_blank=True,
        default="",
    )

    status = serializers.ChoiceField(
        choices=[
            ("all", "All"),
            *PropertyListing.Status.choices,
        ],
        required=False,
        default="all",
    )

    district = serializers.ChoiceField(
        choices=["all", *JHARKHAND_DISTRICTS],
        required=False,
        default="all",
    )

    purpose = serializers.ChoiceField(
        choices=["all", "rent", "sale"],
        required=False,
        default="all",
    )


# ==========================================
# 1. ADMIN PROPERTY DIRECTORY
# ==========================================

class AdminPropertiesView(
    PropertyAdminBaseView
):

    def get(self, request):

        serializer = AdminPropertyFilterSerializer(
            data=request.query_params
        )

        serializer.is_valid(raise_exception=True)

        filters = serializer.validated_data

        queryset = admin_properties()

        if filters["status"] != "all":

            queryset = queryset.filter(
                status=filters["status"]
            )

        if filters["district"] != "all":

            queryset = queryset.filter(
                district=filters["district"]
            )

        if filters["purpose"] != "all":

            queryset = queryset.filter(
                purpose=filters["purpose"]
            )

        search = filters["search"].strip()

        if search:

            queryset = queryset.filter(
                Q(title__icontains=search)
                | Q(district__icontains=search)
                | Q(town__icontains=search)
                | Q(locality__icontains=search)
                | Q(business__business_name__icontains=search)
            )

        queryset = queryset.order_by(
            "-updated_at",
            "-id",
        )

        paginator = PropertyPagination()

        page = paginator.paginate_queryset(
            queryset,
            request,
            view=self,
        )

        data = OwnerPropertySerializer(
            page,
            many=True,
        ).data

        return paginator.property_response(data)


# ==========================================
# 2. ADMIN PROPERTY DETAILS
# ==========================================

class AdminPropertyDetailView(
    PropertyAdminBaseView
):

    def get(self, request, property_id):

        listing = get_object_or_404(
            admin_properties(),
            pk=property_id,
        )

        history = listing.moderation_logs.all()[:50]

        return Response({
            "success": True,

            "property": OwnerPropertySerializer(
                listing
            ).data,

            "business_status": listing.business.status,

            "owner_id": listing.business.owner_id,

            "reviewed_at": listing.reviewed_at,

            "reviewed_by": listing.reviewed_by_id,

            "report_count": listing.reports.count(),

            "moderation_history":
                PropertyModerationLogSerializer(
                    history,
                    many=True,
                ).data,
        })


# ==========================================
# 3. PROPERTY MODERATION
# ==========================================

class AdminPropertyModerationView(
    PropertyAdminBaseView
):

    @transaction.atomic
    def post(self, request, property_id):

        serializer = PropertyModerationSerializer(
            data=request.data
        )

        serializer.is_valid(raise_exception=True)

        data = serializer.validated_data

        listing = lock_admin_property(property_id)

        validate_record_version(
            request,
            listing,
        )

        action = data["action"]

        reason = data.get("reason", "").strip()

        previous_status = listing.status

        now = timezone.now()

        if action == "approve":

            if listing.status != PropertyListing.Status.PENDING:

                raise serializers.ValidationError({
                    "status": (
                        "Only pending properties can be approved."
                    )
                })

            validate_property_publication(listing)

            listing.status = PropertyListing.Status.APPROVED

            listing.published_at = now

            listing.rejection_reason = ""

        elif action == "reject":

            if listing.status != PropertyListing.Status.PENDING:

                raise serializers.ValidationError({
                    "status": (
                        "Only pending properties can be rejected."
                    )
                })

            listing.status = PropertyListing.Status.REJECTED

            listing.rejection_reason = reason

            listing.published_at = None

            listing.is_featured = False

        elif action == "suspend":

            if listing.status != PropertyListing.Status.APPROVED:

                raise serializers.ValidationError({
                    "status": (
                        "Only approved properties can be suspended."
                    )
                })

            listing.status = PropertyListing.Status.SUSPENDED

            listing.is_featured = False

        elif action == "restore":

            if listing.status != PropertyListing.Status.SUSPENDED:

                raise serializers.ValidationError({
                    "status": (
                        "Only suspended properties can be restored."
                    )
                })

            validate_property_publication(listing)

            listing.status = PropertyListing.Status.APPROVED

            listing.published_at = now

            listing.rejection_reason = ""

        listing.reviewed_by = request.user

        listing.reviewed_at = now

        listing.save(
            update_fields=[
                "status",
                "reviewed_by",
                "reviewed_at",
                "published_at",
                "rejection_reason",
                "is_featured",
                "updated_at",
            ]
        )

        PropertyModerationLog.objects.create(
            listing=listing,
            moderator=request.user,
            previous_status=previous_status,
            new_status=listing.status,
            reason=reason,
        )

        return Response({
            "success": True,

            "message": (
                f"Property status updated to "
                f"{listing.get_status_display()}."
            ),

            "property": OwnerPropertySerializer(
                listing
            ).data,
        })


# ==========================================
# 4. FEATURED PROPERTY MANAGEMENT
# ==========================================

class FeaturedPropertySerializer(
    serializers.Serializer
):

    is_featured = serializers.BooleanField()

    expected_updated_at = serializers.DateTimeField()


class AdminFeaturedPropertyView(
    PropertyAdminBaseView
):

    @transaction.atomic
    def patch(self, request, property_id):

        serializer = FeaturedPropertySerializer(
            data=request.data
        )

        serializer.is_valid(raise_exception=True)

        listing = lock_admin_property(property_id)

        validate_record_version(
            request,
            listing,
        )

        if listing.status != PropertyListing.Status.APPROVED:

            raise serializers.ValidationError({
                "status": (
                    "Only approved properties can be featured."
                )
            })

        featured = serializer.validated_data[
            "is_featured"
        ]

        if featured:
            validate_property_publication(listing)

        if listing.is_featured != featured:

            listing.is_featured = featured

            listing.save(
                update_fields=[
                    "is_featured",
                    "updated_at",
                ]
            )

            PropertyModerationLog.objects.create(
                listing=listing,
                moderator=request.user,
                previous_status=listing.status,
                new_status=listing.status,
                reason=(
                    "Added to featured properties."
                    if featured
                    else "Removed from featured properties."
                ),
            )

        return Response({
            "success": True,
            "is_featured": listing.is_featured,
            "updated_at": listing.updated_at,
        })


# ==========================================
# 5. ADMIN PRIVATE IMAGE PREVIEW
# ==========================================

class AdminPropertyImageView(
    PropertyAdminBaseView
):

    def get(self, request, property_id, image_id):

        image = get_object_or_404(
            PropertyImage,
            pk=image_id,
            listing_id=property_id,
        )

        return serve_property_image(image)


# ==========================================
# 6. MODERATION HISTORY
# ==========================================

class AdminPropertyHistoryView(
    PropertyAdminBaseView
):

    def get(self, request, property_id):

        listing = get_object_or_404(
            PropertyListing,
            pk=property_id,
        )

        history = (
            PropertyModerationLog.objects
            .filter(listing=listing)
            .select_related("moderator")
            .order_by("-created_at", "-id")
        )

        paginator = PropertyPagination()

        page = paginator.paginate_queryset(
            history,
            request,
            view=self,
        )

        data = PropertyModerationLogSerializer(
            page,
            many=True,
        ).data

        return Response({
            "success": True,
            "count": paginator.page.paginator.count,
            "next": paginator.get_next_link(),
            "previous": paginator.get_previous_link(),
            "history": data,
        })


# ==========================================
# 7. ADMIN DASHBOARD STATISTICS
# ==========================================

class AdminPropertyStatisticsView(
    PropertyAdminBaseView
):

    def get(self, request):

        queryset = PropertyListing.objects.all()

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

            suspended=Count(
                "id",
                filter=Q(status="suspended"),
            ),

            rented=Count(
                "id",
                filter=Q(status="rented"),
            ),

            sold=Count(
                "id",
                filter=Q(status="sold"),
            ),

            archived=Count(
                "id",
                filter=Q(status="archived"),
            ),

            featured=Count(
                "id",
                filter=Q(
                    is_featured=True,
                    status="approved",
                ),
            ),

            rental_properties=Count(
                "id",
                filter=Q(purpose="rent"),
            ),

            sale_properties=Count(
                "id",
                filter=Q(purpose="sale"),
            ),

            districts=Count(
                "district",
                distinct=True,
            ),
        )

        statistics["pending_reports"] = (
            PropertyReport.objects.filter(
                status="pending"
            ).count()
        )

        return Response({
            "success": True,
            "statistics": statistics,
        })