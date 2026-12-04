from django.contrib.auth import get_user_model
from django.db import transaction
from django.db.models import Q, Count
from django.shortcuts import get_object_or_404
from django.utils import timezone

from rest_framework import serializers, status
from rest_framework.exceptions import (
    PermissionDenied,
    ValidationError,
)
from rest_framework.parsers import JSONParser
from rest_framework.response import Response

from .models import Business

from .job_models import (
    JobCategory,
    EmployerProfile,
    JobPosting,
    JobApplication,
    JobSeekerProfile,
    SavedJob,
    JobReport,
)

from .job_constants import (
    JobModerationStatus,
    RecruitmentStatus,
    JobReportStatus,
    JobReportReason,
    JOB_DISTRICTS,
)

from .job_permissions import (
    IsJobAdmin,
    is_job_admin,
    public_jobs,
    public_employers,
)

from .job_serializers import (
    AdminJobCategorySerializer,
    AdminEmployerSerializer,
    AdminJobSerializer,
    JobModerationSerializer,
    AdminJobReportSerializer,
    JobReportResolutionSerializer,
    ExpectedUpdatedAtSerializer,
)

from .job_views import (
    JobBaseView,
    JobPagination,
    EmployerFilterSerializer,
    filter_employers,
)

from .job_employer_views import (
    JobConflict,
    OwnerJobFilterSerializer,
    filter_owner_jobs,
)


User = get_user_model()


# ==========================================
# ADMIN BASE VIEW
# ==========================================

class AdminJobBaseView(JobBaseView):

    permission_classes = [IsJobAdmin]

    parser_classes = [JSONParser]


# ==========================================
# LOCK ADMIN ACCOUNT
# ==========================================

def lock_job_admin(user):

    account = get_object_or_404(
        User.objects.select_for_update(),
        pk=user.pk,
    )

    if not is_job_admin(account):

        raise PermissionDenied(
            "Administrator access is required."
        )

    return account


# ==========================================
# CHECK RECORD VERSION
# ==========================================

def check_admin_record_version(
    instance,
    expected_updated_at,
):

    if instance.updated_at != expected_updated_at:

        raise JobConflict(
            "This record has changed. "
            "Refresh the latest information and try again."
        )


# ==========================================
# ADMIN PAGINATION HELPER
# ==========================================

def admin_paginated_response(
    request,
    view,
    queryset,
    serializer_class,
    key,
):

    paginator = JobPagination()

    page = paginator.paginate_queryset(
        queryset,
        request,
        view=view,
    )

    data = serializer_class(
        page,
        many=True,
        context={"request": request},
    ).data

    return paginator.job_response(
        data,
        key,
    )


# ==========================================
# ADMIN EMPLOYER FILTERS
# ==========================================

class AdminEmployerFilterSerializer(
    EmployerFilterSerializer
):

    business_status = serializers.ChoiceField(
        choices=[
            ("all", "All"),
            ("pending", "Pending"),
            ("approved", "Approved"),
            ("rejected", "Rejected"),
        ],
        required=False,
        default="all",
    )

    is_active = serializers.BooleanField(
        required=False,
    )


# ==========================================
# ADMIN JOB FILTERS
# ==========================================

class AdminJobFilterSerializer(
    OwnerJobFilterSerializer
):

    category = serializers.SlugField(
        max_length=100,
        required=False,
        allow_blank=True,
        default="",
    )

    expired = serializers.BooleanField(
        required=False,
    )


# ==========================================
# ADMIN REPORT FILTERS
# ==========================================

class AdminJobReportFilterSerializer(
    serializers.Serializer
):

    status = serializers.ChoiceField(
        choices=[
            ("all", "All"),
            *JobReportStatus.choices,
        ],
        required=False,
        default="all",
    )

    reason = serializers.ChoiceField(
        choices=[
            ("all", "All"),
            *JobReportReason.choices,
        ],
        required=False,
        default="all",
    )

    job_id = serializers.IntegerField(
        min_value=1,
        max_value=9223372036854775807,
        required=False,
    )

    search = serializers.CharField(
        max_length=100,
        required=False,
        allow_blank=True,
        default="",
    )


# ==========================================
# ADMIN EMPLOYER QUERYSET
# ==========================================

def admin_employers_queryset():

    return EmployerProfile.objects.select_related(
        "business",
        "business__owner",
    )


# ==========================================
# ADMIN JOB QUERYSET
# ==========================================

