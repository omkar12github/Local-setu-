from django.urls import path

from .review_admin_views import (
    AdminReviewStatisticsView,
    AdminReviewsView,
    AdminReviewModerationView,
    AdminReviewRepliesView,
    AdminReviewReplyModerationView,
    AdminReviewReportsView,
    AdminReviewReportResolveView,
)

urlpatterns = [

    # STATISTICS

    path(
        "statistics/",
        AdminReviewStatisticsView.as_view(),
        name="admin-review-statistics",
    ),

    # REVIEW MODERATION

    path(
        "",
        AdminReviewsView.as_view(),
        name="admin-reviews",
    ),

    path(
        "<int:review_id>/moderate/",
        AdminReviewModerationView.as_view(),
        name="admin-review-moderation",
    ),

    # OWNER REPLY MODERATION

    path(
        "replies/",
        AdminReviewRepliesView.as_view(),
        name="admin-review-replies",
    ),

    path(
        "replies/<int:reply_id>/moderate/",
        AdminReviewReplyModerationView.as_view(),
        name="admin-review-reply-moderation",
    ),

    # REPORT MODERATION

    path(
        "reports/",
        AdminReviewReportsView.as_view(),
        name="admin-review-reports",
    ),

    path(
        "reports/<int:report_id>/resolve/",
        AdminReviewReportResolveView.as_view(),
        name="admin-review-report-resolve",
    ),

]