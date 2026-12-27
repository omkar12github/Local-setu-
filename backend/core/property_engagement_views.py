from datetime import timedelta
from urllib.parse import quote

from django.contrib.auth import get_user_model
from django.db import transaction
from django.shortcuts import get_object_or_404
from django.utils import timezone

from rest_framework import serializers, status
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.throttling import UserRateThrottle

from .models import (
    PropertyListing,
    PropertyEnquiry,
    PropertyReport,
    SavedProperty,
)

from .property_permissions import (
    IsPropertyCustomer,
    IsPropertyOwner,
    IsPropertyAdmin,
    public_properties,
    owner_properties,
)

from .property_serializers import (
    SavedPropertySerializer,
    PropertyEnquiryCreateSerializer,
    PropertyEnquirySerializer,
    PropertyReportCreateSerializer,
)

from .property_views import (
    PublicPropertyBaseView,
    PropertyPagination,
)


# ==========================================
# CUSTOMER ACTION RATE LIMIT
# ==========================================

class PropertyActionThrottle(UserRateThrottle):

    rate = "30/min"
    scope = "property_customer_actions"


# ==========================================
# BASE CUSTOMER VIEW
# ==========================================

class PropertyCustomerBaseView(APIView):

    permission_classes = [IsPropertyCustomer]


# ==========================================
# CUSTOMER ACCOUNT LOCK
# ==========================================

def lock_customer(user):

    return get_object_or_404(
        get_user_model().objects.select_for_update(),
        pk=user.pk,
        role="user",
        is_active=True,
    )


def lock_public_listing(property_id):

    listing = get_object_or_404(
        PropertyListing.objects.select_for_update(),
        pk=property_id,
    )

    return get_object_or_404(
        public_properties(),
        pk=listing.pk,
    )


# ==========================================
# PAGINATION HELPER
# ==========================================

def engagement_response(
    queryset,
    serializer_class,
    request,
    view,
    key,
):

    paginator = PropertyPagination()

    page = paginator.paginate_queryset(
        queryset,
        request,
        view=view,
    )

    data = serializer_class(
        page,
        many=True,
        context={"request": request},
    ).data

    return Response({
        "success": True,
        "count": paginator.page.paginator.count,
        "current_page": paginator.page.number,
        "total_pages": paginator.page.paginator.num_pages,
        "next": paginator.get_next_link(),
        "previous": paginator.get_previous_link(),
        key: data,
    })


# ==========================================
# 1. SAVE PROPERTY
# ==========================================

class SavePropertyInputSerializer(
    serializers.Serializer
):

    listing = serializers.IntegerField(
        min_value=1
    )


class SavedPropertiesView(
    PropertyCustomerBaseView
):

    def get(self, request):

        queryset = (
            SavedProperty.objects
            .filter(
                customer=request.user,
                listing__in=public_properties(),
            )
            .select_related(
                "listing",
                "listing__business",
                "listing__category",
            )
            .prefetch_related(
                "listing__images",
            )
            .order_by("-created_at", "-id")
        )

        return engagement_response(
            queryset,
            SavedPropertySerializer,
            request,
            self,
            "saved_properties",
        )

    @transaction.atomic
    def post(self, request):

        serializer = SavePropertyInputSerializer(
            data=request.data
        )

        serializer.is_valid(raise_exception=True)

        customer = lock_customer(request.user)

        listing = lock_public_listing(
            serializer.validated_data["listing"]
        )

        record, created = SavedProperty.objects.get_or_create(
            customer=customer,
            listing=listing,
        )

        return Response(
            {
                "success": True,
                "saved": True,
                "listing_id": listing.id,
                "message": (
                    "Property saved successfully."
                    if created
                    else "Property already saved."
                ),
            },
            status=(
                status.HTTP_201_CREATED
                if created
                else status.HTTP_200_OK
            ),
        )


# ==========================================
# 2. SAVED PROPERTY IDS
# ==========================================

class SavedPropertyIdsView(
    PropertyCustomerBaseView
):

    def get(self, request):

        saved = SavedProperty.objects.filter(
            customer=request.user
        )

        available_ids = set(
            saved.filter(
                listing__in=public_properties()
            ).values_list(
                "listing_id",
                flat=True,
            )
        )

        all_ids = set(
            saved.values_list(
                "listing_id",
                flat=True,
            )
        )

        return Response({
            "success": True,
            "count": len(available_ids),
            "property_ids": sorted(available_ids),
            "unavailable_property_ids": sorted(
                all_ids - available_ids
            ),
        })


# ==========================================
# 3. REMOVE SAVED PROPERTY
# ==========================================

class RemoveSavedPropertyView(
    PropertyCustomerBaseView
):

    @transaction.atomic
    def delete(self, request, property_id):

        customer = lock_customer(request.user)

        SavedProperty.objects.filter(
            customer=customer,
            listing_id=property_id,
        ).delete()

        return Response({
            "success": True,
            "saved": False,
            "listing_id": property_id,
            "message": "Property removed from wishlist.",
        })


