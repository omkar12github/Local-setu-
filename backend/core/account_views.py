from .districts import JHARKHAND_DISTRICTS

from django.db import transaction
from django.db.models import Q
from django.shortcuts import get_object_or_404
from django.utils import timezone

from rest_framework import generics, status
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.pagination import PageNumberPagination

from .models import User, Business, AccountAuditLog
from .permissions import IsAdmin

from .account_serializers import (
    ManagedAccountSerializer,
    AccountActionSerializer,
    AccountAuditSerializer,
)


# ==========================================
# PAGINATION
# ==========================================

class AccountPagination(PageNumberPagination):
    page_size = 20
    page_size_query_param = "page_size"
    max_page_size = 100


# ==========================================
# MANAGEABLE ACCOUNTS
# ==========================================

def manageable_accounts():
    return User.objects.filter(
        role__in=["user", "business"],
        is_staff=False,
        is_superuser=False
    )


# ==========================================
# ACCOUNT LIST
# ==========================================

class AccountListView(generics.ListAPIView):

    serializer_class = ManagedAccountSerializer
    permission_classes = [IsAdmin]
    pagination_class = AccountPagination

    def get_queryset(self):

        queryset = manageable_accounts()

        search = self.request.query_params.get(
            "search", ""
        ).strip()

        role = self.request.query_params.get("role")
        district = self.request.query_params.get("district")
        account_status = self.request.query_params.get("status")

        if search:
            queryset = queryset.filter(
                Q(name__icontains=search) |
                Q(email__icontains=search) |
                Q(business_name__icontains=search)
            )

        if role in ["user", "business"]:
            queryset = queryset.filter(role=role)

        if district in list(JHARKHAND_DISTRICTS):
            queryset = queryset.filter(district=district)

        if account_status == "active":
            queryset = queryset.filter(is_active=True)

        elif account_status == "suspended":
            queryset = queryset.filter(is_active=False)

        return queryset.order_by("-created_at", "-id")


# ==========================================
# ACCOUNT STATISTICS
# ==========================================

class AccountStatsView(APIView):

    permission_classes = [IsAdmin]

    def get(self, request):

        accounts = manageable_accounts()

        return Response({
            "total": accounts.count(),
            "active": accounts.filter(is_active=True).count(),
            "suspended": accounts.filter(is_active=False).count(),
            "verified": accounts.filter(is_verified=True).count(),
        })


# ==========================================
# ACCOUNT MANAGEMENT ACTIONS
# ==========================================

class AccountActionView(APIView):

    permission_classes = [IsAdmin]

    @transaction.atomic
    def patch(self, request, pk):

        serializer = AccountActionSerializer(
            data=request.data
        )

        serializer.is_valid(raise_exception=True)

        data = serializer.validated_data

        account = get_object_or_404(
            manageable_accounts().select_for_update(),
            pk=pk
        )

        # Prevent actions based on outdated account data.

        if account.updated_at != data["expected_updated_at"]:

            return Response({
                "message": (
                    "Account details have changed. "
                    "Refresh and try again."
                )
            }, status=status.HTTP_409_CONFLICT)

        previous_state = {
            "is_active": account.is_active,
            "is_verified": account.is_verified,
        }

        action = data["action"]

        if action == "suspend":
            account.is_active = False

        elif action == "reactivate":
            account.is_active = True

        elif action == "verify":

            if not account.is_active:
                return Response({
                    "message": "Reactivate the account before verification."
                }, status=status.HTTP_400_BAD_REQUEST)

            account.is_verified = True

        elif action == "unverify":
            account.is_verified = False

        new_state = {
            "is_active": account.is_active,
            "is_verified": account.is_verified,
        }

        if previous_state == new_state:

            return Response({
                "message": "The account already has this status."
            }, status=status.HTTP_409_CONFLICT)

        account.save(update_fields=[
            "is_active",
            "is_verified",
            "updated_at",
        ])

        affected_businesses = 0

        # Previously approved listings must be reviewed
        # again after an owner's account is suspended.

        if action == "suspend":

            affected_businesses = Business.objects.filter(
                owner=account,
                status="approved"
            ).update(
                status="pending",
                review_note=(
                    "Owner account suspended. "
                    "Listing requires another review."
                ),
                updated_at=timezone.now()
            )

        AccountAuditLog.objects.create(
            actor=request.user,
            target=account,
            action=action,
            reason=data["reason"],
            previous_state=previous_state,
            new_state=new_state
        )

        messages = {
            "suspend": "Account suspended successfully.",
            "reactivate": "Account reactivated successfully.",
            "verify": "Account marked as verified.",
            "unverify": "Account verification removed.",
        }

        return Response({
            "success": True,
            "message": messages[action],
            "affected_businesses": affected_businesses,
            "user": ManagedAccountSerializer(account).data,
        })


# ==========================================
# ACCOUNT AUDIT LOGS
# ==========================================

class AccountAuditListView(generics.ListAPIView):

    serializer_class = AccountAuditSerializer
    permission_classes = [IsAdmin]
    pagination_class = AccountPagination

    def get_queryset(self):

        return AccountAuditLog.objects.select_related(
            "actor",
            "target"
        ).order_by("-created_at", "-id")
