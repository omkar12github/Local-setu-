from django.urls import path


# ==========================================
# PUBLIC JOB VIEWS
# ==========================================

from .job_views import (
    PublicJobCategoriesView,
    PublicEmployersView,
    PublicEmployerDetailView,
    PublicJobsView,
    PublicJobDetailView,
    PublicEmployerJobsView,
    PublicJobStatisticsView,
)


# ==========================================
# EMPLOYER MANAGEMENT VIEWS
# ==========================================

from .job_employer_views import (
    OwnerEmployerBusinessesView,
    OwnerEmployersView,
    CreateEmployerProfileView,
    OwnerEmployerDetailView,
    OwnerJobsView,
    OwnerJobDetailView,
    OwnerJobRecruitmentView,
    OwnerJobStatisticsView,
)


# ==========================================
# JOB SEEKER VIEWS
# ==========================================

from .job_seeker_views import (
    JobSeekerProfileView,
    JobSeekerResumesView,
    JobSeekerResumeDetailView,
    JobSeekerResumeDownloadView,
)


# ==========================================
# APPLICATION MANAGEMENT VIEWS
# ==========================================

from .job_application_views import (
    CreateJobApplicationView,
    MyJobApplicationsView,
    MyJobApplicationDetailView,
    WithdrawJobApplicationView,
    MyJobApplicationStatisticsView,
    EmployerApplicationsView,
    EmployerApplicationDetailView,
    EmployerApplicationStatusView,
    EmployerApplicationResumeView,
    EmployerApplicationStatisticsView,
)


urlpatterns = [

    # ======================================
    # 1. PUBLIC JOB CATEGORIES
    # ======================================

    path(
        "categories/",
        PublicJobCategoriesView.as_view(),
        name="public-job-categories",
    ),


    # ======================================
    # 2. PUBLIC EMPLOYER DIRECTORY
    # ======================================

    path(
        "employers/",
        PublicEmployersView.as_view(),
        name="public-employers",
    ),

    path(
        "employers/<int:employer_id>/",
        PublicEmployerDetailView.as_view(),
        name="public-employer-detail",
    ),

    path(
        "employers/<int:employer_id>/jobs/",
        PublicEmployerJobsView.as_view(),
        name="public-employer-jobs",
    ),


    # ======================================
    # 3. PUBLIC JOB LISTINGS
    # ======================================

    path(
        "listings/",
        PublicJobsView.as_view(),
        name="public-jobs",
    ),

    path(
        "listings/<int:job_id>/",
        PublicJobDetailView.as_view(),
        name="public-job-detail",
    ),

    path(
        "statistics/",
        PublicJobStatisticsView.as_view(),
        name="public-job-statistics",
    ),


    # ======================================
    # 4. EMPLOYER PROFILE MANAGEMENT
    # ======================================

    path(
        "owner/businesses/",
        OwnerEmployerBusinessesView.as_view(),
        name="owner-employer-businesses",
    ),

    path(
        "owner/employers/",
        OwnerEmployersView.as_view(),
        name="owner-employers",
    ),

    path(
        "owner/businesses/<int:business_id>/profile/",
        CreateEmployerProfileView.as_view(),
        name="create-employer-profile",
    ),

    path(
        "owner/employers/<int:employer_id>/",
        OwnerEmployerDetailView.as_view(),
        name="owner-employer-detail",
    ),


    # ======================================
    # 5. OWNER JOB MANAGEMENT
    # ======================================

    path(
        "owner/jobs/statistics/",
        OwnerJobStatisticsView.as_view(),
        name="owner-job-statistics",
    ),

    path(
        "owner/jobs/",
        OwnerJobsView.as_view(),
        name="owner-jobs",
    ),

    path(
        "owner/jobs/<int:job_id>/",
        OwnerJobDetailView.as_view(),
        name="owner-job-detail",
    ),

    path(
        "owner/jobs/<int:job_id>/recruitment/",
        OwnerJobRecruitmentView.as_view(),
        name="owner-job-recruitment",
    ),


    # ======================================
    # 6. JOB SEEKER PROFILE
    # ======================================

    path(
        "seeker/profile/",
        JobSeekerProfileView.as_view(),
        name="job-seeker-profile",
    ),


    # ======================================
    # 7. PRIVATE RESUME MANAGEMENT
    # ======================================

    path(
        "seeker/resumes/",
        JobSeekerResumesView.as_view(),
        name="job-seeker-resumes",
    ),

    path(
        "seeker/resumes/<int:resume_id>/",
        JobSeekerResumeDetailView.as_view(),
        name="job-seeker-resume-detail",
    ),

    path(
        "seeker/resumes/<int:resume_id>/download/",
        JobSeekerResumeDownloadView.as_view(),
        name="job-seeker-resume-download",
    ),


    # ======================================
    # 8. CUSTOMER JOB APPLICATIONS
    # ======================================

    path(
        "applications/",
        CreateJobApplicationView.as_view(),
        name="create-job-application",
    ),

    path(
        "applications/my/",
        MyJobApplicationsView.as_view(),
        name="my-job-applications",
    ),

    path(
        "applications/my/statistics/",
        MyJobApplicationStatisticsView.as_view(),
        name="my-job-application-statistics",
    ),

    path(
        "applications/my/<int:application_id>/",
        MyJobApplicationDetailView.as_view(),
        name="my-job-application-detail",
    ),

    path(
        "applications/my/<int:application_id>/withdraw/",
        WithdrawJobApplicationView.as_view(),
        name="withdraw-job-application",
    ),


    # ======================================
    # 9. EMPLOYER APPLICATION MANAGEMENT
    # ======================================

    path(
        "owner/applications/statistics/",
        EmployerApplicationStatisticsView.as_view(),
        name="employer-application-statistics",
    ),

    path(
        "owner/applications/",
        EmployerApplicationsView.as_view(),
        name="employer-applications",
    ),

    path(
        "owner/applications/<int:application_id>/",
        EmployerApplicationDetailView.as_view(),
        name="employer-application-detail",
    ),

    path(
        "owner/applications/<int:application_id>/status/",
        EmployerApplicationStatusView.as_view(),
        name="employer-application-status",
    ),

    path(
        "owner/applications/<int:application_id>/resume/",
        EmployerApplicationResumeView.as_view(),
        name="employer-application-resume",
    ),

]

# ==========================================
# STEP 23.13 — SAVED JOBS AND REPORTING
# ==========================================

from .job_engagement_views import (
    SavedJobsView,
    SavedJobIdsView,
    SavedJobStatisticsView,
    SavedJobDetailView,
    CreateJobReportView,
    MyJobReportsView,
    MyJobReportDetailView,
)


urlpatterns += [

    # ======================================
    # SAVED JOBS
    # ======================================

    path(
        "saved/",
        SavedJobsView.as_view(),
        name="saved-jobs",
    ),

    path(
        "saved/ids/",
        SavedJobIdsView.as_view(),
        name="saved-job-ids",
    ),

    path(
        "saved/statistics/",
        SavedJobStatisticsView.as_view(),
        name="saved-job-statistics",
    ),

    path(
        "saved/<int:job_id>/",
        SavedJobDetailView.as_view(),
        name="saved-job-detail",
    ),


    # ======================================
    # JOB REPORTING
    # ======================================

    path(
        "reports/",
        CreateJobReportView.as_view(),
        name="create-job-report",
    ),

    path(
        "reports/my/",
        MyJobReportsView.as_view(),
        name="my-job-reports",
    ),

    path(
        "reports/my/<int:report_id>/",
        MyJobReportDetailView.as_view(),
        name="my-job-report-detail",
    ),

]