# ==========================================
# 4. CUSTOMER ENQUIRIES
# ==========================================

class CustomerPropertyEnquiriesView(
    PropertyCustomerBaseView
):

    def get_throttles(self):

        throttles = super().get_throttles()

        if self.request.method == "POST":
            throttles.append(PropertyActionThrottle())

        return throttles

    def get(self, request):

        queryset = (
            PropertyEnquiry.objects
            .filter(customer=request.user)
            .select_related("listing")
            .order_by("-created_at", "-id")
        )

        return engagement_response(
            queryset,
            PropertyEnquirySerializer,
            request,
            self,
            "enquiries",
        )

    @transaction.atomic
    def post(self, request):

        serializer = PropertyEnquiryCreateSerializer(
            data=request.data
        )

        serializer.is_valid(raise_exception=True)

        customer = lock_customer(request.user)

        listing = lock_public_listing(
            serializer.validated_data["listing"].id
        )

        cutoff = timezone.now() - timedelta(minutes=5)

        duplicate = PropertyEnquiry.objects.filter(
            customer=customer,
            listing=listing,
            created_at__gte=cutoff,
        ).exists()

        if duplicate:

            raise serializers.ValidationError({
                "listing": (
                    "You recently contacted this property. "
                    "Please wait five minutes."
                )
            })

        enquiry = serializer.save(
            customer=customer,
            listing=listing,
            status=PropertyEnquiry.Status.NEW,
        )

        return Response(
            {
                "success": True,
                "message": "Property enquiry submitted.",
                "enquiry": PropertyEnquirySerializer(
                    enquiry
                ).data,
            },
            status=status.HTTP_201_CREATED,
        )


# ==========================================
# 5. CUSTOMER ENQUIRY DETAILS
# ==========================================

class CustomerEnquiryDetailView(
    PropertyCustomerBaseView
):

    def get(self, request, enquiry_id):

        enquiry = get_object_or_404(
            PropertyEnquiry.objects.select_related(
                "listing"
            ),
            pk=enquiry_id,
            customer=request.user,
        )

        return Response({
            "success": True,
            "enquiry": PropertyEnquirySerializer(
                enquiry
            ).data,
        })


# ==========================================
# 6. OWNER RECEIVED ENQUIRIES
# ==========================================

class OwnerPropertyEnquiriesView(APIView):

    permission_classes = [IsPropertyOwner]

    def get(self, request):

        queryset = (
            PropertyEnquiry.objects
            .filter(
                listing__in=owner_properties(
                    request.user
                ).filter(
                    business__status="approved"
                )
            )
            .select_related("listing")
            .order_by("-created_at", "-id")
        )

        selected = request.query_params.get(
            "status",
            "all",
        )

        if selected != "all":

            if selected not in PropertyEnquiry.Status.values:

                raise serializers.ValidationError({
                    "status": "Invalid enquiry status."
                })

            queryset = queryset.filter(
                status=selected
            )

        return engagement_response(
            queryset,
            PropertyEnquirySerializer,
            request,
            self,
            "enquiries",
        )


# ==========================================
# 7. OWNER ENQUIRY STATUS UPDATE
# ==========================================

class EnquiryStatusSerializer(
    serializers.Serializer
):

    status = serializers.ChoiceField(
        choices=PropertyEnquiry.Status.choices
    )

    expected_updated_at = serializers.DateTimeField()


class OwnerEnquiryStatusView(APIView):

    permission_classes = [IsPropertyOwner]

    @transaction.atomic
    def patch(self, request, enquiry_id):

        serializer = EnquiryStatusSerializer(
            data=request.data
        )

        serializer.is_valid(raise_exception=True)

        enquiry = get_object_or_404(
            PropertyEnquiry.objects.select_for_update(),
            pk=enquiry_id,
            listing__business__owner=request.user,
            listing__business__category="Property",
            listing__business__status="approved",
        )

        data = serializer.validated_data

        if data["expected_updated_at"] != enquiry.updated_at:

            return Response(
                {
                    "success": False,
                    "message": (
                        "Enquiry changed. Refresh and try again."
                    ),
                },
                status=status.HTTP_409_CONFLICT,
            )

        transitions = {
            "new": [
                "contacted",
                "visit_scheduled",
                "closed",
            ],
            "contacted": [
                "visit_scheduled",
                "closed",
            ],
            "visit_scheduled": [
                "contacted",
                "closed",
            ],
            "closed": [],
        }

        next_status = data["status"]

        if next_status not in transitions.get(
            enquiry.status, []
        ):

            raise serializers.ValidationError({
                "status": "Invalid enquiry status transition."
            })

        enquiry.status = next_status

        enquiry.save(
            update_fields=[
                "status",
                "updated_at",
            ]
        )

        return Response({
            "success": True,
            "message": "Enquiry status updated.",
            "enquiry": PropertyEnquirySerializer(
                enquiry
            ).data,
        })


