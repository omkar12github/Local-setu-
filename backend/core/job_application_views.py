from django.conf import settings
from django.db import transaction
from django.db.models import Q, Count, F
from django.shortcuts import get_object_or_404
from django.utils import timezone

from rest_framework import serializers, status
from rest_framework.exceptions import (
    PermissionDenied,
    ValidationError,
)
from rest_framework.parsers import JSONParser
from rest_framework.response import Response
from rest_framework.throttling import UserRateThrottle

from .job_models import (
    JobApplication,
    JobApplicationHistory,
    JobSeekerResume,
    JobSeekerProfile,
)

from .job_constants import (
    ApplicationStatus,
    can_withdraw_application,
    can_employer_change_application_status,
    JOB_DEFAULT_MINIMUM_AGE,
)

from .job_permissions import (
    IsJobApplicationOwner,
    IsVerifiedJobSeeker,
    IsEmployerApplicationOwner,
    public_jobs,
    seeker_applications,
    has_verified_job_eligibility,
    owned_job_applications,
    owned_employers,
    owned_jobs,
    can_employer_access_resume,
)

from .job_serializers import (
    JobApplicationCreateSerializer,
    JobApplicationSerializer,
    JobApplicationDetailSerializer,
    ApplicationWithdrawSerializer,
    EmployerApplicationSerializer,
    EmployerApplicationDetailSerializer,
    ApplicationStatusUpdateSerializer,
)

from .job_views import JobPagination

from .job_seeker_views import (
    JobSeekerBaseView,
    lock_job_seeker_account,
    lock_job_seeker_profile,
)

from .job_employer_views import (
    JobConflict,
    EmployerJobBaseView,
    lock_owned_job,
    lock_active_job_category,
)

from .job_resume_utils import (
    private_resume_response,
)


# ==========================================
# APPLICATION SUBMISSION THROTTLE
# ==========================================

class JobApplicationThrottle(UserRateThrottle):

    scope = "job_application_submit"

    rate = "10/hour"


# ==========================================
# CUSTOMER APPLICATION FILTERS
# ==========================================

class MyApplicationFilterSerializer(
    serializers.Serializer
):

    status = serializers.ChoiceField(
        choices=[
            ("all", "All applications"),
            *ApplicationStatus.choices,
        ],
        required=False,
        default="all",
    )

    search = serializers.CharField(
        max_length=100,
        required=False,
        allow_blank=True,
        default="",
    )


# ==========================================
# EMPLOYER APPLICATION FILTERS
# ==========================================

class EmployerApplicationFilterSerializer(
    MyApplicationFilterSerializer
):

    employer_id = serializers.IntegerField(
        required=False,
        min_value=1,
        max_value=9223372036854775807,
    )

    job_id = serializers.IntegerField(
        required=False,
        min_value=1,
        max_value=9223372036854775807,
    )


# ==========================================
# FILTER CUSTOMER APPLICATIONS
# ==========================================

def filter_my_applications(queryset, filters):

    application_status = filters.get(
        "status",
        "all",
    )

    if application_status != "all":

        queryset = queryset.filter(
            status=application_status,
        )

    search = filters.get(
        "search",
        "",
    ).strip()

    if search:

        queryset = queryset.filter(
            Q(job__title__icontains=search)
            |
            Q(
                job__employer__business__business_name__icontains=search
            )
            |
            Q(job__town__icontains=search)
        )

    return queryset.order_by(
        "-submitted_at",
        "-id",
    )


# ==========================================
# ELIGIBLE EMPLOYER APPLICATIONS
# ==========================================

def eligible_employer_applications(user):

    return (
        owned_job_applications(user)

        .filter(
            applicant__job_seeker_profile__is_active=True,

            applicant__job_seeker_profile__verified_age_floor__gte=(
                JOB_DEFAULT_MINIMUM_AGE
            ),

            applicant__job_seeker_profile__eligibility_verified_at__lte=(
                timezone.now()
            ),
        )

        .filter(
            applicant__job_seeker_profile__verified_age_floor__gte=F(
                "job__minimum_age"
            ),
        )
    )


# ==========================================
# FILTER EMPLOYER APPLICATIONS
# ==========================================