def admin_jobs_queryset():

    return JobPosting.objects.select_related(
        "employer",
        "employer__business",
        "employer__business__owner",
        "category",
    )


# ==========================================
# ADMIN REPORT QUERYSET
# ==========================================

def admin_reports_queryset():

    return JobReport.objects.select_related(
        "job",
        "job__employer",
        "job__employer__business",
    )


# ==========================================
# LOCK JOB FOR ADMIN MODERATION
# ==========================================

def lock_admin_job(job_id):

    existing = get_object_or_404(
        admin_jobs_queryset(),
        pk=job_id,
    )

    # Match the employer-side locking order:
    # owner -> business -> employer -> job.

    owner = get_object_or_404(
        User.objects.select_for_update(),
        pk=existing.employer.business.owner_id,
    )

    business = get_object_or_404(
        Business.objects.select_for_update(),
        pk=existing.employer.business_id,
        owner_id=owner.pk,
    )

    employer = get_object_or_404(
        EmployerProfile.objects.select_for_update(),
        pk=existing.employer_id,
        business_id=business.pk,
    )

    job = get_object_or_404(
        JobPosting.objects.select_for_update(),
        pk=job_id,
        employer_id=employer.pk,
    )

    category = get_object_or_404(
        JobCategory.objects.select_for_update(),
        pk=job.category_id,
    )

    business.owner = owner
    employer.business = business
    job.employer = employer
    job.category = category

    return job


# ==========================================
# APPROVAL REQUIREMENTS
# ==========================================

def validate_job_approval(job):

    employer = job.employer

    business = employer.business

    owner = business.owner

    if not owner.is_active or owner.role != "business":

        raise ValidationError({
            "employer": (
                "The business owner account is unavailable."
            )
        })

    if business.status != "approved":

        raise ValidationError({
            "employer": (
                "The associated business must be approved."
            )
        })

    if not employer.is_active:

        raise ValidationError({
            "employer": (
                "The employer profile is inactive."
            )
        })

    if not job.category.is_active:

        raise ValidationError({
            "category": (
                "The job category is inactive."
            )
        })

    if job.application_deadline <= timezone.now():

        raise ValidationError({
            "application_deadline": (
                "Expired vacancies cannot be approved."
            )
        })

    if job.recruitment_status == RecruitmentStatus.CLOSED:

        raise ValidationError({
            "recruitment_status": (
                "Closed vacancies cannot be approved."
            )
        })

    # ==========================================
# 1. ADMIN JOB DASHBOARD STATISTICS
# ==========================================

class AdminJobStatisticsView(AdminJobBaseView):

    def get(self, request):

        now = timezone.now()

        jobs = JobPosting.objects.all()

        employers = EmployerProfile.objects.all()

        reports = JobReport.objects.all()

        job_counts = jobs.aggregate(

            total=Count("pk"),

            pending=Count(
                "pk",
                filter=Q(
                    status=JobModerationStatus.PENDING
                ),
            ),

            approved=Count(
                "pk",
                filter=Q(
                    status=JobModerationStatus.APPROVED
                ),
            ),

            rejected=Count(
                "pk",
                filter=Q(
                    status=JobModerationStatus.REJECTED
                ),
            ),

            draft=Count(
                "pk",
                filter=Q(
                    recruitment_status=RecruitmentStatus.DRAFT
                ),
            ),

            open=Count(
                "pk",
                filter=Q(
                    recruitment_status=RecruitmentStatus.OPEN,
                    application_deadline__gt=now,
                ),
            ),

            paused=Count(
                "pk",
                filter=Q(
                    recruitment_status=RecruitmentStatus.PAUSED
                ),
            ),

            closed=Count(
                "pk",
                filter=Q(
                    recruitment_status=RecruitmentStatus.CLOSED
                ),
            ),

            expired=Count(
                "pk",
                filter=Q(
                    application_deadline__lte=now
                ),
            ),

        )

        job_counts["published"] = (
            public_jobs().count()
        )

        employer_counts = employers.aggregate(

            total=Count("pk"),

            active=Count(
                "pk",
                filter=Q(is_active=True),
            ),

            inactive=Count(
                "pk",
                filter=Q(is_active=False),
            ),

            pending_businesses=Count(
                "pk",
                filter=Q(
                    business__status="pending"
                ),
            ),

            approved_businesses=Count(
                "pk",
                filter=Q(
                    business__status="approved"
                ),
            ),

            rejected_businesses=Count(
                "pk",
                filter=Q(
                    business__status="rejected"
                ),
            ),

        )

        employer_counts["public"] = (
            public_employers().count()
        )

        report_counts = reports.aggregate(

            total=Count("pk"),

            pending=Count(
                "pk",
                filter=Q(
                    status=JobReportStatus.PENDING
                ),
            ),

            resolved=Count(
                "pk",
                filter=Q(
                    status=JobReportStatus.RESOLVED
                ),
            ),

            dismissed=Count(
                "pk",
                filter=Q(
                    status=JobReportStatus.DISMISSED
                ),
            ),

        )

        category_counts = JobCategory.objects.aggregate(

            total=Count("pk"),

            active=Count(
                "pk",
                filter=Q(is_active=True),
            ),

            inactive=Count(
                "pk",
                filter=Q(is_active=False),
            ),

        )

        district_counts = {
            value: 0
            for value, label in JOB_DISTRICTS
        }

        district_rows = (
            public_jobs()
            .order_by()
            .values("district")
            .annotate(count=Count("pk"))
        )

        for row in district_rows:

            district_counts[row["district"]] = (
                row["count"]
            )

        return Response({

            "success": True,

            "statistics": {

                "jobs": job_counts,

                "employers": employer_counts,

                "reports": report_counts,

                "categories": category_counts,

                "total_applications": (
                    JobApplication.objects.count()
                ),

                "total_job_seekers": (
                    JobSeekerProfile.objects.count()
                ),

                "total_saved_jobs": (
                    SavedJob.objects.count()
                ),

                "published_jobs_by_district": (
                    district_counts
                ),

            },

        })

    # ==========================================