# ==========================================
# 8. PUBLIC CONTACT LINKS
# ==========================================

class PropertyContactView(
    PublicPropertyBaseView
):

    def get(self, request, property_id):

        listing = get_object_or_404(
            public_properties(),
            pk=property_id,
        )

        business = listing.business

        phone = None
        whatsapp = None

        if (
            business.show_public_phone
            and business.phone
        ):
            phone = f"tel:+91{business.phone}"

        if (
            business.show_public_whatsapp
            and business.whatsapp_number
        ):

            message = quote(
                f"Hello, I am interested in "
                f"{listing.title} listed on LocalSetu. "
                f"Property ID: {listing.id}",
                safe="",
            )

            whatsapp = (
                f"https://wa.me/91"
                f"{business.whatsapp_number}"
                f"?text={message}"
            )

        return Response({
            "success": True,
            "property_id": listing.id,
            "business_name": business.business_name,
            "phone_enabled": bool(phone),
            "whatsapp_enabled": bool(whatsapp),
            "phone_url": phone,
            "whatsapp_url": whatsapp,
        })


# ==========================================
# 9. CUSTOMER PROPERTY REPORT
# ==========================================

class CustomerPropertyReportView(
    PropertyCustomerBaseView
):

    throttle_classes = [PropertyActionThrottle]

    @transaction.atomic
    def post(self, request):

        serializer = PropertyReportCreateSerializer(
            data=request.data
        )

        serializer.is_valid(raise_exception=True)

        customer = lock_customer(request.user)

        listing = lock_public_listing(
            serializer.validated_data["listing"].id
        )

        existing = PropertyReport.objects.filter(
            reporter=customer,
            listing=listing,
            status=PropertyReport.Status.PENDING,
        ).exists()

        if existing:

            raise serializers.ValidationError({
                "listing": (
                    "You already have a pending report "
                    "for this property."
                )
            })

        report = serializer.save(
            reporter=customer,
            listing=listing,
            status=PropertyReport.Status.PENDING,
        )

        return Response(
            {
                "success": True,
                "message": "Property report submitted.",
                "report_id": report.id,
            },
            status=status.HTTP_201_CREATED,
        )


# ==========================================
# 10. ADMIN REPORT SERIALIZER
# ==========================================

class AdminPropertyReportSerializer(
    serializers.ModelSerializer
):

    property_title = serializers.CharField(
        source="listing.title",
        read_only=True,
    )

    class Meta:

        model = PropertyReport

        fields = [
            "id",
            "listing",
            "property_title",
            "reporter",
            "reason",
            "description",
            "status",
            "reviewed_by",
            "reviewed_at",
            "created_at",
        ]

        read_only_fields = fields


# ==========================================
# 11. ADMIN PROPERTY REPORT LIST
# ==========================================

class AdminPropertyReportsView(APIView):

    permission_classes = [IsPropertyAdmin]

    def get(self, request):

        queryset = (
            PropertyReport.objects
            .select_related("listing")
            .order_by("-created_at", "-id")
        )

        selected = request.query_params.get(
            "status",
            "all",
        )

        if selected != "all":

            if selected not in PropertyReport.Status.values:

                raise serializers.ValidationError({
                    "status": "Invalid report status."
                })

            queryset = queryset.filter(status=selected)

        return engagement_response(
            queryset,
            AdminPropertyReportSerializer,
            request,
            self,
            "reports",
        )


# ==========================================
# 12. ADMIN REPORT RESOLUTION
# ==========================================

class ReportResolutionSerializer(
    serializers.Serializer
):

    status = serializers.ChoiceField(
        choices=[
            "resolved",
            "dismissed",
        ]
    )


class AdminPropertyReportResolutionView(APIView):

    permission_classes = [IsPropertyAdmin]

    @transaction.atomic
    def patch(self, request, report_id):

        serializer = ReportResolutionSerializer(
            data=request.data
        )

        serializer.is_valid(raise_exception=True)

        report = get_object_or_404(
            PropertyReport.objects.select_for_update(),
            pk=report_id,
        )

        if report.status != PropertyReport.Status.PENDING:

            return Response(
                {
                    "success": False,
                    "message": "Report already reviewed.",
                },
                status=status.HTTP_409_CONFLICT,
            )

        report.status = serializer.validated_data[
            "status"
        ]

        report.reviewed_by = request.user

        report.reviewed_at = timezone.now()

        report.save(
            update_fields=[
                "status",
                "reviewed_by",
                "reviewed_at",
            ]
        )

        return Response({
            "success": True,
            "message": "Property report reviewed.",
            "report": AdminPropertyReportSerializer(
                report
            ).data,
        })