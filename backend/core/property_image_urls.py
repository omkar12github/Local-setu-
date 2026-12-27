from django.urls import path

from .property_image_views import (
    PublicPropertyImageView,
    OwnerPropertyImagesView,
    OwnerPropertyImageDetailView,
    SetPropertyCoverView,
    ReorderPropertyImagesView,
)


urlpatterns = [

    # PUBLIC APPROVED IMAGE

    path(
        "<int:property_id>/images/<int:image_id>/",
        PublicPropertyImageView.as_view(),
        name="public-property-image",
    ),

    # OWNER IMAGE LIST AND UPLOAD

    path(
        "owner/<int:property_id>/images/",
        OwnerPropertyImagesView.as_view(),
        name="owner-property-images",
    ),

    # OWNER IMAGE REORDER

    path(
        "owner/<int:property_id>/images/reorder/",
        ReorderPropertyImagesView.as_view(),
        name="owner-property-image-reorder",
    ),

    # OWNER COVER IMAGE

    path(
        "owner/<int:property_id>/images/<int:image_id>/cover/",
        SetPropertyCoverView.as_view(),
        name="owner-property-image-cover",
    ),

    # OWNER PREVIEW AND DELETE

    path(
        "owner/<int:property_id>/images/<int:image_id>/",
        OwnerPropertyImageDetailView.as_view(),
        name="owner-property-image-detail",
    ),
]