def filter_employer_applications(user, filters):

    queryset = eligible_employer_applications(
        user,
    )

    employer_id = filters.get("employer_id")

    job_id = filters.get("job_id")

    if employer_id:

        employer = get_object_or_404(
            owned_employers(user),
            pk=employer_id,
        )

        queryset = queryset.filter(
            job__employer_id=employer.pk,
        )

    if job_id:

        job = get_object_or_404(
            owned_jobs(user),
            pk=job_id,
        )

        queryset = queryset.filter(
            job_id=job.pk,
        )

    return filter_my_applications(
        queryset,
        filters,
    )


# ==========================================
# LOCK PUBLIC JOB FOR APPLICATION
# ==========================================

def lock_public_application_job(job_id):

    visible_job = get_object_or_404(
        public_jobs().select_related(
            "employer__business__owner",
        ),
        pk=job_id,
    )

    employer_account = (
        visible_job.employer.business.owner
    )

    job = lock_owned_job(
        employer_account,
        job_id,
    )

    category = lock_active_job_category(
        job.category_id,
    )

    job.category = category

    if not public_jobs().filter(
        pk=job.pk,
    ).exists():

        raise JobConflict(
            "This vacancy is no longer accepting applications."
        )

    return job


# ==========================================
# LOCK CUSTOMER APPLICATION
# ==========================================

def lock_my_application(
    user,
    application_id,
):

    account = lock_job_seeker_account(
        user,
    )

    return get_object_or_404(
        JobApplication.objects.select_for_update(),
        pk=application_id,
        applicant_id=account.pk,
    )


# ==========================================
# LOCK EMPLOYER APPLICATION
# ==========================================

def lock_employer_application(
    user,
    application_id,
):

    existing = get_object_or_404(
        eligible_employer_applications(user),
        pk=application_id,
    )

    # Lock employer account, business,
    # employer profile and job first.

    job = lock_owned_job(
        user,
        existing.job_id,
    )

    applicant = lock_job_seeker_account(
        existing.applicant,
    )

    profile = get_object_or_404(
        JobSeekerProfile.objects.select_for_update(),
        user_id=applicant.pk,
    )

    application = get_object_or_404(
        JobApplication.objects.select_for_update(),
        pk=application_id,
        job_id=job.pk,
        applicant_id=applicant.pk,
    )

    if not profile.is_active:

        raise PermissionDenied(
            "This application is no longer accessible."
        )

    # Recheck ownership and eligibility
    # after acquiring database locks.

    if not eligible_employer_applications(
        user,
    ).filter(
        pk=application.pk,
    ).exists():

        raise PermissionDenied(
            "This application is no longer accessible."
        )

    application.job = job

    application.applicant = applicant

    return application


# ==========================================
# APPLICATION HISTORY HELPER
# ==========================================

def record_application_history(
    application,
    changed_by,
    previous_status,
    new_status,
    note="",
):

    return JobApplicationHistory.objects.create(
        application=application,
        changed_by=changed_by,
        previous_status=previous_status,
        new_status=new_status,
        note=note,
    )


# ==========================================
# APPLICATION STATISTICS HELPER
# ==========================================

def get_application_statistics(queryset):

    rows = (
        queryset
        .order_by()
        .values("status")
        .annotate(count=Count("pk"))
    )

    counts = {
        value: 0
        for value, label
        in ApplicationStatus.choices
    }

    for row in rows:

        counts[row["status"]] = row["count"]

    active_count = (
        counts[ApplicationStatus.SUBMITTED]
        +
        counts[ApplicationStatus.UNDER_REVIEW]
        +
        counts[ApplicationStatus.SHORTLISTED]
        +
        counts[ApplicationStatus.INTERVIEW]
    )

    return {
        "total": sum(counts.values()),
        "active": active_count,
        **counts,
    }


# ==========================================
# 1. SUBMIT JOB APPLICATION
# ==========================================

