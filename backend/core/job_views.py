from django.db.models import Q
from django.shortcuts import get_object_or_404

from rest_framework import serializers
from rest_framework.permissions import AllowAny
from rest_framework.pagination import PageNumberPagination
from rest_framework.response import Response
from rest_framework.views import APIView

from .job_models import JobCategory

from .job_constants import (
    JOB_DISTRICTS,
    JOB_DEFAULT_PAGE_SIZE,
    JOB_MAX_PAGE_SIZE,
)

from .job_permissions import (
    public_employers,
    public_jobs,
)

from .job_serializers import (
    JobCategorySerializer,
    PublicEmployerSerializer,
)


# ==========================================
# SHARED JOB API BASE VIEW
# ==========================================

class JobBaseView(APIView):

    def finalize_response(
        self,
        request,
        response,
        *args,
        **kwargs,
    ):
        response = super().finalize_response(
            request,
            response,
            *args,
            **kwargs,
        )

        response["Cache-Control"] = (
            "private, no-store, max-age=0"
        )

        return response


# ==========================================
# PUBLIC API BASE VIEW
# ==========================================

class PublicJobBaseView(JobBaseView):

    permission_classes = [AllowAny]

    authentication_classes = []


# ==========================================
# JOB API PAGINATION
# ==========================================

class JobPagination(PageNumberPagination):

    page_size = JOB_DEFAULT_PAGE_SIZE

    page_size_query_param = "page_size"

    max_page_size = JOB_MAX_PAGE_SIZE

    def job_response(self, data, key):

        return Response({
            "success": True,
            "count": self.page.paginator.count,
            "next": self.get_next_link(),
            "previous": self.get_previous_link(),
            key: data,
        })


# ==========================================
# EMPLOYER FILTER VALIDATION
# ==========================================

class EmployerFilterSerializer(
    serializers.Serializer
):

    district = serializers.ChoiceField(
        choices=[
            ("all", "All districts"),
            *JOB_DISTRICTS,
        ],
        required=False,
        default="all",
    )

    search = serializers.CharField(
        required=False,
        allow_blank=True,
        max_length=100,
        default="",
    )

    town = serializers.CharField(
        required=False,
        allow_blank=True,
        max_length=100,
        default="",
    )


def filter_employers(queryset, filters):

    district = filters.get("district", "all")

    search = filters.get("search", "").strip()

    town = filters.get("town", "").strip()

    if district != "all":

        queryset = queryset.filter(
            business__district=district,
        )

    if town:

        queryset = queryset.filter(
            business__town__icontains=town,
        )

    if search:

        queryset = queryset.filter(
            Q(
                business__business_name__icontains=search
            )
            |
            Q(industry__icontains=search)
            |
            Q(company_overview__icontains=search)
        )

    return queryset.order_by(
        "-created_at",
        "-id",
    )


# ==========================================
# 1. PUBLIC JOB CATEGORIES
# ==========================================

class PublicJobCategoriesView(
    PublicJobBaseView
):

    def get(self, request):

        categories = JobCategory.objects.filter(
            is_active=True,
        ).order_by(
            "sort_order",
            "name",
        )

        data = JobCategorySerializer(
            categories,
            many=True,
        ).data

        return Response({
            "success": True,
            "count": len(data),
            "categories": data,
        })


# ==========================================
# 2. PUBLIC EMPLOYER DIRECTORY
# ==========================================

class PublicEmployersView(
    PublicJobBaseView
):

    def get(self, request):

        filters = EmployerFilterSerializer(
            data=request.query_params,
        )

        filters.is_valid(
            raise_exception=True,
        )

        queryset = filter_employers(
            public_employers(),
            filters.validated_data,
        )

        paginator = JobPagination()

        page = paginator.paginate_queryset(
            queryset,
            request,
            view=self,
        )

        data = PublicEmployerSerializer(
            page,
            many=True,
        ).data

        return paginator.job_response(
            data,
            "employers",
        )


# ==========================================
# 3. PUBLIC EMPLOYER DETAILS
# ==========================================