# 2. ADMIN CATEGORY LIST AND CREATION
# ==========================================

class AdminJobCategoriesView(AdminJobBaseView):

    def get(self, request):

        categories = JobCategory.objects.order_by(
            "sort_order",
            "name",
            "id",
        )

        return Response({

            "success": True,

            "count": categories.count(),

            "categories": AdminJobCategorySerializer(
                categories,
                many=True,
            ).data,

        })


    @transaction.atomic
    def post(self, request):

        lock_job_admin(request.user)

        serializer = AdminJobCategorySerializer(
            data=request.data,
        )

        serializer.is_valid(
            raise_exception=True,
        )

        category = serializer.save()

        return Response(

            {
                "success": True,

                "message": (
                    "Job category created successfully."
                ),

                "category": AdminJobCategorySerializer(
                    category,
                ).data,
            },

            status=status.HTTP_201_CREATED,

        )


# ==========================================
# 3. ADMIN CATEGORY DETAILS AND UPDATE
# ==========================================

class AdminJobCategoryDetailView(AdminJobBaseView):

    def get(self, request, category_id):

        category = get_object_or_404(
            JobCategory,
            pk=category_id,
        )

        return Response({

            "success": True,

            "category": AdminJobCategorySerializer(
                category,
            ).data,

            "total_jobs": category.jobs.count(),

            "published_jobs": public_jobs().filter(
                category=category,
            ).count(),

        })


    @transaction.atomic
    def patch(self, request, category_id):

        lock_job_admin(request.user)

        category = get_object_or_404(
            JobCategory.objects.select_for_update(),
            pk=category_id,
        )

        version = ExpectedUpdatedAtSerializer(
            data=request.data,
        )

        version.is_valid(
            raise_exception=True,
        )

        check_admin_record_version(
            category,
            version.validated_data[
                "expected_updated_at"
            ],
        )

        serializer = AdminJobCategorySerializer(
            category,
            data=request.data,
            partial=True,
        )

        serializer.is_valid(
            raise_exception=True,
        )

        changes = {
            field: value
            for field, value
            in serializer.validated_data.items()
            if getattr(category, field) != value
        }

        if not changes:

            return Response({

                "success": True,

                "changed": False,

                "message": (
                    "No category changes detected."
                ),

                "category": AdminJobCategorySerializer(
                    category,
                ).data,

            })

        for field, value in changes.items():

            setattr(category, field, value)

        category.save(
            update_fields=[
                *changes.keys(),
                "updated_at",
            ],
        )

        return Response({

            "success": True,

            "changed": True,

            "message": (
                "Job category updated successfully."
            ),

            "category": AdminJobCategorySerializer(
                category,
            ).data,

        })

    # ==========================================
