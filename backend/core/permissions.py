
from rest_framework.permissions import BasePermission


# ==========================================
# ADMIN PERMISSION
# ==========================================

class IsAdmin(BasePermission):

    message = "Administrator access is required."

    def has_permission(self, request, view):

        user = request.user

        return bool(
            user
            and user.is_authenticated
            and user.is_active
            and user.is_staff
            and user.role == "admin"
        )


# ==========================================
# BUSINESS OWNER PERMISSION
# ==========================================

class IsBusinessOwner(BasePermission):

    message = "Business owner access is required."

    def has_permission(self, request, view):

        user = request.user

        return bool(
            user
            and user.is_authenticated
            and user.is_active
            and user.role == "business"
        )


# ==========================================
# INDIVIDUAL USER PERMISSION
# ==========================================

class IsIndividualUser(BasePermission):

    message = "Individual user access is required."

    def has_permission(self, request, view):

        user = request.user

        return bool(
            user
            and user.is_authenticated
            and user.is_active
            and user.role == "user"
        )