class PublicEmployerDetailView(
    PublicJobBaseView
):

    def get(self, request, employer_id):

        employer = get_object_or_404(
            public_employers(),
            pk=employer_id,
        )

        jobs_count = public_jobs().filter(
            employer=employer,
        ).count()

        return Response({
            "success": True,

            "employer": PublicEmployerSerializer(
                employer,
            ).data,

            "open_job_count": jobs_count,
        })

    # ==========================================
# STEP 23.9 — PUBLIC JOB SEARCH
# ==========================================

from datetime import timedelta
from decimal import Decimal

from django.db.models import (
    F,
    Count,
    Case,
    When,
    Value,
    IntegerField,
)

from django.utils import timezone

from .job_constants import (
    EmploymentType,
    WorkMode,
    JobQualification,
    ExperienceLevel,
    SalaryPeriod,
)

from .job_serializers import (
    PublicJobSerializer,
)


# ==========================================
# PUBLIC JOB SORT OPTIONS
# ==========================================

PUBLIC_JOB_SORT_OPTIONS = [

    ("newest", "Newest first"),

    ("oldest", "Oldest first"),

    ("salary_low", "Salary: Low to high"),

    ("salary_high", "Salary: High to low"),

    ("deadline", "Application deadline"),

    ("title_asc", "Title: A to Z"),

    ("title_desc", "Title: Z to A"),

]


# ==========================================
# PUBLIC JOB FILTER SERIALIZER
# ==========================================

class PublicJobFilterSerializer(
    serializers.Serializer
):

    search = serializers.CharField(
        required=False,
        allow_blank=True,
        max_length=150,
        default="",
    )

    district = serializers.ChoiceField(
        choices=[
            ("all", "All districts"),
            *JOB_DISTRICTS,
        ],
        required=False,
        default="all",
    )

    town = serializers.CharField(
        max_length=100,
        required=False,
        allow_blank=True,
        default="",
    )

    category = serializers.SlugField(
        max_length=100,
        required=False,
        allow_blank=True,
        default="",
    )

    employment_type = serializers.ChoiceField(
        choices=[
            ("all", "All employment types"),
            *EmploymentType.choices,
        ],
        required=False,
        default="all",
    )

    work_mode = serializers.ChoiceField(
        choices=[
            ("all", "All work modes"),
            *WorkMode.choices,
        ],
        required=False,
        default="all",
    )

    qualification = serializers.ChoiceField(
        choices=[
            ("all", "All qualifications"),
            *JobQualification.choices,
        ],
        required=False,
        default="all",
    )

    experience_level = serializers.ChoiceField(
        choices=[
            ("all", "All experience levels"),
            *ExperienceLevel.choices,
        ],
        required=False,
        default="all",
    )

    min_salary = serializers.DecimalField(
        max_digits=12,
        decimal_places=2,
        min_value=Decimal("0"),
        required=False,
    )

    max_salary = serializers.DecimalField(
        max_digits=12,
        decimal_places=2,
        min_value=Decimal("0"),
        required=False,
    )

    salary_period = serializers.ChoiceField(
        choices=[
            ("all", "All salary periods"),
            *SalaryPeriod.choices,
        ],
        required=False,
        default="all",
    )

    posted_within = serializers.IntegerField(
        required=False,
        min_value=1,
        max_value=90,
    )

    sort = serializers.ChoiceField(
        choices=PUBLIC_JOB_SORT_OPTIONS,
        required=False,
        default="newest",
    )

    def validate(self, attrs):

        minimum = attrs.get(
            "min_salary"
        )

        maximum = attrs.get(
            "max_salary"
        )

        if (
            minimum is not None
            and maximum is not None
            and minimum > maximum
        ):

            raise serializers.ValidationError({
                "max_salary": (
                    "Maximum salary cannot be "
                    "below minimum salary."
                )
            })

        salary_comparison = (
            minimum is not None
            or maximum is not None
            or attrs["sort"] in {
                "salary_low",
                "salary_high",
            }
        )

        if (
            salary_comparison
            and attrs["salary_period"] == "all"
        ):

            attrs["salary_period"] = (
                SalaryPeriod.MONTHLY
            )

        return attrs


# ==========================================
# APPLY PUBLIC JOB FILTERS
# ==========================================

