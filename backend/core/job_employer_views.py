from django.contrib.auth import get_user_model
from django.db import transaction
from django.shortcuts import get_object_or_404

from rest_framework import status
from rest_framework.exceptions import PermissionDenied
from rest_framework.response import Response

from .models import Business

from .job_models import EmployerProfile

from .job_permissions import (
    IsJobEmployer,
    IsEmployerProfileOwner,
    is_job_employer,
    owned_employers,
)

from .job_serializers import (
    OwnerEmployerSerializer,
    EmployerProfileWriteSerializer,
)

from .job_views import (
    JobBaseView,
    JobPagination,
    EmployerFilterSerializer,
    filter_employers,
)


User = get_user_model()


# ==========================================
# EMPLOYER API BASE VIEW
# ==========================================

class EmployerJobBaseView(JobBaseView):

    permission_classes = [
        IsJobEmployer,
    ]


# ==========================================
# TRANSACTION-SAFE OWNER VALIDATION
# ==========================================

def lock_employer_account(user):

    account = get_object_or_404(
        User.objects.select_for_update(),
        pk=user.pk,
    )

    if not is_job_employer(account):

        raise PermissionDenied(
            "An active business owner account is required."
        )

    return account


# ==========================================
# LOCK OWNER BUSINESS
# ==========================================

def lock_employer_business(user, business_id):

    return get_object_or_404(
        Business.objects.select_for_update(),
        pk=business_id,
        owner_id=user.pk,
    )


# ==========================================
# LOCK EMPLOYER PROFILE
# ==========================================

def lock_owned_employer(user, employer_id):

    account = lock_employer_account(user)

    existing = get_object_or_404(
        owned_employers(account),
        pk=employer_id,
    )

    business = lock_employer_business(
        account,
        existing.business_id,
    )

    employer = get_object_or_404(
        EmployerProfile.objects.select_for_update(),
        pk=employer_id,
        business_id=business.pk,
    )

    employer.business = business

    return employer


# ==========================================
# RESET BUSINESS APPROVAL
# ==========================================

def require_business_review(business):

    business.status = "pending"

    business.review_note = ""

    business.save(
        update_fields=[
            "status",
            "review_note",
            "updated_at",
        ]
    )


# ==========================================
# 1. OWNER'S REGISTERED BUSINESSES
# ==========================================

class OwnerEmployerBusinessesView(
    EmployerJobBaseView
):

    def get(self, request):

        businesses = (
            Business.objects
            .filter(owner=request.user)
            .select_related("employer_profile")
            .order_by("-created_at", "-id")
        )

        records = []

        for business in businesses:

            employer = getattr(
                business,
                "employer_profile",
                None,
            )

            records.append({
                "id": business.id,

                "business_name": business.business_name,

                "category": business.category,

                "district": business.district,

                "town": business.town,

                "status": business.status,

                "employer_id": (
                    employer.id
                    if employer
                    else None
                ),

                "has_employer_profile": (
                    employer is not None
                ),

                "employer_active": (
                    employer.is_active
                    if employer
                    else False
                ),
            })

        return Response({
            "success": True,
            "count": len(records),
            "businesses": records,
        })


# ==========================================
# 2. OWNER EMPLOYER PROFILE LIST
# ==========================================

class OwnerEmployersView(
    EmployerJobBaseView
):

    def get(self, request):

        filters = EmployerFilterSerializer(
            data=request.query_params,
        )

        filters.is_valid(
            raise_exception=True,
        )

        queryset = filter_employers(
            owned_employers(request.user),
            filters.validated_data,
        )

        paginator = JobPagination()

        page = paginator.paginate_queryset(
            queryset,
            request,
            view=self,
        )

        data = OwnerEmployerSerializer(
            page,
            many=True,
        ).data

        return paginator.job_response(
            data,
            "employers",
        )


# ==========================================
# 3. CREATE EMPLOYER PROFILE
# ==========================================

