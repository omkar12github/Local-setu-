from django.urls import path

from .property_engagement_views import (
    SavedPropertiesView,
    SavedPropertyIdsView,
    RemoveSavedPropertyView,
    CustomerPropertyEnquiriesView,
    CustomerEnquiryDetailView,
    OwnerPropertyEnquiriesView,
    OwnerEnquiryStatusView,
    PropertyContactView,
    CustomerPropertyReportView,
)


urlpatterns = [

    # SAVED PROPERTIES

    path(
        "saved/",
        SavedPropertiesView.as_view(),
        name="saved-properties",
    ),

    path(
        "saved/ids/",
        SavedPropertyIdsView.as_view(),
        name="saved-property-ids",
    ),

    path(
        "saved/<int:property_id>/",
        RemoveSavedPropertyView.as_view(),
        name="remove-saved-property",
    ),

    # CUSTOMER ENQUIRIES

    path(
        "enquiries/",
        CustomerPropertyEnquiriesView.as_view(),
        name="customer-property-enquiries",
    ),

    path(
        "enquiries/<int:enquiry_id>/",
        CustomerEnquiryDetailView.as_view(),
        name="customer-property-enquiry-detail",
    ),

    # OWNER ENQUIRIES

    path(
        "owner/enquiries/",
        OwnerPropertyEnquiriesView.as_view(),
        name="owner-property-enquiries",
    ),

    path(
        "owner/enquiries/<int:enquiry_id>/status/",
        OwnerEnquiryStatusView.as_view(),
        name="owner-property-enquiry-status",
    ),

    # CONTACT OWNER

    path(
        "<int:property_id>/contact/",
        PropertyContactView.as_view(),
        name="property-contact",
    ),

    # PROPERTY REPORTS

    path(
        "reports/",
        CustomerPropertyReportView.as_view(),
        name="customer-property-report",
    ),
]