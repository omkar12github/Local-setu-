from django.conf import settings
from django.utils import timezone

from rest_framework import serializers

from .job_models import (
    JobCategory,
    EmployerProfile,
    JobPosting,
    JobSeekerProfile,
    JobSeekerResume,
    JobApplication,
    JobApplicationHistory,
    SavedJob,
    JobReport,
)

from .job_constants import (
    JobModerationStatus,
    RecruitmentStatus,
    ApplicationStatus,
    JobReportReason,
    JobReportStatus,
    JOB_APPLICATION_MESSAGE_MAX_LENGTH,
    JOB_MODERATION_NOTE_MAX_LENGTH,
    JOB_REPORT_DESCRIPTION_MAX_LENGTH,
    JOB_MAX_RESUME_SIZE,
    JOB_DEFAULT_MINIMUM_AGE,
)

from .job_permissions import (
    has_verified_job_eligibility,
    can_employer_access_resume,
)

from .job_utils import (
    validate_platform_text,
    validate_required_text,
    validate_salary_range,
)


# ==========================================
# 1. PUBLIC JOB CATEGORY
# ==========================================

class JobCategorySerializer(serializers.ModelSerializer):

    class Meta:
        model = JobCategory

        fields = [
            "id",
            "name",
            "slug",
            "icon",
            "description",
            "sort_order",
            "is_active",
        ]

        read_only_fields = fields


# ==========================================
# 2. ADMIN JOB CATEGORY
# ==========================================

class AdminJobCategorySerializer(serializers.ModelSerializer):

    class Meta:
        model = JobCategory

        fields = [
            "id",
            "name",
            "slug",
            "icon",
            "description",
            "sort_order",
            "is_active",
            "created_at",
            "updated_at",
        ]

        read_only_fields = [
            "id",
            "created_at",
            "updated_at",
        ]

    def validate_name(self, value):
        return validate_required_text(value)

    def validate_slug(self, value):

        if self.instance and value != self.instance.slug:

            raise serializers.ValidationError(
                "An existing category slug cannot be changed."
            )

        return value


# ==========================================
# 3. PUBLIC EMPLOYER PROFILE
# ==========================================

class PublicEmployerSerializer(serializers.ModelSerializer):

    business_id = serializers.IntegerField(
        read_only=True,
    )

    business_name = serializers.CharField(
        source="business.business_name",
        read_only=True,
    )

    business_category = serializers.CharField(
        source="business.category",
        read_only=True,
    )

    district = serializers.CharField(
        source="business.district",
        read_only=True,
    )

    town = serializers.CharField(
        source="business.town",
        read_only=True,
    )

    class Meta:
        model = EmployerProfile

        fields = [
            "id",
            "business_id",
            "business_name",
            "business_category",
            "district",
            "town",
            "company_overview",
            "industry",
            "company_size",
            "established_year",
        ]

        read_only_fields = fields


# ==========================================
# 4. OWNER EMPLOYER PROFILE
# ==========================================

class OwnerEmployerSerializer(PublicEmployerSerializer):

    business_status = serializers.CharField(
        source="business.status",
        read_only=True,
    )

    business_review_note = serializers.CharField(
        source="business.review_note",
        read_only=True,
    )

    class Meta(PublicEmployerSerializer.Meta):

        fields = PublicEmployerSerializer.Meta.fields + [
            "business_status",
            "business_review_note",
            "is_active",
            "created_at",
            "updated_at",
        ]

        read_only_fields = fields


# ==========================================
# 5. EMPLOYER PROFILE CREATE / UPDATE
# ==========================================

class EmployerProfileWriteSerializer(
    serializers.ModelSerializer
):

    class Meta:
        model = EmployerProfile

        fields = [
            "company_overview",
            "industry",
            "company_size",
            "established_year",
            "is_active",
        ]

    def validate_established_year(self, value):

        if value is not None:

            if value > timezone.localdate().year:

                raise serializers.ValidationError(
                    "Established year cannot be in the future."
                )

        return value

    def validate_company_overview(self, value):
        return validate_platform_text(value)

    def validate_industry(self, value):
        return validate_platform_text(value)

    def validate_company_size(self, value):
        return validate_platform_text(value)


# ==========================================
# 6. PUBLIC JOB POSTING
# ==========================================