# 2. ADMIN CATEGORY LIST AND CREATION
# ==========================================

class AdminJobCategoriesView(AdminJobBaseView):

    def get(self, request):

        categories = JobCategory.objects.order_by(
            "sort_order",
            "name",
            "id",
        )

        return Response({

            "success": True,

            "count": categories.count(),

            "categories": AdminJobCategorySerializer(
                categories,
                many=True,
            ).data,

        })


    @transaction.atomic
    def post(self, request):

        lock_job_admin(request.user)

        serializer = AdminJobCategorySerializer(
            data=request.data,
        )

        serializer.is_valid(
            raise_exception=True,
        )

        category = serializer.save()

        return Response(

            {
                "success": True,

                "message": (
                    "Job category created successfully."
                ),

                "category": AdminJobCategorySerializer(
                    category,
                ).data,
            },

            status=status.HTTP_201_CREATED,

        )


# ==========================================
# 3. ADMIN CATEGORY DETAILS AND UPDATE
# ==========================================

class AdminJobCategoryDetailView(AdminJobBaseView):

    def get(self, request, category_id):

        category = get_object_or_404(
            JobCategory,
            pk=category_id,
        )

        return Response({

            "success": True,

            "category": AdminJobCategorySerializer(
                category,
            ).data,

            "total_jobs": category.jobs.count(),

            "published_jobs": public_jobs().filter(
                category=category,
            ).count(),

        })


    @transaction.atomic
    def patch(self, request, category_id):

        lock_job_admin(request.user)

        category = get_object_or_404(
            JobCategory.objects.select_for_update(),
            pk=category_id,
        )

        version = ExpectedUpdatedAtSerializer(
            data=request.data,
        )

        version.is_valid(
            raise_exception=True,
        )

        check_admin_record_version(
            category,
            version.validated_data[
                "expected_updated_at"
            ],
        )

        serializer = AdminJobCategorySerializer(
            category,
            data=request.data,
            partial=True,
        )

        serializer.is_valid(
            raise_exception=True,
        )

        changes = {
            field: value
            for field, value
            in serializer.validated_data.items()
            if getattr(category, field) != value
        }

        if not changes:

            return Response({

                "success": True,

                "changed": False,

                "message": (
                    "No category changes detected."
                ),

                "category": AdminJobCategorySerializer(
                    category,
                ).data,

            })

        for field, value in changes.items():

            setattr(category, field, value)

        category.save(
            update_fields=[
                *changes.keys(),
                "updated_at",
            ],
        )

        return Response({

            "success": True,

            "changed": True,

            "message": (
                "Job category updated successfully."
            ),

            "category": AdminJobCategorySerializer(
                category,
            ).data,

        })

    # ==========================================
# 4. ADMIN EMPLOYER LIST
# ==========================================

class AdminEmployersView(AdminJobBaseView):

    def get(self, request):

        filters = AdminEmployerFilterSerializer(
            data=request.query_params,
        )

        filters.is_valid(
            raise_exception=True,
        )

        data = filters.validated_data

        queryset = filter_employers(
            admin_employers_queryset(),
            data,
        )

        business_status = data.get(
            "business_status",
            "all",
        )

        if business_status != "all":

            queryset = queryset.filter(
                business__status=business_status,
            )

        if "is_active" in data:

            queryset = queryset.filter(
                is_active=data["is_active"],
            )

        return admin_paginated_response(
            request,
            self,
            queryset,
            AdminEmployerSerializer,
            "employers",
        )


# ==========================================
# 5. ADMIN EMPLOYER DETAILS
# ==========================================

class AdminEmployerDetailView(AdminJobBaseView):

    def get(self, request, employer_id):

        employer = get_object_or_404(
            admin_employers_queryset(),
            pk=employer_id,
        )

        jobs = JobPosting.objects.filter(
            employer=employer,
        )

        counts = jobs.aggregate(

            total=Count("pk"),

            pending=Count(
                "pk",
                filter=Q(
                    status=JobModerationStatus.PENDING
                ),
            ),

            approved=Count(
                "pk",
                filter=Q(
                    status=JobModerationStatus.APPROVED
                ),
            ),

            rejected=Count(
                "pk",
                filter=Q(
                    status=JobModerationStatus.REJECTED
                ),
            ),

        )

        counts["published"] = (
            public_jobs()
            .filter(employer=employer)
            .count()
        )

        counts["applications"] = (
            JobApplication.objects.filter(
                job__employer=employer,
            ).count()
        )

        counts["reports"] = (
            JobReport.objects.filter(
                job__employer=employer,
            ).count()
        )

        return Response({

            "success": True,

            "employer": AdminEmployerSerializer(
                employer,
            ).data,

            "owner_active": (
                employer.business.owner.is_active
            ),

            "statistics": counts,

        })

    # ==========================================
