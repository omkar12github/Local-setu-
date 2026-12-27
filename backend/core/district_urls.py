from django.urls import path

from .district_views import (
    PublicDistrictListView,
    PublicDistrictDetailView,
    PublicDistrictImageView,
    AdminDistrictManageView,
)


urlpatterns = [

    path(
        "districts/",
        PublicDistrictListView.as_view(),
        name="district-list"
    ),

    path(
        "districts/<slug:slug>/",
        PublicDistrictDetailView.as_view(),
        name="district-detail"
    ),

    path(
        "districts/<slug:slug>/image/",
        PublicDistrictImageView.as_view(),
        name="district-image"
    ),

    path(
        "admin/districts/<slug:slug>/",
        AdminDistrictManageView.as_view(),
        name="admin-district-manage"
    ),

]