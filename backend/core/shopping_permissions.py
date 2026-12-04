from django.utils import timezone

from rest_framework.permissions import BasePermission

from core.models import (
    Business,
    ShopProfile,
    ShopProduct,
    ShopProductImage,
    ShopOffer,
    ShopEnquiry,
    SavedProduct,
    ShopModerationStatus,
)

from core.shopping_categories import SHOPPING_CATEGORY


# ==========================================
# ACCOUNT VALIDATION
# ==========================================

def is_active_account(user):
    return bool(
        user
        and user.is_authenticated
        and user.is_active
    )


def is_shopping_customer(user):
    return (
        is_active_account(user)
        and user.role == "user"
    )


def is_shopping_owner(user):
    return (
        is_active_account(user)
        and user.role == "business"
    )


def is_shopping_admin(user):
    return (
        is_active_account(user)
        and user.role == "admin"
        and user.is_staff
    )


# ==========================================
# SHOP OWNERSHIP VALIDATION
# ==========================================

def get_shop_owner_id(obj):

    if isinstance(obj, Business):
        return obj.owner_id

    if isinstance(obj, ShopProfile):
        return obj.business.owner_id

    if isinstance(
        obj,
        (ShopProduct, ShopOffer, ShopEnquiry)
    ):
        return obj.shop.business.owner_id

    if isinstance(obj, ShopProductImage):
        return obj.product.shop.business.owner_id

    return None


def owns_shopping_object(user, obj):

    return (
        is_shopping_owner(user)
        and get_shop_owner_id(obj) == user.pk
    )


# ==========================================
# CUSTOMER PERMISSION
# ==========================================

class IsShoppingCustomer(BasePermission):

    message = (
        "An active individual user account is required."
    )

    def has_permission(self, request, view):
        return is_shopping_customer(request.user)

    def has_object_permission(self, request, view, obj):

        if not self.has_permission(request, view):
            return False

        if isinstance(obj, (ShopEnquiry, SavedProduct)):
            return obj.user_id == request.user.pk

        return False


# ==========================================
# BUSINESS OWNER PERMISSION
# ==========================================

class IsShoppingOwner(BasePermission):

    message = (
        "An active business owner account is required."
    )

    def has_permission(self, request, view):
        return is_shopping_owner(request.user)

    def has_object_permission(self, request, view, obj):
        return owns_shopping_object(request.user, obj)


# ==========================================
# ADMINISTRATOR PERMISSION
# ==========================================

class IsShoppingAdmin(BasePermission):

    message = (
        "Administrator permission is required."
    )

    def has_permission(self, request, view):
        return is_shopping_admin(request.user)

    def has_object_permission(self, request, view, obj):
        return is_shopping_admin(request.user)


# ==========================================
# PUBLIC SHOP VISIBILITY
# ==========================================

def public_shops():

    return ShopProfile.objects.filter(
        is_active=True,

        category__is_active=True,

        business__category=SHOPPING_CATEGORY,

        business__status="approved",

        business__owner__is_active=True,

        business__owner__role="business",

    ).select_related(
        "business",
        "category",
    )


# ==========================================
# PUBLIC PRODUCT VISIBILITY
# ==========================================

def public_products():

    return ShopProduct.objects.filter(
        shop__in=public_shops(),

        is_active=True,

        status=ShopModerationStatus.APPROVED,

    ).select_related(
        "shop",
        "shop__business",
        "shop__category",
    ).prefetch_related(
        "images",
    )


# ==========================================
# PUBLIC OFFER VISIBILITY
# ==========================================

def public_offers():

    now = timezone.now()

    return ShopOffer.objects.filter(
        shop__in=public_shops(),

        is_active=True,

        status=ShopModerationStatus.APPROVED,

        starts_at__lte=now,

        ends_at__gt=now,

    ).select_related(
        "shop",
        "shop__business",
    )


# ==========================================
# OWNER QUERYSETS
# ==========================================

def owner_shops(user):

    if not is_shopping_owner(user):
        return ShopProfile.objects.none()

    return ShopProfile.objects.filter(
        business__owner=user,

    ).select_related(
        "business",
        "category",
    )


def owner_products(user):

    if not is_shopping_owner(user):
        return ShopProduct.objects.none()

    return ShopProduct.objects.filter(
        shop__business__owner=user,

    ).select_related(
        "shop",
        "shop__business",
        "shop__category",
    ).prefetch_related(
        "images",
    )


def owner_offers(user):

    if not is_shopping_owner(user):
        return ShopOffer.objects.none()

    return ShopOffer.objects.filter(
        shop__business__owner=user,

    ).select_related(
        "shop",
        "shop__business",
    )


def owner_enquiries(user):

    if not is_shopping_owner(user):
        return ShopEnquiry.objects.none()

    return ShopEnquiry.objects.filter(
        shop__business__owner=user,

    ).select_related(
        "shop",
        "shop__business",
        "product",
    )


# ==========================================
# CUSTOMER QUERYSETS
# ==========================================

def customer_enquiries(user):

    if not is_shopping_customer(user):
        return ShopEnquiry.objects.none()

    return ShopEnquiry.objects.filter(
        user=user,

    ).select_related(
        "shop",
        "shop__business",
        "product",
    )


def customer_saved_products(user):

    if not is_shopping_customer(user):
        return SavedProduct.objects.none()

    return SavedProduct.objects.filter(
        user=user,

        product__in=public_products(),

    ).select_related(
        "product",
        "product__shop",
        "product__shop__business",
        "product__shop__category",
    ).prefetch_related(
        "product__images",
    )