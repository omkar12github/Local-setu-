from django.db.models import Prefetch
from .public_business import public_businesses
from django.db import transaction
from django.shortcuts import get_object_or_404

from rest_framework import status
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import (
    IsAuthenticated,
    BasePermission
)

from .models import Business, SavedBusiness

from .saved_serializers import (
    SavedBusinessSerializer,
    SaveBusinessSerializer
)


# ==========================================
# INDIVIDUAL USER PERMISSION
# ==========================================

class IsSavedBusinessUser(BasePermission):

    message = (
        "Only active individual user accounts "
        "can manage saved businesses."
    )

    def has_permission(self, request, view):

        user = request.user

        return bool(
            user
            and user.is_authenticated
            and user.is_active
            and user.role == "user"
        )


# ==========================================
# BASE SAVED BUSINESS VIEW
# ==========================================

class SavedBusinessBaseView(APIView):

    permission_classes = [
        IsAuthenticated,
        IsSavedBusinessUser
    ]

    def finalize_response(
        self,
        request,
        response,
        *args,
        **kwargs
    ):

        response = super().finalize_response(
            request,
            response,
            *args,
            **kwargs
        )

        response["Cache-Control"] = "private, no-store"

        return response


# ==========================================
# GET AVAILABLE SAVED BUSINESSES
# ==========================================

def available_saved_businesses(user):

    return SavedBusiness.objects.filter(

        user=user,

        business__status="approved",

        business__owner__is_active=True

    ).prefetch_related(
        Prefetch(
            "business",
            queryset=public_businesses()
        )
    ).order_by(

        "-created_at",
        "-id"

    )


# ==========================================
# SAVED BUSINESS LIST AND CREATE VIEW
# ==========================================

class SavedBusinessListCreateView(
    SavedBusinessBaseView
):

    # ======================================
    # GET ALL SAVED BUSINESSES
    # ======================================

    def get(self, request):

        saved_businesses = (
            available_saved_businesses(
                request.user
            )
        )

        serializer = SavedBusinessSerializer(
            saved_businesses,
            many=True,
            context={"request": request}
        )

        data = serializer.data

        return Response(
            {
                "success": True,
                "count": len(data),
                "saved_businesses": data
            },
            status=status.HTTP_200_OK
        )


    # ======================================
    # SAVE A BUSINESS
    # ======================================

    @transaction.atomic
    def post(self, request):

        serializer = SaveBusinessSerializer(
            data=request.data
        )

        serializer.is_valid(
            raise_exception=True
        )

        business_id = serializer.validated_data[
            "business_id"
        ]


        # Recheck business availability.

        business = get_object_or_404(

            Business.objects.select_for_update(
                of=("self",)
            ),

            pk=business_id,

            status="approved",

            owner__is_active=True

        )


        # Prevent duplicate saved records.

        saved_business, created = (
            SavedBusiness.objects.get_or_create(

                user=request.user,

                business=business

            )
        )


        # Retrieve current public ratings and contact preferences.

        saved_business = available_saved_businesses(
            request.user
        ).get(pk=saved_business.pk)

        # Serialize saved business details.

        response_serializer = (
            SavedBusinessSerializer(

                saved_business,

                context={"request": request}

            )
        )


        # Business already saved.

        if not created:

            return Response(
                {
                    "success": True,

                    "created": False,

                    "message":
                        "Business is already saved.",

                    "saved_business":
                        response_serializer.data
                },
                status=status.HTTP_200_OK
            )


        # New saved business created.

        return Response(
            {
                "success": True,

                "created": True,

                "message":
                    "Business saved successfully.",

                "saved_business":
                    response_serializer.data
            },
            status=status.HTTP_201_CREATED
        )


# ==========================================
# GET SAVED BUSINESS IDS
# ==========================================

class SavedBusinessIdsView(
    SavedBusinessBaseView
):

    def get(self, request):

        business_ids = list(

            SavedBusiness.objects.filter(

                user=request.user,

                business__status="approved",

                business__owner__is_active=True

            ).order_by(

                "-created_at",
                "-id"

            ).values_list(

                "business_id",

                flat=True

            )

        )

        return Response(
            {
                "success": True,

                "count": len(business_ids),

                "business_ids": business_ids
            },
            status=status.HTTP_200_OK
        )


# ==========================================
# REMOVE SAVED BUSINESS
# ==========================================

class SavedBusinessDeleteView(
    SavedBusinessBaseView
):

    @transaction.atomic
    def delete(self, request, business_id):

        deleted_count, _ = (
            SavedBusiness.objects.filter(

                user=request.user,

                business_id=business_id

            ).delete()
        )


        # Business is not in user's saved list.

        if deleted_count == 0:

            return Response(
                {
                    "success": True,

                    "removed": False,

                    "message":
                        "Business is not in your saved list."
                },
                status=status.HTTP_200_OK
            )


        # Successfully removed.

        return Response(
            {
                "success": True,

                "removed": True,

                "business_id": business_id,

                "message":
                    "Business removed from saved list."
            },
            status=status.HTTP_200_OK
        )