class CreateJobApplicationView(
    JobSeekerBaseView
):

    permission_classes = [
        IsVerifiedJobSeeker,
    ]

    parser_classes = [
        JSONParser,
    ]

    throttle_classes = [
        JobApplicationThrottle,
    ]

    @transaction.atomic
    def post(self, request):

        # Keep application submission disabled
        # until trusted eligibility verification
        # and safety infrastructure are ready.

        if not getattr(
            settings,
            "JOB_APPLICATIONS_ENABLED",
            False,
        ):

            return Response(
                {
                    "success": False,
                    "message": (
                        "Job applications are currently unavailable."
                    ),
                },
                status=status.HTTP_503_SERVICE_UNAVAILABLE,
            )

        serializer = JobApplicationCreateSerializer(
            data=request.data,
        )

        serializer.is_valid(
            raise_exception=True,
        )

        data = serializer.validated_data

        # ----------------------------------
        # LOCK VACANCY
        # ----------------------------------

        job = lock_public_application_job(
            data["job_id"],
        )

        # ----------------------------------
        # LOCK APPLICANT PROFILE
        # ----------------------------------

        profile = lock_job_seeker_profile(
            request.user,
        )

        account = profile.user

        if not profile.is_active:

            raise PermissionDenied(
                "An active career profile is required."
            )

        if not has_verified_job_eligibility(
            account,
            job,
        ):

            raise PermissionDenied(
                "Verified eligibility for this vacancy "
                "is required."
            )

        # ----------------------------------
        # PREVENT DUPLICATE APPLICATIONS
        # ----------------------------------

        existing = JobApplication.objects.filter(
            job=job,
            applicant=account,
        ).first()

        if existing:

            return Response(
                {
                    "success": False,
                    "message": (
                        "You have already applied for this vacancy."
                    ),
                    "application_id": existing.pk,
                },
                status=status.HTTP_409_CONFLICT,
            )

        # ----------------------------------
        # VERIFY RESUME OWNERSHIP
        # ----------------------------------

        resume = None

        resume_id = data.get("resume_id")

        share_resume = data.get(
            "share_resume",
            False,
        )

        if resume_id:

            if not share_resume:

                raise ValidationError({
                    "share_resume": (
                        "Explicit resume-sharing consent "
                        "is required."
                    )
                })

            resume = get_object_or_404(
                JobSeekerResume.objects.select_for_update(),
                pk=resume_id,
                seeker=profile,
            )

            if (
                not resume.file
                or not resume.file.storage.exists(
                    resume.file.name
                )
            ):

                raise ValidationError({
                    "resume_id": (
                        "The selected resume is unavailable."
                    )
                })

        if job.resume_required and resume is None:

            raise ValidationError({
                "resume_id": (
                    "This vacancy requires a resume."
                )
            })

        # ----------------------------------
        # FINAL PUBLIC VISIBILITY CHECK
        # ----------------------------------

        if not public_jobs().filter(
            pk=job.pk,
        ).exists():

            raise JobConflict(
                "This vacancy is no longer accepting applications."
            )

        # ----------------------------------
        # CREATE APPLICATION
        # ----------------------------------

        now = timezone.now()

        application = JobApplication.objects.create(
            job=job,
            applicant=account,
            resume=resume,
            resume_shared_at=now if resume else None,
            qualification=profile.qualification,
            experience_months=profile.experience_months,
            skills=profile.skills,
            cover_letter=data.get("cover_letter", ""),
            status=ApplicationStatus.SUBMITTED,
            status_updated_at=now,
        )

        # ----------------------------------
        # SAVE INITIAL STATUS HISTORY
        # ----------------------------------

        record_application_history(
            application=application,
            changed_by=account,
            previous_status="",
            new_status=ApplicationStatus.SUBMITTED,
            note="Application submitted.",
        )

        return Response(
            {
                "success": True,
                "message": (
                    "Application submitted successfully."
                ),
                "application": JobApplicationSerializer(
                    application,
                ).data,
            },
            status=status.HTTP_201_CREATED,
        )


# ==========================================
# 2. MY JOB APPLICATIONS
# ==========================================

class MyJobApplicationsView(
    JobSeekerBaseView
):

    def get(self, request):

        filters = MyApplicationFilterSerializer(
            data=request.query_params,
        )

        filters.is_valid(
            raise_exception=True,
        )

        queryset = filter_my_applications(
            seeker_applications(request.user),
            filters.validated_data,
        )

        paginator = JobPagination()

        page = paginator.paginate_queryset(
            queryset,
            request,
            view=self,
        )

        data = JobApplicationSerializer(
            page,
            many=True,
        ).data

        return paginator.job_response(
            data,
            "applications",
        )


# ==========================================
# 3. MY APPLICATION DETAILS
# ==========================================

class MyJobApplicationDetailView(
    JobSeekerBaseView
):

    permission_classes = [
        IsJobApplicationOwner,
    ]

    def get(self, request, application_id):

        application = get_object_or_404(
            seeker_applications(
                request.user,
            ).prefetch_related(
                "history",
            ),
            pk=application_id,
        )

        self.check_object_permissions(
            request,
            application,
        )

        return Response({
            "success": True,

            "application": JobApplicationDetailSerializer(
                application,
            ).data,
        })


