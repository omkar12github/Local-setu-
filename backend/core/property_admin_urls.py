from .property_engagement_views import (
    AdminPropertyReportsView,
    AdminPropertyReportResolutionView,
)

from django.urls import path

from .property_admin_views import (
    AdminPropertiesView,
    AdminPropertyDetailView,
    AdminPropertyModerationView,
    AdminFeaturedPropertyView,
    AdminPropertyImageView,
    AdminPropertyHistoryView,
    AdminPropertyStatisticsView,
)


urlpatterns = [

    # ADMIN PROPERTY REPORT MANAGEMENT

    path(
        "reports/",
        AdminPropertyReportsView.as_view(),
        name="admin-property-reports",
    ),

    path(
        "reports/<int:report_id>/resolve/",
        AdminPropertyReportResolutionView.as_view(),
        name="admin-property-report-resolution",
    ),


    path(
        "statistics/",
        AdminPropertyStatisticsView.as_view(),
        name="admin-property-statistics",
    ),

    path(
        "<int:property_id>/moderate/",
        AdminPropertyModerationView.as_view(),
        name="admin-property-moderate",
    ),

    path(
        "<int:property_id>/featured/",
        AdminFeaturedPropertyView.as_view(),
        name="admin-property-featured",
    ),

    path(
        "<int:property_id>/images/<int:image_id>/",
        AdminPropertyImageView.as_view(),
        name="admin-property-image",
    ),

    path(
        "<int:property_id>/history/",
        AdminPropertyHistoryView.as_view(),
        name="admin-property-history",
    ),

    path(
        "<int:property_id>/",
        AdminPropertyDetailView.as_view(),
        name="admin-property-detail",
    ),

    path(
        "",
        AdminPropertiesView.as_view(),
        name="admin-properties",
    ),
]