class PublicJobSerializer(serializers.ModelSerializer):

    employer_id = serializers.IntegerField(
        read_only=True,
    )

    employer_name = serializers.CharField(
        source="employer.business.business_name",
        read_only=True,
    )

    business_id = serializers.IntegerField(
        source="employer.business_id",
        read_only=True,
    )

    category = JobCategorySerializer(
        read_only=True,
    )

    employment_type_label = serializers.CharField(
        source="get_employment_type_display",
        read_only=True,
    )

    work_mode_label = serializers.CharField(
        source="get_work_mode_display",
        read_only=True,
    )

    qualification_label = serializers.CharField(
        source="get_qualification_display",
        read_only=True,
    )

    experience_label = serializers.CharField(
        source="get_experience_level_display",
        read_only=True,
    )

    salary_period_label = serializers.CharField(
        source="get_salary_period_display",
        read_only=True,
    )

    class Meta:
        model = JobPosting

        fields = [
            "id",
            "employer_id",
            "employer_name",
            "business_id",
            "category",
            "title",
            "description",
            "responsibilities",
            "requirements",
            "skills",
            "employment_type",
            "employment_type_label",
            "work_mode",
            "work_mode_label",
            "qualification",
            "qualification_label",
            "experience_level",
            "experience_label",
            "district",
            "town",
            "work_location",
            "salary_min",
            "salary_max",
            "salary_period",
            "salary_period_label",
            "vacancies",
            "minimum_age",
            "benefits",
            "application_deadline",
            "resume_required",
            "created_at",
            "updated_at",
        ]

        read_only_fields = fields


# ==========================================
# 7. EMPLOYER JOB POSTING
# ==========================================

class OwnerJobSerializer(PublicJobSerializer):

    status_label = serializers.CharField(
        source="get_status_display",
        read_only=True,
    )

    recruitment_status_label = serializers.CharField(
        source="get_recruitment_status_display",
        read_only=True,
    )

    is_expired = serializers.BooleanField(
        read_only=True,
    )

    class Meta(PublicJobSerializer.Meta):

        fields = PublicJobSerializer.Meta.fields + [
            "status",
            "status_label",
            "moderation_note",
            "moderated_at",
            "recruitment_status",
            "recruitment_status_label",
            "is_expired",
        ]

        read_only_fields = fields


# ==========================================
# 8. JOB CREATE / UPDATE
# ==========================================

class JobPostingWriteSerializer(serializers.ModelSerializer):

    category = serializers.PrimaryKeyRelatedField(
        queryset=JobCategory.objects.filter(
            is_active=True,
        ),
    )

    class Meta:
        model = JobPosting

        fields = [
            "category",
            "title",
            "description",
            "responsibilities",
            "requirements",
            "skills",
            "employment_type",
            "work_mode",
            "qualification",
            "experience_level",
            "district",
            "town",
            "work_location",
            "salary_min",
            "salary_max",
            "salary_period",
            "vacancies",
            "minimum_age",
            "benefits",
            "application_deadline",
            "resume_required",
            "recruitment_status",
        ]

    def validate_title(self, value):
        return validate_required_text(value)

    def validate_description(self, value):
        return validate_required_text(value)

    def validate_town(self, value):
        return validate_required_text(value)

    def validate_responsibilities(self, value):
        return validate_platform_text(value)

    def validate_requirements(self, value):
        return validate_platform_text(value)

    def validate_skills(self, value):
        return validate_platform_text(value)

    def validate_benefits(self, value):
        return validate_platform_text(value)

    def validate_work_location(self, value):
        return validate_platform_text(value)

    def validate_minimum_age(self, value):

        if value < JOB_DEFAULT_MINIMUM_AGE:

            raise serializers.ValidationError(
                "This platform requires adult employment eligibility."
            )

        return value

    def validate(self, attrs):

        def current_value(field, default=None):

            if field in attrs:
                return attrs[field]

            if self.instance is not None:
                return getattr(
                    self.instance,
                    field,
                    default,
                )

            return default

        # Validate salary range.

        validate_salary_range(
            current_value("salary_min"),
            current_value("salary_max"),
        )

        # Validate recruitment deadline.

        deadline = current_value(
            "application_deadline",
        )

        recruitment_status = current_value(
            "recruitment_status",
            RecruitmentStatus.DRAFT,
        )

        if (
            deadline
            and deadline <= timezone.now()
            and (
                self.instance is None
                or recruitment_status == RecruitmentStatus.OPEN
                or "application_deadline" in attrs
            )
        ):

            raise serializers.ValidationError({
                "application_deadline": (
                    "An open or newly created job must "
                    "have a future application deadline."
                )
            })

        return attrs


# ==========================================
# 9. JOB SEEKER PROFILE
# ==========================================