class CreateEmployerProfileView(
    EmployerJobBaseView
):

    @transaction.atomic
    def post(self, request, business_id):

        account = lock_employer_account(
            request.user,
        )

        business = lock_employer_business(
            account,
            business_id,
        )

        existing = EmployerProfile.objects.filter(
            business=business,
        ).first()

        if existing:

            return Response(
                {
                    "success": False,

                    "message": (
                        "An employer profile already exists "
                        "for this business."
                    ),

                    "employer_id": existing.id,
                },

                status=status.HTTP_409_CONFLICT,
            )

        serializer = EmployerProfileWriteSerializer(
            data=request.data,
        )

        serializer.is_valid(
            raise_exception=True,
        )

        employer = serializer.save(
            business=business,
        )

        require_business_review(
            business,
        )

        employer.business = business

        return Response(
            {
                "success": True,

                "message": (
                    "Employer profile created successfully. "
                    "Business approval is required."
                ),

                "employer": OwnerEmployerSerializer(
                    employer,
                ).data,
            },

            status=status.HTTP_201_CREATED,
        )


# ==========================================
# 4. OWNER EMPLOYER PROFILE DETAILS
# ==========================================

class OwnerEmployerDetailView(
    EmployerJobBaseView
):

    permission_classes = [
        IsEmployerProfileOwner,
    ]

    def get(self, request, employer_id):

        employer = get_object_or_404(
            owned_employers(request.user),
            pk=employer_id,
        )

        self.check_object_permissions(
            request,
            employer,
        )

        return Response({
            "success": True,

            "employer": OwnerEmployerSerializer(
                employer,
            ).data,
        })


    @transaction.atomic
    def patch(self, request, employer_id):

        employer = lock_owned_employer(
            request.user,
            employer_id,
        )

        self.check_object_permissions(
            request,
            employer,
        )

        serializer = EmployerProfileWriteSerializer(
            employer,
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

            if getattr(employer, field) != value
        }

        if not changes:

            return Response({
                "success": True,

                "changed": False,

                "message": (
                    "No profile changes detected."
                ),

                "employer": OwnerEmployerSerializer(
                    employer,
                ).data,
            })

        for field, value in changes.items():

            setattr(
                employer,
                field,
                value,
            )

        employer.save(
            update_fields=[
                *changes.keys(),
                "updated_at",
            ]
        )

        # Deactivation alone does not require
        # another business approval.

        needs_review = not (
            set(changes) == {"is_active"}
            and changes["is_active"] is False
        )

        if needs_review:

            require_business_review(
                employer.business,
            )

        return Response({
            "success": True,

            "changed": True,

            "message": (
                "Employer profile updated. "
                "Business review is required."
                if needs_review
                else "Employer profile deactivated."
            ),

            "employer": OwnerEmployerSerializer(
                employer,
            ).data,
        })
    # ==========================================
# STEP 23.8 — JOB POSTING MANAGEMENT
# ==========================================

from django.db.models import Q, Count
from django.utils import timezone

from rest_framework import serializers
from rest_framework.exceptions import (
    APIException,
    ValidationError,
)

from .job_models import (
    JobCategory,
    JobPosting,
    JobApplication,
)

from .job_constants import (
    JOB_DISTRICTS,
    EmploymentType,
    JobModerationStatus,
    RecruitmentStatus,
)

from .job_permissions import (
    owned_jobs,
    public_jobs,
    IsJobPostingOwner,
)

from .job_serializers import (
    OwnerJobSerializer,
    JobPostingWriteSerializer,
    ExpectedUpdatedAtSerializer,
)


# ==========================================
# CONCURRENT UPDATE CONFLICT
# ==========================================

class JobConflict(APIException):

    status_code = 409

    default_detail = (
        "This record has changed. "
        "Refresh the latest information and try again."
    )

    default_code = "job_conflict"


def check_job_version(job, request):

    serializer = ExpectedUpdatedAtSerializer(
        data=request.data,
    )

    serializer.is_valid(
        raise_exception=True,
    )

    expected = serializer.validated_data[
        "expected_updated_at"
    ]

    if expected != job.updated_at:

        raise JobConflict()


# ==========================================
# EMPLOYER ID VALIDATION
# ==========================================

class EmployerIdSerializer(
    serializers.Serializer
):

    employer_id = serializers.IntegerField(
        min_value=1,
        max_value=9223372036854775807,
    )


# ==========================================
# OWNER JOB WRITE SERIALIZER
# ==========================================

