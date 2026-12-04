from django.urls import path

from core.shopping_admin_views import (
    AdminShoppingStatisticsView,
    AdminShopCategoryListCreateView,
    AdminShopCategoryDetailView,
    AdminShopListView,
    AdminShopDetailView,
    AdminProductListView,
    AdminProductDetailView,
    AdminProductModerationView,
    AdminProductImageView,
    AdminOfferListView,
    AdminOfferDetailView,
    AdminOfferModerationView,
)


urlpatterns = [

    # ==========================================
    # ADMIN STATISTICS
    # ==========================================

    path(
        "statistics/",
        AdminShoppingStatisticsView.as_view(),
        name="admin-shopping-statistics",
    ),

    # ==========================================
    # CATEGORY MANAGEMENT
    # ==========================================

    path(
        "categories/",
        AdminShopCategoryListCreateView.as_view(),
        name="admin-shop-category-list-create",
    ),

    path(
        "categories/<int:category_id>/",
        AdminShopCategoryDetailView.as_view(),
        name="admin-shop-category-detail",
    ),

    # ==========================================
    # SHOP MANAGEMENT
    # ==========================================

    path(
        "shops/",
        AdminShopListView.as_view(),
        name="admin-shop-list",
    ),

    path(
        "shops/<int:shop_id>/",
        AdminShopDetailView.as_view(),
        name="admin-shop-detail",
    ),

    # ==========================================
    # PRODUCT MANAGEMENT
    # ==========================================

    path(
        "products/",
        AdminProductListView.as_view(),
        name="admin-shop-product-list",
    ),

    path(
        "products/<int:product_id>/",
        AdminProductDetailView.as_view(),
        name="admin-shop-product-detail",
    ),

    path(
        "products/<int:product_id>/moderate/",
        AdminProductModerationView.as_view(),
        name="admin-shop-product-moderate",
    ),

    # ==========================================
    # PRIVATE PRODUCT IMAGE PREVIEW
    # ==========================================

    path(
        "products/<int:product_id>/images/<int:slot>/",
        AdminProductImageView.as_view(),
        name="admin-shop-product-image",
    ),

    # ==========================================
    # OFFER MANAGEMENT
    # ==========================================

    path(
        "offers/",
        AdminOfferListView.as_view(),
        name="admin-shop-offer-list",
    ),

    path(
        "offers/<int:offer_id>/",
        AdminOfferDetailView.as_view(),
        name="admin-shop-offer-detail",
    ),

    path(
        "offers/<int:offer_id>/moderate/",
        AdminOfferModerationView.as_view(),
        name="admin-shop-offer-moderate",
    ),

]