def filter_public_jobs(queryset, filters):

    search = filters.get(
        "search",
        "",
    ).strip()

    town = filters.get(
        "town",
        "",
    ).strip()

    category = filters.get(
        "category",
        "",
    )

    # --------------------------------------
    # SEARCH
    # --------------------------------------

    if search:

        queryset = queryset.filter(

            Q(title__icontains=search)

            |

            Q(description__icontains=search)

            |

            Q(requirements__icontains=search)

            |

            Q(skills__icontains=search)

            |

            Q(category__name__icontains=search)

            |

            Q(
                employer__business__business_name__icontains=search
            )

            |

            Q(town__icontains=search)

        )

    # --------------------------------------
    # LOCATION
    # --------------------------------------

    if town:

        queryset = queryset.filter(
            town__icontains=town,
        )

    # --------------------------------------
    # JOB CATEGORY
    # --------------------------------------

    if category and category != "all":

        queryset = queryset.filter(
            category__slug=category,
        )

    # --------------------------------------
    # CHOICE FILTERS
    # --------------------------------------

    for field in [

        "district",

        "employment_type",

        "work_mode",

        "qualification",

        "experience_level",

        "salary_period",

    ]:

        value = filters.get(
            field,
            "all",
        )

        if value != "all":

            queryset = queryset.filter(
                **{field: value}
            )

    # --------------------------------------
    # SALARY RANGE OVERLAP
    # --------------------------------------

    minimum = filters.get(
        "min_salary",
    )

    maximum = filters.get(
        "max_salary",
    )

    if minimum is not None:

        queryset = queryset.filter(
            salary_max__gte=minimum,
        )

    if maximum is not None:

        queryset = queryset.filter(
            salary_min__lte=maximum,
        )

    # --------------------------------------
    # POSTING DATE
    # --------------------------------------

    posted_within = filters.get(
        "posted_within",
    )

    if posted_within:

        cutoff = timezone.now() - timedelta(
            days=posted_within,
        )

        queryset = queryset.filter(
            created_at__gte=cutoff,
        )

    # --------------------------------------
    # SORTING
    # --------------------------------------

    sort = filters.get(
        "sort",
        "newest",
    )

    if sort == "oldest":

        return queryset.order_by(
            "created_at",
            "id",
        )

    if sort == "salary_low":

        return queryset.order_by(
            F("salary_min").asc(
                nulls_last=True,
            ),
            "-created_at",
            "-id",
        )

    if sort == "salary_high":

        return queryset.order_by(
            F("salary_max").desc(
                nulls_last=True,
            ),
            "-created_at",
            "-id",
        )

    if sort == "deadline":

        return queryset.order_by(
            "application_deadline",
            "-id",
        )

    if sort == "title_asc":

        return queryset.order_by(
            "title",
            "id",
        )

    if sort == "title_desc":

        return queryset.order_by(
            "-title",
            "-id",
        )

    return queryset.order_by(
        "-created_at",
        "-id",
    )

# ==========================================
# 4. PUBLIC JOB LISTINGS
# ==========================================

class PublicJobsView(
    PublicJobBaseView
):

    def get(self, request):

        serializer = PublicJobFilterSerializer(
            data=request.query_params,
        )

        serializer.is_valid(
            raise_exception=True,
        )

        queryset = filter_public_jobs(
            public_jobs(),
            serializer.validated_data,
        )

        paginator = JobPagination()

        page = paginator.paginate_queryset(
            queryset,
            request,
            view=self,
        )

        data = PublicJobSerializer(
            page,
            many=True,
        ).data

        return paginator.job_response(
            data,
            "jobs",
        )


# ==========================================
# 5. PUBLIC JOB DETAILS
# ==========================================

class PublicJobDetailView(
    PublicJobBaseView
):

    def get(self, request, job_id):

        job = get_object_or_404(
            public_jobs(),
            pk=job_id,
        )

        related_jobs = (

            public_jobs()

            .exclude(
                pk=job.pk,
            )

            .filter(

                Q(
                    category_id=job.category_id
                )

                |

                Q(
                    district=job.district
                )

            )

            .annotate(

                relevance=Case(

                    When(
                        category_id=job.category_id,
                        district=job.district,
                        then=Value(0),
                    ),

                    When(
                        category_id=job.category_id,
                        then=Value(1),
                    ),

                    default=Value(2),

                    output_field=IntegerField(),

                )

            )

            .order_by(
                "relevance",
                "-created_at",
                "-id",
            )[:6]

        )

        return Response({

            "success": True,

            "job": PublicJobSerializer(
                job,
            ).data,

            "employer": PublicEmployerSerializer(
                job.employer,
            ).data,

            "related_jobs": PublicJobSerializer(
                related_jobs,
                many=True,
            ).data,

        })