# 6. ADMIN JOB LISTINGS
# ==========================================

class AdminJobsView(AdminJobBaseView):

    def get(self, request):

        filters = AdminJobFilterSerializer(
            data=request.query_params,
        )

        filters.is_valid(
            raise_exception=True,
        )

        data = filters.validated_data

        queryset = filter_owner_jobs(
            admin_jobs_queryset(),
            data,
        )

        category = data.get(
            "category",
            "",
        )

        if category and category != "all":

            queryset = queryset.filter(
                category__slug=category,
            )

        if "expired" in data:

            if data["expired"]:

                queryset = queryset.filter(
                    application_deadline__lte=timezone.now(),
                )

            else:

                queryset = queryset.filter(
                    application_deadline__gt=timezone.now(),
                )

        return admin_paginated_response(
            request,
            self,
            queryset,
            AdminJobSerializer,
            "jobs",
        )


# ==========================================
# 7. ADMIN JOB DETAILS
# ==========================================

class AdminJobDetailView(AdminJobBaseView):

    def get(self, request, job_id):

        job = get_object_or_404(
            admin_jobs_queryset(),
            pk=job_id,
        )

        application_count = (
            JobApplication.objects.filter(
                job=job,
            ).count()
        )

        saved_count = SavedJob.objects.filter(
            job=job,
        ).count()

        reports = JobReport.objects.filter(
            job=job,
        )

        return Response({

            "success": True,

            "job": AdminJobSerializer(
                job,
            ).data,

            "is_published": public_jobs().filter(
                pk=job.pk,
            ).exists(),

            "owner_active": (
                job.employer.business.owner.is_active
            ),

            "statistics": {

                "applications": application_count,

                "saved": saved_count,

                "total_reports": reports.count(),

                "pending_reports": reports.filter(
                    status=JobReportStatus.PENDING,
                ).count(),

            },

        })

    # ==========================================
# 8. ADMIN JOB MODERATION
# ==========================================

class AdminJobModerationView(AdminJobBaseView):

    @transaction.atomic
    def patch(self, request, job_id):

        administrator = lock_job_admin(
            request.user,
        )

        serializer = JobModerationSerializer(
            data=request.data,
        )

        serializer.is_valid(
            raise_exception=True,
        )

        data = serializer.validated_data

        job = lock_admin_job(job_id)

        check_admin_record_version(
            job,
            data["expected_updated_at"],
        )

        next_status = data["status"]

        moderation_note = data.get(
            "moderation_note",
            "",
        )

        # ----------------------------------
        # VALIDATE APPROVAL REQUIREMENTS
        # ----------------------------------

        if next_status == JobModerationStatus.APPROVED:

            validate_job_approval(job)

            if not moderation_note.strip():

                raise ValidationError({
                    "moderation_note": (
                        "Record the result of the "
                        "manual safety and listing review."
                    )
                })

        # ----------------------------------
        # NO CHANGE
        # ----------------------------------

        if (
            job.status == next_status
            and job.moderation_note == moderation_note
        ):

            return Response({

                "success": True,

                "changed": False,

                "message": (
                    "Moderation status is unchanged."
                ),

                "is_published": public_jobs().filter(
                    pk=job.pk,
                ).exists(),

                "job": AdminJobSerializer(
                    job,
                ).data,

            })

        # ----------------------------------
        # UPDATE MODERATION STATUS
        # ----------------------------------

        job.status = next_status

        job.moderation_note = moderation_note

        job.moderated_by = administrator

        job.moderated_at = timezone.now()

        job.save(
            update_fields=[
                "status",
                "moderation_note",
                "moderated_by",
                "moderated_at",
                "updated_at",
            ],
        )

        # ----------------------------------
        # CHECK PUBLICATION STATUS
        # ----------------------------------

        is_published = public_jobs().filter(
            pk=job.pk,
        ).exists()

        messages = {

            JobModerationStatus.APPROVED: (
                "Job approved successfully."
            ),

            JobModerationStatus.REJECTED: (
                "Job rejected and hidden from public listings."
            ),

            JobModerationStatus.PENDING: (
                "Job returned to pending review."
            ),

        }

        return Response({

            "success": True,

            "changed": True,

            "message": messages[next_status],

            "is_published": is_published,

            "job": AdminJobSerializer(
                job,
            ).data,

        })

    # ==========================================
