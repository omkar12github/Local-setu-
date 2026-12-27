from django.urls import path, include

from .property_views import (
    PublicPropertyCategoriesView,
    PublicPropertyAmenitiesView,
    PublicPropertiesView,
    PublicPropertyDetailView,
    FeaturedPropertiesView,
    PropertyStatisticsView,
    SimilarPropertiesView,
)


urlpatterns = [

    # CUSTOMER AND OWNER ENGAGEMENT

    path(
        "",
        include("core.property_engagement_urls"),
    ),


    # PROPERTY IMAGE MANAGEMENT

    path(
        "",
        include("core.property_image_urls"),
    ),


    # ======================================
    # PROPERTY OWNER MANAGEMENT
    # ======================================

    path(
        "owner/",
        include("core.property_owner_urls"),
    ),


    # PROPERTY CATEGORIES

    path(
        "categories/",
        PublicPropertyCategoriesView.as_view(),
        name="public-property-categories",
    ),

    # PROPERTY AMENITIES

    path(
        "amenities/",
        PublicPropertyAmenitiesView.as_view(),
        name="public-property-amenities",
    ),

    # FEATURED PROPERTIES

    path(
        "featured/",
        FeaturedPropertiesView.as_view(),
        name="featured-properties",
    ),

    # PROPERTY STATISTICS

    path(
        "statistics/",
        PropertyStatisticsView.as_view(),
        name="property-statistics",
    ),

    # SIMILAR PROPERTIES

    path(
        "<int:property_id>/similar/",
        SimilarPropertiesView.as_view(),
        name="similar-properties",
    ),

    # PROPERTY DETAILS

    path(
        "<int:property_id>/",
        PublicPropertyDetailView.as_view(),
        name="public-property-detail",
    ),

    # ALL PUBLIC PROPERTIES

    path(
        "",
        PublicPropertiesView.as_view(),
        name="public-properties",
    ),
]