# ==========================================
# 4. WITHDRAW JOB APPLICATION
# ==========================================

class WithdrawJobApplicationView(
    JobSeekerBaseView
):

    permission_classes = [
        IsJobApplicationOwner,
    ]

    parser_classes = [
        JSONParser,
    ]

    @transaction.atomic
    def patch(self, request, application_id):

        application = lock_my_application(
            request.user,
            application_id,
        )

        self.check_object_permissions(
            request,
            application,
        )

        serializer = ApplicationWithdrawSerializer(
            data=request.data,
        )

        serializer.is_valid(
            raise_exception=True,
        )

        if (
            serializer.validated_data[
                "expected_updated_at"
            ]
            != application.updated_at
        ):

            raise JobConflict()

        previous_status = application.status

        # ----------------------------------
        # ALREADY WITHDRAWN
        # ----------------------------------

        if previous_status == ApplicationStatus.WITHDRAWN:

            return Response({
                "success": True,
                "changed": False,
                "message": (
                    "Application is already withdrawn."
                ),
                "application": JobApplicationSerializer(
                    application,
                ).data,
            })

        # ----------------------------------
        # VALIDATE WITHDRAWAL
        # ----------------------------------

        if not can_withdraw_application(
            previous_status,
        ):

            raise JobConflict(
                "This application cannot be withdrawn "
                "in its current status."
            )

        # ----------------------------------
        # UPDATE APPLICATION
        # ----------------------------------

        application.status = (
            ApplicationStatus.WITHDRAWN
        )

        application.status_updated_at = (
            timezone.now()
        )

        # Revoke future resume access.

        application.resume = None

        application.save(
            update_fields=[
                "status",
                "status_updated_at",
                "resume",
                "updated_at",
            ],
        )

        # ----------------------------------
        # RECORD STATUS HISTORY
        # ----------------------------------

        record_application_history(
            application=application,
            changed_by=request.user,
            previous_status=previous_status,
            new_status=ApplicationStatus.WITHDRAWN,
            note="Application withdrawn by applicant.",
        )

        return Response({
            "success": True,
            "changed": True,
            "message": (
                "Application withdrawn successfully."
            ),
            "application": JobApplicationSerializer(
                application,
            ).data,
        })


# ==========================================
# 5. MY APPLICATION STATISTICS
# ==========================================

class MyJobApplicationStatisticsView(
    JobSeekerBaseView
):

    def get(self, request):

        queryset = seeker_applications(
            request.user,
        )

        statistics = get_application_statistics(
            queryset,
        )

        return Response({
            "success": True,
            "statistics": statistics,
        })


# ==========================================
# 6. EMPLOYER APPLICATION LIST
# ==========================================

class EmployerApplicationsView(
    EmployerJobBaseView
):

    def get(self, request):

        filters = EmployerApplicationFilterSerializer(
            data=request.query_params,
        )

        filters.is_valid(
            raise_exception=True,
        )

        queryset = filter_employer_applications(
            request.user,
            filters.validated_data,
        ).select_related(
            "resume__seeker",
        )

        paginator = JobPagination()

        page = paginator.paginate_queryset(
            queryset,
            request,
            view=self,
        )

        data = EmployerApplicationSerializer(
            page,
            many=True,
            context={
                "request": request,
            },
        ).data

        return paginator.job_response(
            data,
            "applications",
        )


# ==========================================
# 7. EMPLOYER APPLICATION DETAILS
# ==========================================

class EmployerApplicationDetailView(
    EmployerJobBaseView
):

    permission_classes = [
        IsEmployerApplicationOwner,
    ]

    def get(self, request, application_id):

        application = get_object_or_404(
            eligible_employer_applications(
                request.user,
            ).select_related(
                "resume__seeker",
            ).prefetch_related(
                "history",
            ),
            pk=application_id,
        )

        self.check_object_permissions(
            request,
            application,
        )

        return Response({
            "success": True,

            "application": EmployerApplicationDetailSerializer(
                application,
                context={
                    "request": request,
                },
            ).data,
        })


# ==========================================
# 8. EMPLOYER APPLICATION STATUS UPDATE
# ==========================================

