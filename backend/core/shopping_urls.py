from django.urls import path

from core.shopping_views import (
    PublicShopCategoriesView,
    PublicShopListView,
    PublicShopDetailView,
    OwnerRetailBusinessesView,
    OwnerShopListView,
    OwnerShopCreateView,
    OwnerShopDetailView,
)

from core.shopping_product_views import (
    PublicProductListView,
    PublicShopProductsView,
    PublicProductDetailView,
    OwnerProductStatisticsView,
    OwnerProductListCreateView,
    OwnerProductDetailView,
)

from core.shopping_image_views import (
    PublicProductImageView,
    OwnerProductImageListView,
    OwnerProductImageDetailView,
)

from core.shopping_offer_views import (
    PublicOfferListView,
    PublicShopOffersView,
    PublicOfferDetailView,
    OwnerOfferStatisticsView,
    OwnerOfferListCreateView,
    OwnerOfferDetailView,
)

from core.shopping_enquiry_views import (
    CustomerEnquiryCreateView,
    CustomerEnquiryListView,
    CustomerEnquiryDetailView,
    CustomerEnquiryStatisticsView,
    CustomerEnquiryCloseView,
    OwnerEnquiryListView,
    OwnerEnquiryDetailView,
    OwnerEnquiryReplyView,
    OwnerEnquiryCloseView,
    OwnerEnquiryStatisticsView,
)

from core.shopping_saved_views import (
    SavedProductListCreateView,
    SavedProductIdsView,
    SavedProductDeleteView,
    SavedProductStatisticsView,
)


urlpatterns = [

    # ==========================================
    # PUBLIC SHOP CATEGORIES
    # ==========================================

    path(
        "categories/",
        PublicShopCategoriesView.as_view(),
        name="public-shop-categories",
    ),

    # ==========================================
    # PUBLIC SHOP LISTINGS
    # ==========================================

    path(
        "public/",
        PublicShopListView.as_view(),
        name="public-shop-list",
    ),

    path(
        "public/<int:shop_id>/",
        PublicShopDetailView.as_view(),
        name="public-shop-detail",
    ),

    # ==========================================
    # PUBLIC PRODUCT CATALOGUE
    # ==========================================

    path(
        "products/",
        PublicProductListView.as_view(),
        name="public-product-list",
    ),

    path(
        "products/<int:product_id>/",
        PublicProductDetailView.as_view(),
        name="public-product-detail",
    ),

    path(
        "public/<int:shop_id>/products/",
        PublicShopProductsView.as_view(),
        name="public-shop-products",
    ),

    # ==========================================
    # PUBLIC PRODUCT IMAGES
    # ==========================================

    path(
        "products/<int:product_id>/images/<int:slot>/",
        PublicProductImageView.as_view(),
        name="public-product-image",
    ),

    # ==========================================
    # PUBLIC OFFERS
    # ==========================================

    path(
        "offers/",
        PublicOfferListView.as_view(),
        name="public-offer-list",
    ),

    path(
        "offers/<int:offer_id>/",
        PublicOfferDetailView.as_view(),
        name="public-offer-detail",
    ),

    path(
        "public/<int:shop_id>/offers/",
        PublicShopOffersView.as_view(),
        name="public-shop-offers",
    ),

    # ==========================================
    # OWNER RETAIL BUSINESSES
    # ==========================================

    path(
        "owner/businesses/",
        OwnerRetailBusinessesView.as_view(),
        name="owner-retail-businesses",
    ),

    # ==========================================
    # OWNER SHOP MANAGEMENT
    # ==========================================

    path(
        "owner/",
        OwnerShopListView.as_view(),
        name="owner-shop-list",
    ),

    path(
        "owner/businesses/<int:business_id>/profile/",
        OwnerShopCreateView.as_view(),
        name="owner-shop-create",
    ),

    path(
        "owner/<int:shop_id>/",
        OwnerShopDetailView.as_view(),
        name="owner-shop-detail",
    ),

    # ==========================================
    # OWNER PRODUCT MANAGEMENT
    # ==========================================

    path(
        "owner/products/statistics/",
        OwnerProductStatisticsView.as_view(),
        name="owner-product-statistics",
    ),

    path(
        "owner/products/",
        OwnerProductListCreateView.as_view(),
        name="owner-product-list-create",
    ),

    path(
        "owner/products/<int:product_id>/",
        OwnerProductDetailView.as_view(),
        name="owner-product-detail",
    ),

    # ==========================================
    # OWNER PRODUCT IMAGE MANAGEMENT
    # ==========================================

    path(
        "owner/products/<int:product_id>/images/",
        OwnerProductImageListView.as_view(),
        name="owner-product-image-list",
    ),

    path(
        "owner/products/<int:product_id>/images/<int:slot>/",
        OwnerProductImageDetailView.as_view(),
        name="owner-product-image-detail",
    ),

    # ==========================================
    # OWNER OFFER MANAGEMENT
    # ==========================================

    path(
        "owner/offers/statistics/",
        OwnerOfferStatisticsView.as_view(),
        name="owner-offer-statistics",
    ),

    path(
        "owner/offers/",
        OwnerOfferListCreateView.as_view(),
        name="owner-offer-list-create",
    ),

    path(
        "owner/offers/<int:offer_id>/",
        OwnerOfferDetailView.as_view(),
        name="owner-offer-detail",
    ),

    # ==========================================
    # CUSTOMER ENQUIRIES
    # ==========================================

    path(
        "enquiries/",
        CustomerEnquiryCreateView.as_view(),
        name="customer-enquiry-create",
    ),

    path(
        "enquiries/my/",
        CustomerEnquiryListView.as_view(),
        name="customer-enquiry-list",
    ),

    path(
        "enquiries/my/statistics/",
        CustomerEnquiryStatisticsView.as_view(),
        name="customer-enquiry-statistics",
    ),

    path(
        "enquiries/my/<int:enquiry_id>/",
        CustomerEnquiryDetailView.as_view(),
        name="customer-enquiry-detail",
    ),

    path(
        "enquiries/my/<int:enquiry_id>/close/",
        CustomerEnquiryCloseView.as_view(),
        name="customer-enquiry-close",
    ),

    # ==========================================
    # OWNER ENQUIRIES
    # ==========================================

    path(
        "owner/enquiries/",
        OwnerEnquiryListView.as_view(),
        name="owner-enquiry-list",
    ),

    path(
        "owner/enquiries/statistics/",
        OwnerEnquiryStatisticsView.as_view(),
        name="owner-enquiry-statistics",
    ),

    path(
        "owner/enquiries/<int:enquiry_id>/",
        OwnerEnquiryDetailView.as_view(),
        name="owner-enquiry-detail",
    ),

    path(
        "owner/enquiries/<int:enquiry_id>/reply/",
        OwnerEnquiryReplyView.as_view(),
        name="owner-enquiry-reply",
    ),

    path(
        "owner/enquiries/<int:enquiry_id>/close/",
        OwnerEnquiryCloseView.as_view(),
        name="owner-enquiry-close",
    ),

    # ==========================================
    # SAVED PRODUCTS
    # ==========================================

    path(
        "saved/",
        SavedProductListCreateView.as_view(),
        name="saved-product-list-create",
    ),

    path(
        "saved/ids/",
        SavedProductIdsView.as_view(),
        name="saved-product-ids",
    ),

    path(
        "saved/statistics/",
        SavedProductStatisticsView.as_view(),
        name="saved-product-statistics",
    ),

    path(
        "saved/<int:product_id>/",
        SavedProductDeleteView.as_view(),
        name="saved-product-delete",
    ),

]