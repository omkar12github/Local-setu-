from django.utils import timezone
from rest_framework.permissions import BasePermission

from .job_models import (
    EmployerProfile,
    JobPosting,
    JobSeekerProfile,
    JobSeekerResume,
    JobApplication,
    SavedJob,
    JobReport,
)

from .job_constants import (
    JobModerationStatus,
    RecruitmentStatus,
    ApplicationStatus,
    JOB_DEFAULT_MINIMUM_AGE,
)


# ==========================================
# ACCOUNT ROLE HELPERS
# ==========================================

def is_active_account(user):
    return bool(
        user
        and user.is_authenticated
        and user.is_active
    )


def is_job_seeker(user):
    return (
        is_active_account(user)
        and user.role == "user"
    )


def is_job_employer(user):
    return (
        is_active_account(user)
        and user.role == "business"
    )


def is_job_admin(user):
    return (
        is_active_account(user)
        and user.role == "admin"
        and user.is_staff
    )


# ==========================================
# ROLE-BASED PERMISSIONS
# ==========================================

class IsJobSeeker(BasePermission):

    message = (
        "An active individual customer account is required."
    )

    def has_permission(self, request, view):
        return is_job_seeker(request.user)


class IsJobEmployer(BasePermission):

    message = (
        "An active business owner account is required."
    )

    def has_permission(self, request, view):
        return is_job_employer(request.user)


class IsJobAdmin(BasePermission):

    message = "Administrator access is required."

    def has_permission(self, request, view):
        return is_job_admin(request.user)


# ==========================================
# PUBLIC EMPLOYER VISIBILITY
# ==========================================

def public_employers():

    return (
        EmployerProfile.objects
        .filter(
            is_active=True,
            business__status="approved",
            business__owner__is_active=True,
            business__owner__role="business",
        )
        .select_related(
            "business",
        )
    )


# ==========================================
# PUBLIC JOB VISIBILITY
# ==========================================

def public_jobs():

    return (
        JobPosting.objects
        .filter(
            employer__in=public_employers(),
            category__is_active=True,
            status=JobModerationStatus.APPROVED,
            recruitment_status=RecruitmentStatus.OPEN,
            application_deadline__gt=timezone.now(),
        )
        .select_related(
            "employer",
            "employer__business",
            "category",
        )
    )


# ==========================================
# EMPLOYER-OWNED RECORDS
# ==========================================

def owned_employers(user):

    if not is_job_employer(user):
        return EmployerProfile.objects.none()

    return (
        EmployerProfile.objects
        .filter(
            business__owner=user,
        )
        .select_related(
            "business",
        )
    )


def owned_jobs(user):

    if not is_job_employer(user):
        return JobPosting.objects.none()

    return (
        JobPosting.objects
        .filter(
            employer__business__owner=user,
        )
        .select_related(
            "employer",
            "employer__business",
            "category",
        )
    )


def owned_job_applications(user):

    if not is_job_employer(user):
        return JobApplication.objects.none()

    return (
        JobApplication.objects
        .filter(
            job__employer__business__owner=user,
            job__employer__is_active=True,
            job__employer__business__status="approved",
            applicant__is_active=True,
            applicant__role="user",
        )
        .select_related(
            "job",
            "job__employer",
            "job__employer__business",
            "applicant",
            "resume",
        )
    )


# ==========================================
# JOB SEEKER-OWNED RECORDS
# ==========================================

def seeker_profiles(user):

    if not is_job_seeker(user):
        return JobSeekerProfile.objects.none()

    return JobSeekerProfile.objects.filter(
        user=user,
    )


def seeker_resumes(user):

    if not is_job_seeker(user):
        return JobSeekerResume.objects.none()

    return JobSeekerResume.objects.filter(
        seeker__user=user,
    )


def seeker_applications(user):

    if not is_job_seeker(user):
        return JobApplication.objects.none()

    return (
        JobApplication.objects
        .filter(
            applicant=user,
        )
        .select_related(
            "job",
            "job__employer",
            "job__employer__business",
            "resume",
        )
    )


def seeker_saved_jobs(user):

    if not is_job_seeker(user):
        return SavedJob.objects.none()

    return (
        SavedJob.objects
        .filter(
            user=user,
            job__in=public_jobs(),
        )
        .select_related(
            "job",
            "job__category",
            "job__employer",
            "job__employer__business",
        )
    )


def seeker_job_reports(user):

    if not is_job_seeker(user):
        return JobReport.objects.none()

    return JobReport.objects.filter(
        reporter=user,
    ).select_related("job")


# ==========================================
# OBJECT-LEVEL PERMISSIONS
# ==========================================

class IsEmployerProfileOwner(IsJobEmployer):

    def has_object_permission(
        self, request, view, obj
    ):
        return (
            is_job_employer(request.user)
            and obj.business.owner_id == request.user.pk
        )


class IsJobPostingOwner(IsJobEmployer):

    def has_object_permission(
        self, request, view, obj
    ):
        return (
            is_job_employer(request.user)
            and obj.employer.business.owner_id
            == request.user.pk
        )


class IsJobApplicationOwner(IsJobSeeker):

    def has_object_permission(
        self, request, view, obj
    ):
        return (
            is_job_seeker(request.user)
            and obj.applicant_id == request.user.pk
        )


class IsEmployerApplicationOwner(IsJobEmployer):

    def has_object_permission(
        self, request, view, obj
    ):
        return owned_job_applications(
            request.user
        ).filter(
            pk=obj.pk,
        ).exists()


class IsResumeOwner(IsJobSeeker):

    def has_object_permission(
        self, request, view, obj
    ):
        return (
            is_job_seeker(request.user)
            and obj.seeker.user_id == request.user.pk
        )


# ==========================================
# VERIFIED EMPLOYMENT ELIGIBILITY
# ==========================================

def has_verified_job_eligibility(user, job=None):

    if not is_job_seeker(user):
        return False

    minimum_age = JOB_DEFAULT_MINIMUM_AGE

    if job is not None:
        minimum_age = max(
            minimum_age,
            job.minimum_age,
        )

    return seeker_profiles(user).filter(
        is_active=True,
        verified_age_floor__gte=minimum_age,
        eligibility_verified_at__isnull=False,
        eligibility_verified_at__lte=timezone.now(),
    ).exists()


class IsVerifiedJobSeeker(IsJobSeeker):

    message = (
        "Verified employment eligibility is required."
    )

    def has_permission(self, request, view):
        return has_verified_job_eligibility(
            request.user,
        )


# ==========================================
# PRIVATE RESUME ACCESS
# ==========================================

def can_employer_access_resume(user, application):

    if not is_job_employer(user):
        return False

    if not application.resume_id:
        return False

    if not application.resume_shared_at:
        return False

    if application.resume_shared_at > timezone.now():
        return False

    if application.status in {
        ApplicationStatus.WITHDRAWN,
        ApplicationStatus.REJECTED,
    }:
        return False

    if (
        application.resume.seeker.user_id
        != application.applicant_id
    ):
        return False

    if not application.resume.seeker.is_active:
        return False

    if not has_verified_job_eligibility(
        application.applicant,
        application.job,
    ):
        return False

    return owned_job_applications(
        user
    ).filter(
        pk=application.pk,
    ).exists()