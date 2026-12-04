from django.db import transaction
from django.db.models import Q, Count

from rest_framework import serializers, status
from rest_framework.exceptions import NotFound
from rest_framework.parsers import JSONParser
from rest_framework.response import Response
from rest_framework.throttling import UserRateThrottle

from .job_models import (
    JobPosting,
    JobApplication,
    SavedJob,
    JobReport,
)

from .job_constants import (
    JOB_DISTRICTS,
    JobReportStatus,
)

from .job_permissions import (
    public_jobs,
    seeker_saved_jobs,
    seeker_job_reports,
)

from .job_serializers import (
    SavedJobSerializer,
    SavedJobCreateSerializer,
    JobReportSerializer,
    JobReportCreateSerializer,
)

from .job_views import JobPagination

from .job_seeker_views import (
    JobSeekerBaseView,
    lock_job_seeker_account,
)

from .job_employer_views import JobConflict


# ==========================================
# CONFIGURATION
# ==========================================

JOB_MAX_SAVED_RECORDS = 500


# ==========================================
# SAVED JOB THROTTLE
# ==========================================

class SavedJobThrottle(UserRateThrottle):

    scope = "saved_job_action"

    rate = "60/hour"


# ==========================================
# REPORT SUBMISSION THROTTLE
# ==========================================

class JobReportThrottle(UserRateThrottle):

    scope = "job_report_submit"

    rate = "5/hour"


# ==========================================
# SAVED JOB FILTERS
# ==========================================

class SavedJobFilterSerializer(serializers.Serializer):

    district = serializers.ChoiceField(
        choices=[
            ("all", "All districts"),
            *JOB_DISTRICTS,
        ],
        required=False,
        default="all",
    )

    category = serializers.SlugField(
        max_length=100,
        required=False,
        allow_blank=True,
        default="",
    )

    search = serializers.CharField(
        max_length=100,
        required=False,
        allow_blank=True,
        default="",
    )

    sort = serializers.ChoiceField(
        choices=[
            ("newest", "Recently saved"),
            ("oldest", "Oldest saved"),
            ("title_asc", "Title: A to Z"),
            ("title_desc", "Title: Z to A"),
            ("deadline", "Application deadline"),
        ],
        required=False,
        default="newest",
    )


# ==========================================
# FILTER SAVED JOBS
# ==========================================

def filter_saved_jobs(queryset, filters):

    district = filters.get(
        "district",
        "all",
    )

    category = filters.get(
        "category",
        "",
    )

    search = filters.get(
        "search",
        "",
    ).strip()

    if district != "all":

        queryset = queryset.filter(
            job__district=district,
        )

    if category and category != "all":

        queryset = queryset.filter(
            job__category__slug=category,
        )

    if search:

        queryset = queryset.filter(
            Q(job__title__icontains=search)
            |
            Q(job__skills__icontains=search)
            |
            Q(job__town__icontains=search)
            |
            Q(
                job__employer__business__business_name__icontains=search
            )
        )

    sort = filters.get(
        "sort",
        "newest",
    )

    ordering = {
        "newest": ["-created_at", "-id"],
        "oldest": ["created_at", "id"],
        "title_asc": ["job__title", "id"],
        "title_desc": ["-job__title", "-id"],
        "deadline": ["job__application_deadline", "id"],
    }

    return queryset.order_by(
        *ordering[sort]
    )


# ==========================================
# REPORT FILTERS
# ==========================================

