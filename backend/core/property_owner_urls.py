from django.urls import path

from .property_owner_views import (
    OwnerPropertiesView,
    OwnerPropertyDetailView,
    SubmitPropertyView,
    ClosePropertyView,
    ArchivePropertyView,
    OwnerPropertyStatisticsView,
    OwnerPropertyBusinessesView,
)


urlpatterns = [

    # OWNER DASHBOARD STATISTICS

    path(
        "statistics/",
        OwnerPropertyStatisticsView.as_view(),
        name="owner-property-statistics",
    ),

    # APPROVED PROPERTY BUSINESSES

    path(
        "businesses/",
        OwnerPropertyBusinessesView.as_view(),
        name="owner-property-businesses",
    ),

    # SUBMIT FOR APPROVAL

    path(
        "<int:property_id>/submit/",
        SubmitPropertyView.as_view(),
        name="owner-property-submit",
    ),

    # MARK RENTED OR SOLD

    path(
        "<int:property_id>/close/",
        ClosePropertyView.as_view(),
        name="owner-property-close",
    ),

    # ARCHIVE

    path(
        "<int:property_id>/archive/",
        ArchivePropertyView.as_view(),
        name="owner-property-archive",
    ),

    # PROPERTY DETAILS AND EDIT

    path(
        "<int:property_id>/",
        OwnerPropertyDetailView.as_view(),
        name="owner-property-detail",
    ),

    # CREATE AND LIST

    path(
        "",
        OwnerPropertiesView.as_view(),
        name="owner-properties",
    ),
]