class JobSeekerProfileSerializer(serializers.ModelSerializer):

    eligibility_verified = serializers.SerializerMethodField()

    qualification_label = serializers.CharField(
        source="get_qualification_display",
        read_only=True,
    )

    class Meta:
        model = JobSeekerProfile

        fields = [
            "id",
            "headline",
            "qualification",
            "qualification_label",
            "specialization",
            "experience_months",
            "skills",
            "career_summary",
            "preferred_district",
            "preferred_employment_type",
            "preferred_work_mode",
            "eligibility_verified",
            "is_active",
            "created_at",
            "updated_at",
        ]

        read_only_fields = fields

    def get_eligibility_verified(self, obj):

        return has_verified_job_eligibility(
            obj.user,
        )


# ==========================================
# 10. JOB SEEKER PROFILE UPDATE
# ==========================================

class JobSeekerProfileWriteSerializer(
    serializers.ModelSerializer
):

    class Meta:
        model = JobSeekerProfile

        fields = [
            "headline",
            "qualification",
            "specialization",
            "experience_months",
            "skills",
            "career_summary",
            "preferred_district",
            "preferred_employment_type",
            "preferred_work_mode",
            "is_active",
        ]

    def validate_headline(self, value):
        return validate_platform_text(value)

    def validate_specialization(self, value):
        return validate_platform_text(value)

    def validate_skills(self, value):
        return validate_platform_text(value)

    def validate_career_summary(self, value):
        return validate_platform_text(value)


# ==========================================
# 11. PRIVATE RESUME METADATA
# ==========================================

class JobSeekerResumeSerializer(serializers.ModelSerializer):

    class Meta:
        model = JobSeekerResume

        fields = [
            "id",
            "original_filename",
            "file_size",
            "is_current",
            "created_at",
            "updated_at",
        ]

        read_only_fields = fields


# ==========================================
# 12. RESUME UPLOAD VALIDATION
# ==========================================

class JobResumeUploadSerializer(serializers.Serializer):

    file = serializers.FileField(
        write_only=True,
        allow_empty_file=False,
    )

    def validate_file(self, value):

        if value.size > JOB_MAX_RESUME_SIZE:

            raise serializers.ValidationError(
                "Resume file size cannot exceed 5 MiB."
            )

        if not value.name.lower().endswith(".pdf"):

            raise serializers.ValidationError(
                "Only PDF resumes are accepted."
            )

        return value


# ==========================================
# 13. APPLICATION SUBMISSION
# ==========================================

class JobApplicationCreateSerializer(serializers.Serializer):

    job_id = serializers.IntegerField(
        min_value=1,
        max_value=9223372036854775807,
    )

    resume_id = serializers.IntegerField(
        min_value=1,
        max_value=9223372036854775807,
        required=False,
        allow_null=True,
        default=None,
    )

    share_resume = serializers.BooleanField(
        required=False,
        default=False,
    )

    cover_letter = serializers.CharField(
        max_length=JOB_APPLICATION_MESSAGE_MAX_LENGTH,
        required=False,
        allow_blank=True,
        default="",
    )

    def validate_cover_letter(self, value):
        return validate_platform_text(value)

    def validate(self, attrs):

        resume_id = attrs.get("resume_id")

        share_resume = attrs.get(
            "share_resume",
            False,
        )

        if resume_id and not share_resume:

            raise serializers.ValidationError({
                "share_resume": (
                    "You must explicitly agree to share "
                    "the selected resume with this employer."
                )
            })

        if share_resume and not resume_id:

            raise serializers.ValidationError({
                "resume_id": (
                    "Select a resume before allowing sharing."
                )
            })

        return attrs


# ==========================================
# 14. APPLICATION HISTORY
# ==========================================

class JobApplicationHistorySerializer(
    serializers.ModelSerializer
):

    previous_status_label = serializers.CharField(
        source="get_previous_status_display",
        read_only=True,
    )

    new_status_label = serializers.CharField(
        source="get_new_status_display",
        read_only=True,
    )

    class Meta:
        model = JobApplicationHistory

        fields = [
            "id",
            "previous_status",
            "previous_status_label",
            "new_status",
            "new_status_label",
            "note",
            "created_at",
        ]

        read_only_fields = fields


# ==========================================
# 15. CUSTOMER APPLICATION DETAILS
# ==========================================

