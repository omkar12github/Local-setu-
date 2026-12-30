from django.urls import path

from .business_category_admin import (
    router as business_category_router,
)

from .admin_views import (
    AdminUserListView,
    AdminBusinessListView,
    AdminBusinessReviewView,
)


urlpatterns = [

    path(
        "users/",
        AdminUserListView.as_view(),
        name="admin-user-list"
    ),

    path(
        "businesses/",
        AdminBusinessListView.as_view(),
        name="admin-business-list"
    ),

    path(
        "businesses/<int:pk>/review/",
        AdminBusinessReviewView.as_view(),
        name="admin-business-review"
    ),

]


urlpatterns += business_category_router.urls
