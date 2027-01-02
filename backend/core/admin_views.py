
from django.db import transaction
from django.shortcuts import get_object_or_404

from rest_framework import generics, status
from rest_framework.views import APIView
from rest_framework.response import Response

from .models import User, Business, BusinessPlanInterest
from .permissions import IsAdmin

from .admin_serializers import (
    AdminUserSerializer,
    AdminBusinessSerializer,
    BusinessReviewSerializer,
)


# ==========================================
# ALL REGISTERED USERS
# ==========================================

class AdminUserListView(generics.ListAPIView):

    serializer_class = AdminUserSerializer
    permission_classes = [IsAdmin]
    pagination_class = None

    def get_queryset(self):

        return User.objects.all().order_by(
            "-created_at"
        )


# ==========================================
# ALL BUSINESS LISTINGS
# ==========================================

class AdminBusinessListView(generics.ListAPIView):

    serializer_class = AdminBusinessSerializer
    permission_classes = [IsAdmin]
    pagination_class = None

    def get_queryset(self):

        return Business.objects.select_related(
            "owner",
            BusinessPlanInterest._meta.get_field("business").related_query_name(),
        ).order_by("-created_at")


# ==========================================
# APPROVE OR REJECT BUSINESS
# ==========================================

class AdminBusinessReviewView(APIView):

    permission_classes = [IsAdmin]

    @transaction.atomic
    def patch(self, request, pk):

        # Validate request data

        serializer = BusinessReviewSerializer(
            data=request.data
        )

        serializer.is_valid(
            raise_exception=True
        )

        # Retrieve and lock business record

        business = get_object_or_404(
            Business.objects.select_for_update(),
            pk=pk
        )

        data = serializer.validated_data


        # ==================================
        # PREVENT OUTDATED BUSINESS APPROVAL
        # ==================================

        if (
            business.updated_at
            != data["expected_updated_at"]
        ):

            return Response(
                {
                    "success": False,
                    "message": (
                        "This business has changed. "
                        "Refresh the records and review it again."
                    )
                },
                status=status.HTTP_409_CONFLICT
            )


        # ==================================
        # PREVENT APPROVAL OF SUSPENDED OWNERS
        # ==================================

        if (
            data["status"] == "approved"
            and not business.owner.is_active
        ):

            return Response(
                {
                    "success": False,
                    "message": (
                        "Cannot approve a business belonging "
                        "to a suspended account."
                    )
                },
                status=status.HTTP_400_BAD_REQUEST
            )


        # ==================================
        # UPDATE BUSINESS STATUS
        # ==================================

        business.status = data["status"]

        business.review_note = (
            data.get("review_note", "")
            if business.status == "rejected"
            else ""
        )


        # ==================================
        # SAVE TO DATABASE
        # ==================================

        business.save(
            update_fields=[
                "status",
                "review_note",
                "updated_at",
            ]
        )


        # ==================================
        # SUCCESS RESPONSE
        # ==================================

        return Response(
            {
                "success": True,
                "message": (
                    f"Business {business.status} successfully."
                ),
                "business": AdminBusinessSerializer(
                    business
                ).data,
            },
            status=status.HTTP_200_OK
        )