class JobApplicationSerializer(serializers.ModelSerializer):

    job_id = serializers.IntegerField(
        read_only=True,
    )

    job_title = serializers.CharField(
        source="job.title",
        read_only=True,
    )

    employer_name = serializers.CharField(
        source="job.employer.business.business_name",
        read_only=True,
    )

    district = serializers.CharField(
        source="job.district",
        read_only=True,
    )

    status_label = serializers.CharField(
        source="get_status_display",
        read_only=True,
    )

    qualification_label = serializers.CharField(
        source="get_qualification_display",
        read_only=True,
    )

    resume_attached = serializers.SerializerMethodField()

    class Meta:
        model = JobApplication

        fields = [
            "id",
            "job_id",
            "job_title",
            "employer_name",
            "district",
            "qualification",
            "qualification_label",
            "experience_months",
            "skills",
            "cover_letter",
            "resume_attached",
            "resume_shared_at",
            "status",
            "status_label",
            "employer_note",
            "status_updated_at",
            "submitted_at",
            "updated_at",
        ]

        read_only_fields = fields

    def get_resume_attached(self, obj):

        return bool(
            obj.resume_id
            and obj.resume_shared_at
        )


# ==========================================
# 16. CUSTOMER APPLICATION WITH HISTORY
# ==========================================

class JobApplicationDetailSerializer(
    JobApplicationSerializer
):

    history = JobApplicationHistorySerializer(
        many=True,
        read_only=True,
    )

    class Meta(JobApplicationSerializer.Meta):

        fields = JobApplicationSerializer.Meta.fields + [
            "history",
        ]

        read_only_fields = fields


# ==========================================
# 17. EMPLOYER APPLICATION DETAILS
# ==========================================

class EmployerApplicationSerializer(
    JobApplicationSerializer
):

    resume_available = serializers.SerializerMethodField()

    class Meta(JobApplicationSerializer.Meta):

        fields = JobApplicationSerializer.Meta.fields + [
            "resume_available",
        ]

        read_only_fields = fields

    def get_resume_available(self, obj):

        # Resume downloads must not be advertised
        # while the feature is disabled.

        if not getattr(
            settings,
            "JOB_EMPLOYER_RESUME_DOWNLOADS_ENABLED",
            False,
        ):

            return False

        request = self.context.get("request")

        if request is None:
            return False

        return can_employer_access_resume(
            request.user,
            obj,
        )


# ==========================================
# 18. EMPLOYER APPLICATION WITH HISTORY
# ==========================================

class EmployerApplicationDetailSerializer(
    EmployerApplicationSerializer
):

    history = JobApplicationHistorySerializer(
        many=True,
        read_only=True,
    )

    class Meta(EmployerApplicationSerializer.Meta):

        fields = EmployerApplicationSerializer.Meta.fields + [
            "history",
        ]

        read_only_fields = fields


# ==========================================
# 19. EMPLOYER APPLICATION STATUS UPDATE
# ==========================================

class ApplicationStatusUpdateSerializer(
    serializers.Serializer
):

    status = serializers.ChoiceField(
        choices=[
            (
                ApplicationStatus.UNDER_REVIEW,
                "Under review",
            ),
            (
                ApplicationStatus.SHORTLISTED,
                "Shortlisted",
            ),
            (
                ApplicationStatus.INTERVIEW,
                "Interview requested",
            ),
            (
                ApplicationStatus.SELECTED,
                "Selected",
            ),
            (
                ApplicationStatus.REJECTED,
                "Rejected",
            ),
        ],
    )

    employer_note = serializers.CharField(
        max_length=1000,
        required=False,
        allow_blank=True,
        default="",
    )

    expected_updated_at = serializers.DateTimeField()

    def validate_employer_note(self, value):
        return validate_platform_text(value)


# ==========================================
# 20. APPLICATION WITHDRAWAL
# ==========================================

class ApplicationWithdrawSerializer(serializers.Serializer):

    expected_updated_at = serializers.DateTimeField()


# ==========================================
# 21. SAVE JOB
# ==========================================

class SavedJobCreateSerializer(serializers.Serializer):

    job_id = serializers.IntegerField(
        min_value=1,
        max_value=9223372036854775807,
    )


# ==========================================
# 22. SAVED JOB DETAILS
# ==========================================

class SavedJobSerializer(serializers.ModelSerializer):

    job = PublicJobSerializer(
        read_only=True,
    )

    class Meta:
        model = SavedJob

        fields = [
            "id",
            "job",
            "created_at",
        ]

        read_only_fields = fields


# ==========================================
# 23. REPORT JOB
# ==========================================

