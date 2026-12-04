from django.urls import path

from .review_views import (
    PublicBusinessReviewsView,
    BusinessRatingSummaryView,
    ReviewCreateView,
    MyReviewsView,
    MyReviewDetailView,
    OwnerReviewsView,
    OwnerReviewReplyView,
    ReviewReportCreateView,
    MyReviewReportsView,
    MyReviewReportDetailView,
)

urlpatterns = [

    # PUBLIC REVIEWS

    path(
        "business/<int:business_id>/",
        PublicBusinessReviewsView.as_view(),
        name="public-business-reviews",
    ),

    path(
        "business/<int:business_id>/summary/",
        BusinessRatingSummaryView.as_view(),
        name="business-rating-summary",
    ),

    # INDIVIDUAL USER REVIEWS

    path(
        "business/<int:business_id>/create/",
        ReviewCreateView.as_view(),
        name="business-review-create",
    ),

    path(
        "my/",
        MyReviewsView.as_view(),
        name="my-reviews",
    ),

    path(
        "my/<int:review_id>/",
        MyReviewDetailView.as_view(),
        name="my-review-detail",
    ),

    # BUSINESS OWNER REVIEWS

    path(
        "owner/",
        OwnerReviewsView.as_view(),
        name="owner-reviews",
    ),

    path(
        "owner/<int:review_id>/reply/",
        OwnerReviewReplyView.as_view(),
        name="owner-review-reply",
    ),

    # REVIEW REPORTING

    path(
        "<int:review_id>/report/",
        ReviewReportCreateView.as_view(),
        name="review-report-create",
    ),

    path(
        "reports/my/",
        MyReviewReportsView.as_view(),
        name="my-review-reports",
    ),

    path(
        "reports/my/<int:report_id>/",
        MyReviewReportDetailView.as_view(),
        name="my-review-report-detail",
    ),

]