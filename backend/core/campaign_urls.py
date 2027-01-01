from django.urls import path
from rest_framework.routers import SimpleRouter

from .campaign_api import (
    AdminCampaignViewSet,
    CampaignOptionsView,
    PublicCampaignView,
)


router = SimpleRouter()

router.register(
    "admin/campaigns",
    AdminCampaignViewSet,
    basename="admin-campaign",
)


urlpatterns = [
    path(
        "campaigns/active/",
        PublicCampaignView.as_view(),
        name="active-campaigns",
    ),
    path(
        "admin/campaign-options/",
        CampaignOptionsView.as_view(),
        name="campaign-options",
    ),
]

urlpatterns += router.urls