class JobReportCreateSerializer(serializers.Serializer):

    job_id = serializers.IntegerField(
        min_value=1,
        max_value=9223372036854775807,
    )

    reason = serializers.ChoiceField(
        choices=JobReportReason.choices,
    )

    description = serializers.CharField(
        max_length=JOB_REPORT_DESCRIPTION_MAX_LENGTH,
        required=False,
        allow_blank=True,
        default="",
    )

    def validate_description(self, value):
        return validate_platform_text(value)

    def validate(self, attrs):

        if (
            attrs["reason"] == JobReportReason.OTHER
            and not attrs.get("description", "").strip()
        ):

            raise serializers.ValidationError({
                "description": (
                    "Please describe the reason for reporting."
                )
            })

        return attrs


# ==========================================
# 24. CUSTOMER JOB REPORT
# ==========================================

class JobReportSerializer(serializers.ModelSerializer):

    job_id = serializers.IntegerField(
        read_only=True,
    )

    job_title = serializers.CharField(
        source="job.title",
        read_only=True,
    )

    reason_label = serializers.CharField(
        source="get_reason_display",
        read_only=True,
    )

    status_label = serializers.CharField(
        source="get_status_display",
        read_only=True,
    )

    class Meta:
        model = JobReport

        fields = [
            "id",
            "job_id",
            "job_title",
            "reason",
            "reason_label",
            "description",
            "status",
            "status_label",
            "reviewed_at",
            "created_at",
            "updated_at",
        ]

        read_only_fields = fields


# ==========================================
# 25. ADMIN EMPLOYER DETAILS
# ==========================================

class AdminEmployerSerializer(OwnerEmployerSerializer):

    owner_id = serializers.IntegerField(
        source="business.owner_id",
        read_only=True,
    )

    class Meta(OwnerEmployerSerializer.Meta):

        fields = OwnerEmployerSerializer.Meta.fields + [
            "owner_id",
        ]

        read_only_fields = fields


# ==========================================
# 26. ADMIN JOB DETAILS
# ==========================================

class AdminJobSerializer(OwnerJobSerializer):

    owner_id = serializers.IntegerField(
        source="employer.business.owner_id",
        read_only=True,
    )

    moderated_by_id = serializers.IntegerField(
        read_only=True,
        allow_null=True,
    )

    business_status = serializers.CharField(
        source="employer.business.status",
        read_only=True,
    )

    employer_active = serializers.BooleanField(
        source="employer.is_active",
        read_only=True,
    )

    class Meta(OwnerJobSerializer.Meta):

        fields = OwnerJobSerializer.Meta.fields + [
            "owner_id",
            "moderated_by_id",
            "business_status",
            "employer_active",
        ]

        read_only_fields = fields


# ==========================================
# 27. ADMIN JOB MODERATION
# ==========================================

class JobModerationSerializer(serializers.Serializer):

    status = serializers.ChoiceField(
        choices=JobModerationStatus.choices,
    )

    moderation_note = serializers.CharField(
        max_length=JOB_MODERATION_NOTE_MAX_LENGTH,
        required=False,
        allow_blank=True,
        default="",
    )

    expected_updated_at = serializers.DateTimeField()

    def validate_moderation_note(self, value):
        return validate_platform_text(value)

    def validate(self, attrs):

        if (
            attrs["status"] == JobModerationStatus.REJECTED
            and not attrs.get("moderation_note", "").strip()
        ):

            raise serializers.ValidationError({
                "moderation_note": (
                    "A rejection reason is required."
                )
            })

        return attrs


# ==========================================
# 28. ADMIN JOB REPORT DETAILS
# ==========================================

class AdminJobReportSerializer(JobReportSerializer):

    reporter_id = serializers.IntegerField(
        read_only=True,
    )

    reviewed_by_id = serializers.IntegerField(
        read_only=True,
        allow_null=True,
    )

    class Meta(JobReportSerializer.Meta):

        fields = JobReportSerializer.Meta.fields + [
            "reporter_id",
            "admin_note",
            "reviewed_by_id",
        ]

        read_only_fields = fields


# ==========================================
# 29. ADMIN REPORT RESOLUTION
# ==========================================

class JobReportResolutionSerializer(serializers.Serializer):

    status = serializers.ChoiceField(
        choices=[
            (
                JobReportStatus.RESOLVED,
                "Resolved",
            ),
            (
                JobReportStatus.DISMISSED,
                "Dismissed",
            ),
        ],
    )

    admin_note = serializers.CharField(
        max_length=JOB_MODERATION_NOTE_MAX_LENGTH,
        required=True,
        allow_blank=False,
    )

    expected_updated_at = serializers.DateTimeField()

    def validate_admin_note(self, value):
        return validate_required_text(value)


# ==========================================
# 30. CONCURRENT UPDATE VALIDATION
# ==========================================

class ExpectedUpdatedAtSerializer(serializers.Serializer):

    expected_updated_at = serializers.DateTimeField()