class MyJobReportFilterSerializer(
    serializers.Serializer
):

    status = serializers.ChoiceField(
        choices=[
            ("all", "All reports"),
            *JobReportStatus.choices,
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
# FILTER CUSTOMER REPORTS
# ==========================================

def filter_my_job_reports(queryset, filters):

    report_status = filters.get(
        "status",
        "all",
    )

    search = filters.get(
        "search",
        "",
    ).strip()

    if report_status != "all":

        queryset = queryset.filter(
            status=report_status,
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

    return queryset.order_by(
        "-created_at",
        "-id",
    )


# ==========================================
# LOCK JOB RECORD
# ==========================================

def lock_engagement_job(job_id):

    job = JobPosting.objects.select_for_update().filter(
        pk=job_id,
    ).first()

    if job is None:

        raise NotFound(
            "This vacancy is unavailable."
        )

    return job


# ==========================================
# PUBLIC JOB AVAILABILITY
# ==========================================

def is_public_job(job):

    return public_jobs().filter(
        pk=job.pk,
    ).exists()


# ==========================================
# REPORT ACCESS VALIDATION
# ==========================================

def can_report_job(user, job):

    if is_public_job(job):

        return True

    # Applicants may report a previously
    # applied vacancy even after it closes.

    return JobApplication.objects.filter(
        applicant=user,
        job=job,
    ).exists()

# ==========================================
# 1. SAVED JOB LIST AND CREATION
# ==========================================

class SavedJobsView(JobSeekerBaseView):

    parser_classes = [
        JSONParser,
    ]

    def get_throttles(self):

        throttles = super().get_throttles()

        if self.request.method == "POST":

            throttles.append(
                SavedJobThrottle()
            )

        return throttles


    # --------------------------------------
    # LIST SAVED JOBS
    # --------------------------------------

    def get(self, request):

        filters = SavedJobFilterSerializer(
            data=request.query_params,
        )

        filters.is_valid(
            raise_exception=True,
        )

        queryset = filter_saved_jobs(
            seeker_saved_jobs(request.user),
            filters.validated_data,
        )

        paginator = JobPagination()

        page = paginator.paginate_queryset(
            queryset,
            request,
            view=self,
        )

        data = SavedJobSerializer(
            page,
            many=True,
        ).data

        return paginator.job_response(
            data,
            "saved_jobs",
        )


    # --------------------------------------
    # SAVE A JOB
    # --------------------------------------

    @transaction.atomic
    def post(self, request):

        serializer = SavedJobCreateSerializer(
            data=request.data,
        )

        serializer.is_valid(
            raise_exception=True,
        )

        job = lock_engagement_job(
            serializer.validated_data["job_id"],
        )

        account = lock_job_seeker_account(
            request.user,
        )

        if not is_public_job(job):

            raise NotFound(
                "This vacancy is unavailable."
            )

        existing = SavedJob.objects.filter(
            user=account,
            job=job,
        ).first()

        # Saving the same job again is safe.

        if existing:

            return Response({
                "success": True,

                "created": False,

                "message": (
                    "This job is already saved."
                ),

                "saved_job": SavedJobSerializer(
                    existing,
                ).data,
            })

        total_saved = SavedJob.objects.filter(
            user=account,
        ).count()

        if total_saved >= JOB_MAX_SAVED_RECORDS:

            raise JobConflict(
                "Saved job limit reached. "
                "Remove old saved jobs before adding more."
            )

        saved_job = SavedJob.objects.create(
            user=account,
            job=job,
        )

        return Response(
            {
                "success": True,

                "created": True,

                "message": (
                    "Job saved successfully."
                ),

                "saved_job": SavedJobSerializer(
                    saved_job,
                ).data,
            },

            status=status.HTTP_201_CREATED,
        )


# ==========================================
# 2. SAVED JOB IDS
# ==========================================

class SavedJobIdsView(JobSeekerBaseView):

    def get(self, request):

        job_ids = list(
            seeker_saved_jobs(
                request.user,
            )
            .order_by("job_id")
            .values_list(
                "job_id",
                flat=True,
            )
        )

        all_saved_ids = set(
            SavedJob.objects.filter(
                user=request.user,
            ).values_list(
                "job_id",
                flat=True,
            )
        )

        unavailable_job_ids = sorted(
            all_saved_ids - set(job_ids)
        )

        return Response({

            "success": True,

            "count": len(job_ids),

            "job_ids": job_ids,

            "unavailable_job_ids": (
                unavailable_job_ids
            ),

        })


# ==========================================
# 3. SAVED JOB STATISTICS
# ==========================================

class SavedJobStatisticsView(JobSeekerBaseView):

    def get(self, request):

        records = SavedJob.objects.filter(
            user=request.user,
        ).order_by()

        counts = records.aggregate(

            total=Count("pk"),

            available=Count(
                "pk",
                filter=Q(
                    job__in=public_jobs(),
                ),
            ),

        )

        total = counts["total"]

        available = counts["available"]

        return Response({
            "success": True,

            "statistics": {

                "total": total,

                "available": available,

                "unavailable": (
                    total - available
                ),

                "maximum_allowed": (
                    JOB_MAX_SAVED_RECORDS
                ),

            },
        })


# ==========================================
# 4. REMOVE SAVED JOB
# ==========================================

class SavedJobDetailView(JobSeekerBaseView):

    def get_throttles(self):

        throttles = super().get_throttles()

        if self.request.method == "DELETE":

            throttles.append(
                SavedJobThrottle()
            )

        return throttles


    @transaction.atomic
    def delete(self, request, job_id):

        account = lock_job_seeker_account(
            request.user,
        )

        deleted_count, details = (
            SavedJob.objects.filter(
                user=account,
                job_id=job_id,
            ).delete()
        )

        return Response({

            "success": True,

            "removed": deleted_count > 0,

            "message": (

                "Saved job removed successfully."

                if deleted_count

                else "This job is not saved."

            ),

        })

        # ==========================================
# 5. SUBMIT JOB REPORT
# ==========================================

class CreateJobReportView(JobSeekerBaseView):

    parser_classes = [
        JSONParser,
    ]

    def get_throttles(self):

        return [
            *super().get_throttles(),
            JobReportThrottle(),
        ]


    @transaction.atomic
    def post(self, request):

        serializer = JobReportCreateSerializer(
            data=request.data,
        )

        serializer.is_valid(
            raise_exception=True,
        )

        data = serializer.validated_data

        # ----------------------------------
        # LOCK VACANCY
        # ----------------------------------

        job = lock_engagement_job(
            data["job_id"],
        )

        # ----------------------------------
        # LOCK CUSTOMER ACCOUNT
        # ----------------------------------

        account = lock_job_seeker_account(
            request.user,
        )

        # ----------------------------------
        # VERIFY REPORT ACCESS
        # ----------------------------------

        if not can_report_job(
            account,
            job,
        ):

            raise NotFound(
                "This vacancy is unavailable."
            )

        # ----------------------------------
        # PREVENT DUPLICATE REPORTS
        # ----------------------------------

        existing = JobReport.objects.filter(
            job=job,
            reporter=account,
        ).first()

        if existing:

            return Response(

                {
                    "success": False,

                    "message": (
                        "You have already reported "
                        "this vacancy."
                    ),

                    "report_id": existing.pk,
                },

                status=status.HTTP_409_CONFLICT,

            )

        # ----------------------------------
        # CREATE REPORT
        # ----------------------------------

        report = JobReport.objects.create(

            job=job,

            reporter=account,

            reason=data["reason"],

            description=data.get(
                "description",
                "",
            ),

            status=JobReportStatus.PENDING,

        )

        return Response(

            {
                "success": True,

                "message": (
                    "Report submitted successfully. "
                    "It will be available for administrator review."
                ),

                "report": JobReportSerializer(
                    report,
                ).data,
            },

            status=status.HTTP_201_CREATED,

        )


# ==========================================
# 6. CUSTOMER REPORT HISTORY
# ==========================================

class MyJobReportsView(JobSeekerBaseView):

    def get(self, request):

        filters = MyJobReportFilterSerializer(
            data=request.query_params,
        )

        filters.is_valid(
            raise_exception=True,
        )

        queryset = filter_my_job_reports(

            seeker_job_reports(
                request.user,
            ),

            filters.validated_data,

        )

        paginator = JobPagination()

        page = paginator.paginate_queryset(
            queryset,
            request,
            view=self,
        )

        data = JobReportSerializer(
            page,
            many=True,
        ).data

        return paginator.job_response(
            data,
            "reports",
        )


# ==========================================
# 7. CUSTOMER REPORT DETAILS
# ==========================================

class MyJobReportDetailView(JobSeekerBaseView):

    def get(self, request, report_id):

        report = seeker_job_reports(
            request.user,
        ).filter(
            pk=report_id,
        ).first()

        if report is None:

            raise NotFound(
                "Report not found."
            )

        return Response({

            "success": True,

            "report": JobReportSerializer(
                report,
            ).data,

        })