class OwnerJobWriteSerializer(
    JobPostingWriteSerializer
):

    class Meta(JobPostingWriteSerializer.Meta):

        fields = [
            field
            for field
            in JobPostingWriteSerializer.Meta.fields
            if field != "recruitment_status"
        ]

    def validate(self, attrs):

        if "recruitment_status" in self.initial_data:

            raise ValidationError({
                "recruitment_status": (
                    "Use the recruitment status endpoint "
                    "to change recruitment status."
                )
            })

        if (
            self.instance is not None
            and "employer_id" in self.initial_data
        ):

            raise ValidationError({
                "employer_id": (
                    "An existing job cannot be moved "
                    "to another employer."
                )
            })

        return super().validate(attrs)


# ==========================================
# OWNER JOB FILTERS
# ==========================================

class OwnerJobFilterSerializer(
    serializers.Serializer
):

    employer_id = serializers.IntegerField(
        required=False,
        min_value=1,
        max_value=9223372036854775807,
    )

    status = serializers.ChoiceField(
        choices=[
            ("all", "All"),
            *JobModerationStatus.choices,
        ],
        required=False,
        default="all",
    )

    recruitment_status = serializers.ChoiceField(
        choices=[
            ("all", "All"),
            *RecruitmentStatus.choices,
        ],
        required=False,
        default="all",
    )

    employment_type = serializers.ChoiceField(
        choices=[
            ("all", "All"),
            *EmploymentType.choices,
        ],
        required=False,
        default="all",
    )

    district = serializers.ChoiceField(
        choices=[
            ("all", "All"),
            *JOB_DISTRICTS,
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


def filter_owner_jobs(queryset, filters):

    employer_id = filters.get(
        "employer_id"
    )

    if employer_id:

        queryset = queryset.filter(
            employer_id=employer_id,
        )

    for field in [
        "status",
        "recruitment_status",
        "employment_type",
        "district",
    ]:

        value = filters.get(
            field,
            "all",
        )

        if value != "all":

            queryset = queryset.filter(
                **{field: value}
            )

    search = filters.get(
        "search",
        "",
    ).strip()

    if search:

        queryset = queryset.filter(
            Q(title__icontains=search)
            |
            Q(description__icontains=search)
            |
            Q(skills__icontains=search)
            |
            Q(town__icontains=search)
            |
            Q(category__name__icontains=search)
        )

    return queryset.order_by(
        "-created_at",
        "-id",
    )


# ==========================================
# TRANSACTION-SAFE JOB OWNERSHIP
# ==========================================

def lock_owned_job(user, job_id):

    account = lock_employer_account(
        user,
    )

    existing = get_object_or_404(
        owned_jobs(account),
        pk=job_id,
    )

    employer = lock_owned_employer(
        account,
        existing.employer_id,
    )

    job = get_object_or_404(
        JobPosting.objects.select_for_update(),
        pk=job_id,
        employer_id=employer.id,
    )

    job.employer = employer

    return job


def lock_active_job_category(category_id):

    category = get_object_or_404(
        JobCategory.objects.select_for_update(),
        pk=category_id,
    )

    if not category.is_active:

        raise ValidationError({
            "category": (
                "Select an active job category."
            )
        })

    return category


# ==========================================
# RECRUITMENT STATUS VALIDATION
# ==========================================

class RecruitmentStatusUpdateSerializer(
    serializers.Serializer
):

    recruitment_status = serializers.ChoiceField(
        choices=RecruitmentStatus.choices,
    )

    expected_updated_at = serializers.DateTimeField()


RECRUITMENT_TRANSITIONS = {

    RecruitmentStatus.DRAFT: {
        RecruitmentStatus.OPEN,
        RecruitmentStatus.CLOSED,
    },

    RecruitmentStatus.OPEN: {
        RecruitmentStatus.PAUSED,
        RecruitmentStatus.CLOSED,
    },

    RecruitmentStatus.PAUSED: {
        RecruitmentStatus.OPEN,
        RecruitmentStatus.CLOSED,
    },

    RecruitmentStatus.CLOSED: set(),

}

# ==========================================
# 5. OWNER JOB LIST AND CREATION
# ==========================================

class OwnerJobsView(
    EmployerJobBaseView
):

    def get(self, request):

        filters = OwnerJobFilterSerializer(
            data=request.query_params,
        )

        filters.is_valid(
            raise_exception=True,
        )

        queryset = filter_owner_jobs(
            owned_jobs(request.user),
            filters.validated_data,
        )

        paginator = JobPagination()

        page = paginator.paginate_queryset(
            queryset,
            request,
            view=self,
        )

        data = OwnerJobSerializer(
            page,
            many=True,
        ).data

        return paginator.job_response(
            data,
            "jobs",
        )


    @transaction.atomic
    def post(self, request):

        employer_data = EmployerIdSerializer(
            data=request.data,
        )

        employer_data.is_valid(
            raise_exception=True,
        )

        employer = lock_owned_employer(
            request.user,
            employer_data.validated_data[
                "employer_id"
            ],
        )

        serializer = OwnerJobWriteSerializer(
            data=request.data,
        )

        serializer.is_valid(
            raise_exception=True,
        )

        category = lock_active_job_category(
            serializer.validated_data[
                "category"
            ].id,
        )

        job = serializer.save(
            employer=employer,
            category=category,

            status=JobModerationStatus.PENDING,

            recruitment_status=(
                RecruitmentStatus.DRAFT
            ),

            moderation_note="",
        )

        return Response(
            {
                "success": True,

                "message": (
                    "Job draft created successfully."
                ),

                "job": OwnerJobSerializer(
                    job,
                ).data,
            },

            status=status.HTTP_201_CREATED,
        )


# ==========================================
# 6. OWNER JOB DETAILS
# ==========================================

class OwnerJobDetailView(
    EmployerJobBaseView
):

    permission_classes = [
        IsJobPostingOwner,
    ]

    def get(self, request, job_id):

        job = get_object_or_404(
            owned_jobs(request.user),
            pk=job_id,
        )

        self.check_object_permissions(
            request,
            job,
        )

        return Response({
            "success": True,

            "job": OwnerJobSerializer(
                job,
            ).data,
        })


    # ======================================
    # UPDATE JOB
    # ======================================

    @transaction.atomic
    def patch(self, request, job_id):

        job = lock_owned_job(
            request.user,
            job_id,
        )

        self.check_object_permissions(
            request,
            job,
        )

        check_job_version(
            job,
            request,
        )

        if (
            job.recruitment_status
            == RecruitmentStatus.CLOSED
        ):

            raise JobConflict(
                "Closed jobs cannot be edited. "
                "Create a new vacancy instead."
            )

        serializer = OwnerJobWriteSerializer(
            job,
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

            if getattr(job, field) != value

        }

        if not changes:

            return Response({
                "success": True,

                "changed": False,

                "message": (
                    "No job changes detected."
                ),

                "job": OwnerJobSerializer(
                    job,
                ).data,
            })

        if "category" in changes:

            changes["category"] = (
                lock_active_job_category(
                    changes["category"].id,
                )
            )

        for field, value in changes.items():

            setattr(
                job,
                field,
                value,
            )

        # Meaningful changes require fresh moderation.

        job.status = (
            JobModerationStatus.PENDING
        )

        job.moderation_note = ""

        job.moderated_by = None

        job.moderated_at = None

        job.save(
            update_fields=[
                *changes.keys(),
                "status",
                "moderation_note",
                "moderated_by",
                "moderated_at",
                "updated_at",
            ]
        )

        return Response({
            "success": True,

            "changed": True,

            "message": (
                "Job updated successfully. "
                "Administrator review is required."
            ),

            "job": OwnerJobSerializer(
                job,
            ).data,
        })


    # ======================================
    # DELETE UNUSED JOB DRAFT
    # ======================================

    @transaction.atomic
    def delete(self, request, job_id):

        job = lock_owned_job(
            request.user,
            job_id,
        )

        self.check_object_permissions(
            request,
            job,
        )

        check_job_version(
            job,
            request,
        )

        if (
            job.recruitment_status
            != RecruitmentStatus.DRAFT
        ):

            raise JobConflict(
                "Only unused draft jobs can be deleted. "
                "Close existing recruitment instead."
            )

        if JobApplication.objects.filter(
            job=job,
        ).exists():

            raise JobConflict(
                "This job has application records "
                "and cannot be deleted."
            )

        job.delete()

        return Response({
            "success": True,

            "message": (
                "Job draft deleted successfully."
            ),
        })

    # ==========================================
# 7. RECRUITMENT STATUS MANAGEMENT
# ==========================================

class OwnerJobRecruitmentView(
    EmployerJobBaseView
):

    permission_classes = [
        IsJobPostingOwner,
    ]

    @transaction.atomic
    def patch(self, request, job_id):

        job = lock_owned_job(
            request.user,
            job_id,
        )

        self.check_object_permissions(
            request,
            job,
        )

        serializer = (
            RecruitmentStatusUpdateSerializer(
                data=request.data,
            )
        )

        serializer.is_valid(
            raise_exception=True,
        )

        data = serializer.validated_data

        if (
            data["expected_updated_at"]
            != job.updated_at
        ):

            raise JobConflict()

        next_status = data[
            "recruitment_status"
        ]

        current_status = (
            job.recruitment_status
        )

        if next_status == current_status:

            return Response({
                "success": True,

                "changed": False,

                "message": (
                    "Recruitment status is unchanged."
                ),

                "job": OwnerJobSerializer(
                    job,
                ).data,
            })

        allowed = RECRUITMENT_TRANSITIONS.get(
            current_status,
            set(),
        )

        if next_status not in allowed:

            raise ValidationError({
                "recruitment_status": (
                    f"Cannot change recruitment from "
                    f"{current_status} to {next_status}."
                )
            })

        if next_status == RecruitmentStatus.OPEN:

            if (
                job.application_deadline
                <= timezone.now()
            ):

                raise ValidationError({
                    "application_deadline": (
                        "Extend the application deadline "
                        "before opening recruitment."
                    )
                })

            if not job.employer.is_active:

                raise ValidationError({
                    "employer": (
                        "Activate your employer profile first."
                    )
                })

            lock_active_job_category(
                job.category_id,
            )

            if (
                job.status
                == JobModerationStatus.REJECTED
            ):

                raise ValidationError({
                    "status": (
                        "Correct the rejected job details "
                        "before opening recruitment."
                    )
                })

        job.recruitment_status = next_status

        job.save(
            update_fields=[
                "recruitment_status",
                "updated_at",
            ]
        )

        is_published = public_jobs().filter(
            pk=job.pk,
        ).exists()

        messages = {

            RecruitmentStatus.OPEN: (
                "Recruitment opened successfully."
                if is_published
                else (
                    "Recruitment marked open. "
                    "Publication requirements are still pending."
                )
            ),

            RecruitmentStatus.PAUSED: (
                "Recruitment paused successfully."
            ),

            RecruitmentStatus.CLOSED: (
                "Recruitment closed successfully."
            ),

        }

        return Response({
            "success": True,

            "changed": True,

            "is_published": is_published,

            "message": messages.get(
                next_status,
                "Recruitment status updated.",
            ),

            "job": OwnerJobSerializer(
                job,
            ).data,
        })


# ==========================================
# STATISTICS FILTER
# ==========================================

class OwnerJobStatisticsFilterSerializer(
    serializers.Serializer
):

    employer_id = serializers.IntegerField(
        required=False,
        min_value=1,
        max_value=9223372036854775807,
    )


# ==========================================
# 8. OWNER JOB STATISTICS
# ==========================================

class OwnerJobStatisticsView(
    EmployerJobBaseView
):

    def get(self, request):

        filters = (
            OwnerJobStatisticsFilterSerializer(
                data=request.query_params,
            )
        )

        filters.is_valid(
            raise_exception=True,
        )

        queryset = owned_jobs(
            request.user,
        )

        employer_id = (
            filters.validated_data.get(
                "employer_id"
            )
        )

        if employer_id:

            employer = get_object_or_404(
                owned_employers(request.user),
                pk=employer_id,
            )

            queryset = queryset.filter(
                employer=employer,
            )

        now = timezone.now()

        statistics = queryset.aggregate(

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
                    application_deadline__lte=now,
                ),
            ),

        )

        statistics["published"] = (
            public_jobs()
            .filter(
                pk__in=queryset.order_by().values("pk"),
            )
            .count()
        )

        return Response({
            "success": True,

            "statistics": statistics,
        })