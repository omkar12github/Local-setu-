from rest_framework.permissions import BasePermission

from .models import Business, PropertyListing


# ==========================================
# ACCOUNT VALIDATION
# ==========================================

def is_active_account(user):
    return bool(
        user
        and user.is_authenticated
        and user.is_active
    )


def is_property_customer(user):
    return bool(
        is_active_account(user)
        and user.role == "user"
    )


def is_property_owner(user):
    return bool(
        is_active_account(user)
        and user.role == "business"
    )


def is_property_admin(user):
    return bool(
        is_active_account(user)
        and user.role == "admin"
        and user.is_staff
    )


# ==========================================
# OWNER BUSINESS QUERYSET
# ==========================================

def owner_property_businesses(user):

    if not is_property_owner(user):
        return Business.objects.none()

    return Business.objects.filter(
        owner=user,
        category="Property",
        status="approved",
    )


# ==========================================
# PUBLIC PROPERTY QUERYSET
# ==========================================

def public_properties():

    return (
        PropertyListing.objects
        .filter(
            status=PropertyListing.Status.APPROVED,
            business__status="approved",
            business__category="Property",
            business__owner__is_active=True,
            business__owner__role="business",
            category__is_active=True,
        )
        .select_related(
            "business",
            "category",
        )
        .prefetch_related(
            "images",
            "amenities",
        )
    )


# ==========================================
# OWNER PROPERTY QUERYSET
# ==========================================

def owner_properties(user):

    if not is_property_owner(user):
        return PropertyListing.objects.none()

    return (
        PropertyListing.objects
        .filter(
            business__owner=user,
            business__category="Property",
        )
        .select_related(
            "business",
            "category",
        )
        .prefetch_related(
            "images",
            "amenities",
        )
    )


# ==========================================
# CUSTOMER PERMISSION
# ==========================================

class IsPropertyCustomer(BasePermission):

    message = "An active customer account is required."

    def has_permission(self, request, view):
        return is_property_customer(request.user)


# ==========================================
# BUSINESS OWNER PERMISSION
# ==========================================

class IsPropertyOwner(BasePermission):

    message = "A business owner account is required."

    def has_permission(self, request, view):
        return is_property_owner(request.user)


# ==========================================
# ADMIN PERMISSION
# ==========================================

class IsPropertyAdmin(BasePermission):

    message = "Administrator access is required."

    def has_permission(self, request, view):
        return is_property_admin(request.user)


# ==========================================
# PROPERTY OWNERSHIP PERMISSION
# ==========================================

class OwnsProperty(BasePermission):

    message = "You cannot manage this property."

    def has_permission(self, request, view):
        return is_property_owner(request.user)

    def has_object_permission(self, request, view, obj):

        return bool(
            is_property_owner(request.user)
            and isinstance(obj, PropertyListing)
            and obj.business.owner_id == request.user.id
            and obj.business.category == "Property"
        )


# ==========================================
# PROPERTY MODIFICATION PERMISSION
# ==========================================

class CanEditProperty(BasePermission):

    message = "This property cannot currently be edited."

    def has_permission(self, request, view):
        return is_property_owner(request.user)

    def has_object_permission(self, request, view, obj):

        return bool(
            is_property_owner(request.user)
            and isinstance(obj, PropertyListing)
            and obj.business.owner_id == request.user.id
            and obj.business.category == "Property"
            and obj.business.status == "approved"
            and obj.status in [
                PropertyListing.Status.DRAFT,
                PropertyListing.Status.REJECTED,
            ]
        )