from django.urls import path

from .business_views import (
    BusinessListCreateView,
    BusinessDetailView,
)

from .public_business import (
    PublicBusinessListView,
    PublicBusinessDetailView,
)

from .business_images import (
    BusinessImageListView,
    BusinessImageManageView,
    PublicBusinessImageView,
)


from .location_views import BusinessLocationSuggestionsView

from .business_category_views import PublicBusinessCategoryView


urlpatterns = [
    path(
        "public/categories/",
        PublicBusinessCategoryView.as_view(),
        name="public-business-categories",
    ),

    path(
        "public/locations/",
        BusinessLocationSuggestionsView.as_view(),
        name="public-business-locations",
    ),


    # ======================================
    # PUBLIC BUSINESS DIRECTORY
    # ======================================

    path(
        "public/",
        PublicBusinessListView.as_view(),
        name="public-businesses"
    ),

    path(
        "public/<int:pk>/",
        PublicBusinessDetailView.as_view(),
        name="public-business-detail"
    ),

    path(
        "public/<int:pk>/images/<str:slot>/",
        PublicBusinessImageView.as_view(),
        name="public-business-image"
    ),

    # ======================================
    # PRIVATE BUSINESS IMAGE MANAGEMENT
    # ======================================

    path(
        "<int:pk>/images/",
        BusinessImageListView.as_view(),
        name="business-image-list"
    ),

    path(
        "<int:pk>/images/<str:slot>/",
        BusinessImageManageView.as_view(),
        name="business-image-manage"
    ),

    # ======================================
    # BUSINESS OWNER MANAGEMENT
    # ======================================

    path(
        "",
        BusinessListCreateView.as_view(),
        name="business-list-create"
    ),

    path(
        "<int:pk>/",
        BusinessDetailView.as_view(),
        name="business-detail"
    ),

]
