from .festival_offer_api import AdminFestivalOfferViewSet
from django.urls import path
from .public_pricing import PublicBusinessPlansView

from rest_framework.routers import SimpleRouter

from .pricing_api import AdminBusinessPlanViewSet


router = SimpleRouter()

router.register(
    "admin/business-plans",
    AdminBusinessPlanViewSet,
    basename="admin-business-plan"
)

router.register(
    "admin/festival-offers",
    AdminFestivalOfferViewSet,
    basename="admin-festival-offer"
)

urlpatterns = [
    path(
        "business-plans/",
        PublicBusinessPlansView.as_view(),
        name="public-business-plans"
    ),
]

urlpatterns += router.urls
