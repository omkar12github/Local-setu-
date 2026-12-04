from django.urls import path

from .job_admin_views import (
    AdminJobStatisticsView,
    AdminJobCategoriesView,
    AdminJobCategoryDetailView,
    AdminEmployersView,
    AdminEmployerDetailView,
    AdminJobsView,
    AdminJobDetailView,
    AdminJobModerationView,
    AdminJobReportsView,
    AdminJobReportDetailView,
    AdminJobReportResolutionView,
)


urlpatterns = [

    # ======================================
    # ADMIN STATISTICS
    # ======================================

    path(
        "statistics/",
        AdminJobStatisticsView.as_view(),
        name="admin-job-statistics",
    ),


    # ======================================
    # ADMIN CATEGORY MANAGEMENT
    # ======================================

    path(
        "categories/",
        AdminJobCategoriesView.as_view(),
        name="admin-job-categories",
    ),

    path(
        "categories/<int:category_id>/",
        AdminJobCategoryDetailView.as_view(),
        name="admin-job-category-detail",
    ),


    # ======================================
    # ADMIN EMPLOYER MONITORING
    # ======================================

    path(
        "employers/",
        AdminEmployersView.as_view(),
        name="admin-job-employers",
    ),

    path(
        "employers/<int:employer_id>/",
        AdminEmployerDetailView.as_view(),
        name="admin-job-employer-detail",
    ),


    # ======================================
    # ADMIN JOB MANAGEMENT
    # ======================================

    path(
        "listings/",
        AdminJobsView.as_view(),
        name="admin-jobs",
    ),

    path(
        "listings/<int:job_id>/",
        AdminJobDetailView.as_view(),
        name="admin-job-detail",
    ),

    path(
        "listings/<int:job_id>/moderation/",
        AdminJobModerationView.as_view(),
        name="admin-job-moderation",
    ),


    # ======================================
    # ADMIN REPORT MANAGEMENT
    # ======================================

    path(
        "reports/",
        AdminJobReportsView.as_view(),
        name="admin-job-reports",
    ),

    path(
        "reports/<int:report_id>/",
        AdminJobReportDetailView.as_view(),
        name="admin-job-report-detail",
    ),

    path(
        "reports/<int:report_id>/resolve/",
        AdminJobReportResolutionView.as_view(),
        name="admin-job-report-resolution",
    ),

]