# ==========================================
# 6. EMPLOYER-SPECIFIC JOB LISTINGS
# ==========================================

class PublicEmployerJobsView(
    PublicJobBaseView
):

    def get(self, request, employer_id):

        employer = get_object_or_404(
            public_employers(),
            pk=employer_id,
        )

        serializer = PublicJobFilterSerializer(
            data=request.query_params,
        )

        serializer.is_valid(
            raise_exception=True,
        )

        queryset = public_jobs().filter(
            employer_id=employer.pk,
        )

        queryset = filter_public_jobs(
            queryset,
            serializer.validated_data,
        )

        paginator = JobPagination()

        page = paginator.paginate_queryset(
            queryset,
            request,
            view=self,
        )

        data = PublicJobSerializer(
            page,
            many=True,
        ).data

        response = paginator.job_response(
            data,
            "jobs",
        )

        response.data["employer"] = (
            PublicEmployerSerializer(
                employer,
            ).data
        )

        return response

        # ==========================================
# 7. PUBLIC JOB STATISTICS
# ==========================================

class PublicJobStatisticsView(
    PublicJobBaseView
):

    def get(self, request):

        jobs = public_jobs().order_by()

        employers = public_employers().order_by()

        categories = JobCategory.objects.filter(
            is_active=True,
        )

        # ----------------------------------
        # DISTRICT-WISE JOB COUNTS
        # ----------------------------------

        district_rows = (

            jobs

            .values(
                "district",
            )

            .annotate(
                count=Count("pk"),
            )

        )

        districts = {
            value: 0
            for value, label in JOB_DISTRICTS
        }

        for row in district_rows:

            districts[row["district"]] = (
                row["count"]
            )

        # ----------------------------------
        # EMPLOYMENT TYPE COUNTS
        # ----------------------------------

        employment_rows = (

            jobs

            .values(
                "employment_type",
            )

            .annotate(
                count=Count("pk"),
            )

        )

        employment_types = {
            value: 0
            for value, label
            in EmploymentType.choices
        }

        for row in employment_rows:

            employment_types[
                row["employment_type"]
            ] = row["count"]

        # ----------------------------------
        # WORK MODE COUNTS
        # ----------------------------------

        work_mode_rows = (

            jobs

            .values(
                "work_mode",
            )

            .annotate(
                count=Count("pk"),
            )

        )

        work_modes = {
            value: 0
            for value, label
            in WorkMode.choices
        }

        for row in work_mode_rows:

            work_modes[
                row["work_mode"]
            ] = row["count"]

        # ----------------------------------
        # CATEGORY-WISE JOB COUNTS
        # ----------------------------------

        category_rows = (

            jobs

            .values(
                "category_id",
            )

            .annotate(
                count=Count("pk"),
            )

        )

        category_counts = {

            row["category_id"]: row["count"]

            for row in category_rows

        }

        category_statistics = []

        for category in categories.order_by(
            "sort_order",
            "name",
        ):

            category_statistics.append({

                "id": category.id,

                "name": category.name,

                "slug": category.slug,

                "icon": category.icon,

                "count": category_counts.get(
                    category.id,
                    0,
                ),

            })

        # ----------------------------------
        # FINAL STATISTICS
        # ----------------------------------

        now = timezone.now()

        return Response({

            "success": True,

            "statistics": {

                "total_jobs": sum(
                    districts.values()
                ),

                "total_employers": (
                    employers.count()
                ),

                "hiring_employers": (

                    jobs

                    .values("employer_id")

                    .distinct()

                    .count()

                ),

                "total_categories": len(
                    category_statistics
                ),

                "recent_jobs": jobs.filter(
                    created_at__gte=(
                        now - timedelta(days=7)
                    ),
                ).count(),

                "districts": districts,

                "employment_types": (
                    employment_types
                ),

                "work_modes": work_modes,

                "categories": (
                    category_statistics
                ),

            },

        })