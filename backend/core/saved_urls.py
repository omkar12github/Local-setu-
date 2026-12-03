from django.urls import path

from .saved_views import (
    SavedBusinessListCreateView,
    SavedBusinessIdsView,
    SavedBusinessDeleteView,
)


# ==========================================
# SAVED BUSINESS API URLS
# ==========================================

urlpatterns = [

    # GET ALL SAVED BUSINESSES
    # POST SAVE A NEW BUSINESS

    path(
        "",
        SavedBusinessListCreateView.as_view(),
        name="saved-business-list-create"
    ),


    # GET SAVED BUSINESS IDS

    path(
        "ids/",
        SavedBusinessIdsView.as_view(),
        name="saved-business-ids"
    ),


    # DELETE SAVED BUSINESS

    path(
        "<int:business_id>/",
        SavedBusinessDeleteView.as_view(),
        name="saved-business-delete"
    ),

]