# 9. ADMIN JOB REPORT LIST
# ==========================================

class AdminJobReportsView(AdminJobBaseView):

    def get(self, request):

        filters = AdminJobReportFilterSerializer(
            data=request.query_params,
        )

        filters.is_valid(
            raise_exception=True,
        )

        data = filters.validated_data

        queryset = admin_reports_queryset()

        report_status = data.get(
            "status",
            "all",
        )

        reason = data.get(
            "reason",
            "all",
        )

        job_id = data.get("job_id")

        search = data.get(
            "search",
            "",
        ).strip()

        if report_status != "all":

            queryset = queryset.filter(
                status=report_status,
            )

        if reason != "all":

            queryset = queryset.filter(
                reason=reason,
            )

        if job_id:

            queryset = queryset.filter(
                job_id=job_id,
            )

        if search:

            queryset = queryset.filter(
                Q(job__title__icontains=search)
                |
                Q(description__icontains=search)
                |
                Q(
                    job__employer__business__business_name__icontains=search
                )
            )

        queryset = queryset.order_by(
            "-created_at",
            "-id",
        )

        return admin_paginated_response(
            request,
            self,
            queryset,
            AdminJobReportSerializer,
            "reports",
        )


# ==========================================
# 10. ADMIN JOB REPORT DETAILS
# ==========================================

class AdminJobReportDetailView(AdminJobBaseView):

    def get(self, request, report_id):

        report = get_object_or_404(
            admin_reports_queryset(),
            pk=report_id,
        )

        job = report.job

        related_reports = JobReport.objects.filter(
            job=job,
        )

        return Response({

            "success": True,

            "report": AdminJobReportSerializer(
                report,
            ).data,

            "job": AdminJobSerializer(
                job,
            ).data,

            "is_published": public_jobs().filter(
                pk=job.pk,
            ).exists(),

            "statistics": {

                "total_reports": (
                    related_reports.count()
                ),

                "pending_reports": (
                    related_reports.filter(
                        status=JobReportStatus.PENDING,
                    ).count()
                ),

            },

        })


# ==========================================
# 11. ADMIN REPORT RESOLUTION
# ==========================================

class AdminJobReportResolutionView(AdminJobBaseView):

    @transaction.atomic
    def patch(self, request, report_id):

        administrator = lock_job_admin(
            request.user,
        )

        serializer = JobReportResolutionSerializer(
            data=request.data,
        )

        serializer.is_valid(
            raise_exception=True,
        )

        data = serializer.validated_data

        report = get_object_or_404(
            JobReport.objects.select_for_update(),
            pk=report_id,
        )

        check_admin_record_version(
            report,
            data["expected_updated_at"],
        )

        next_status = data["status"]

        admin_note = data["admin_note"]

        # ----------------------------------
        # ALREADY REVIEWED
        # ----------------------------------

        if report.status != JobReportStatus.PENDING:

            if (
                report.status == next_status
                and report.admin_note == admin_note
            ):

                return Response({

                    "success": True,

                    "changed": False,

                    "message": (
                        "This report is already reviewed."
                    ),

                    "report": AdminJobReportSerializer(
                        report,
                    ).data,

                })

            raise JobConflict(
                "This report has already been reviewed."
            )

        # ----------------------------------
        # SAVE REVIEW RESULT
        # ----------------------------------

        report.status = next_status

        report.admin_note = admin_note

        report.reviewed_by = administrator

        report.reviewed_at = timezone.now()

        report.save(
            update_fields=[
                "status",
                "admin_note",
                "reviewed_by",
                "reviewed_at",
                "updated_at",
            ],
        )

        messages = {

            JobReportStatus.RESOLVED: (
                "Job report resolved successfully."
            ),

            JobReportStatus.DISMISSED: (
                "Job report dismissed successfully."
            ),

        }

        return Response({

            "success": True,

            "changed": True,

            "message": messages[next_status],

            "report": AdminJobReportSerializer(
                report,
            ).data,

        })