class EmployerApplicationStatusView(
    EmployerJobBaseView
):

    permission_classes = [
        IsEmployerApplicationOwner,
    ]

    parser_classes = [
        JSONParser,
    ]

    @transaction.atomic
    def patch(self, request, application_id):

        application = lock_employer_application(
            request.user,
            application_id,
        )

        self.check_object_permissions(
            request,
            application,
        )

        serializer = ApplicationStatusUpdateSerializer(
            data=request.data,
        )

        serializer.is_valid(
            raise_exception=True,
        )

        data = serializer.validated_data

        # ----------------------------------
        # CONCURRENT UPDATE PROTECTION
        # ----------------------------------

        if (
            data["expected_updated_at"]
            != application.updated_at
        ):

            raise JobConflict()

        previous_status = application.status

        next_status = data["status"]

        employer_note = data.get(
            "employer_note",
            "",
        )

        # ----------------------------------
        # NO STATUS CHANGE
        # ----------------------------------

        if next_status == previous_status:

            return Response({
                "success": True,
                "changed": False,
                "message": (
                    "Application status is unchanged."
                ),
                "application": EmployerApplicationSerializer(
                    application,
                    context={
                        "request": request,
                    },
                ).data,
            })

        # ----------------------------------
        # VALIDATE STATUS TRANSITION
        # ----------------------------------

        if not can_employer_change_application_status(
            previous_status,
            next_status,
        ):

            raise ValidationError({
                "status": (
                    f"Cannot change application status "
                    f"from {previous_status} "
                    f"to {next_status}."
                )
            })

        # ----------------------------------
        # REQUIRE REJECTION REASON
        # ----------------------------------

        if (
            next_status == ApplicationStatus.REJECTED
            and not employer_note.strip()
        ):

            raise ValidationError({
                "employer_note": (
                    "A rejection reason is required."
                )
            })

        # ----------------------------------
        # UPDATE APPLICATION
        # ----------------------------------

        application.status = next_status

        application.employer_note = employer_note

        application.status_updated_at = (
            timezone.now()
        )

        update_fields = [
            "status",
            "employer_note",
            "status_updated_at",
            "updated_at",
        ]

        # Revoke resume access after rejection.

        if next_status == ApplicationStatus.REJECTED:

            application.resume = None

            update_fields.append(
                "resume"
            )

        application.save(
            update_fields=update_fields,
        )

        # ----------------------------------
        # RECORD APPLICATION HISTORY
        # ----------------------------------

        record_application_history(
            application=application,
            changed_by=request.user,
            previous_status=previous_status,
            new_status=next_status,
            note=employer_note or (
                "Application status updated."
            ),
        )

        return Response({
            "success": True,
            "changed": True,
            "message": (
                "Application status updated successfully."
            ),
            "application": EmployerApplicationSerializer(
                application,
                context={
                    "request": request,
                },
            ).data,
        })


# ==========================================
# 9. EMPLOYER PRIVATE RESUME DOWNLOAD
# ==========================================

class EmployerApplicationResumeView(
    EmployerJobBaseView
):

    permission_classes = [
        IsEmployerApplicationOwner,
    ]

    @transaction.atomic
    def get(self, request, application_id):

        application = lock_employer_application(
            request.user,
            application_id,
        )

        self.check_object_permissions(
            request,
            application,
        )

        if not getattr(
            settings,
            "JOB_EMPLOYER_RESUME_DOWNLOADS_ENABLED",
            False,
        ):

            return Response(
                {
                    "success": False,
                    "message": (
                        "Employer resume downloads "
                        "are currently unavailable."
                    ),
                },
                status=status.HTTP_503_SERVICE_UNAVAILABLE,
            )

        if not can_employer_access_resume(
            request.user,
            application,
        ):

            raise PermissionDenied(
                "You are not authorized to access this resume."
            )

        return private_resume_response(
            application.resume,
        )


# ==========================================
# 10. EMPLOYER APPLICATION STATISTICS
# ==========================================

class EmployerApplicationStatisticsView(
    EmployerJobBaseView
):

    def get(self, request):

        filters = EmployerApplicationFilterSerializer(
            data=request.query_params,
        )

        filters.is_valid(
            raise_exception=True,
        )

        queryset = filter_employer_applications(
            request.user,
            filters.validated_data,
        )

        statistics = get_application_statistics(
            queryset,
        )

        return Response({
            "success": True,
            "statistics": statistics,
        })