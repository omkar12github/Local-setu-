import logging
import uuid

from django.conf import settings
from django.core.files.storage import FileSystemStorage
from django.core.validators import (
    MinValueValidator,
    MaxValueValidator,
)
from django.db import models, transaction
from django.db.models import Q, F
from django.db.models.signals import post_delete
from django.dispatch import receiver
from django.utils import timezone

from .job_constants import (
    JOB_DISTRICTS,
    EmploymentType,
    WorkMode,
    JobQualification,
    ExperienceLevel,
    SalaryPeriod,
    JobModerationStatus,
    RecruitmentStatus,
    ApplicationStatus,
    JobReportReason,
    JobReportStatus,
    JOB_TITLE_MAX_LENGTH,
    JOB_DESCRIPTION_MAX_LENGTH,
    JOB_REQUIREMENTS_MAX_LENGTH,
    JOB_SKILLS_MAX_LENGTH,
    JOB_APPLICATION_MESSAGE_MAX_LENGTH,
    JOB_MODERATION_NOTE_MAX_LENGTH,
    JOB_REPORT_DESCRIPTION_MAX_LENGTH,
    JOB_MAX_VACANCIES,
    JOB_DEFAULT_MINIMUM_AGE,
)


logger = logging.getLogger(__name__)


# ==========================================
# 1. JOB CATEGORY
# ==========================================

class JobCategory(models.Model):

    name = models.CharField(
        max_length=100,
        unique=True,
    )

    slug = models.SlugField(
        max_length=100,
        unique=True,
    )

    icon = models.CharField(
        max_length=50,
        default="briefcase-business",
        blank=True,
    )

    description = models.CharField(
        max_length=500,
        blank=True,
        default="",
    )

    sort_order = models.PositiveSmallIntegerField(
        default=0,
    )

    is_active = models.BooleanField(
        default=True,
    )

    created_at = models.DateTimeField(
        auto_now_add=True,
    )

    updated_at = models.DateTimeField(
        auto_now=True,
    )

    class Meta:
        db_table = "job_categories"

        ordering = [
            "sort_order",
            "name",
        ]

        verbose_name_plural = "Job categories"

    def __str__(self):
        return self.name


# ==========================================
# 2. EMPLOYER PROFILE
# ==========================================

class EmployerProfile(models.Model):

    business = models.OneToOneField(
        "core.Business",
        on_delete=models.CASCADE,
        related_name="employer_profile",
    )

    company_overview = models.TextField(
        max_length=3000,
        blank=True,
        default="",
    )

    industry = models.CharField(
        max_length=150,
        blank=True,
        default="",
    )

    company_size = models.CharField(
        max_length=100,
        blank=True,
        default="",
    )

    established_year = models.PositiveSmallIntegerField(
        null=True,
        blank=True,
        validators=[
            MinValueValidator(1),
        ],
    )

    is_active = models.BooleanField(
        default=True,
    )

    created_at = models.DateTimeField(
        auto_now_add=True,
    )

    updated_at = models.DateTimeField(
        auto_now=True,
    )

    class Meta:
        db_table = "employer_profiles"

        ordering = [
            "-created_at",
            "-id",
        ]

    def __str__(self):
        return self.business.business_name


# ==========================================
# 3. JOB POSTING
# ==========================================

class JobPosting(models.Model):

    employer = models.ForeignKey(
        EmployerProfile,
        on_delete=models.CASCADE,
        related_name="jobs",
    )

    category = models.ForeignKey(
        JobCategory,
        on_delete=models.PROTECT,
        related_name="jobs",
    )

    title = models.CharField(
        max_length=JOB_TITLE_MAX_LENGTH,
    )

    description = models.TextField(
        max_length=JOB_DESCRIPTION_MAX_LENGTH,
    )

    responsibilities = models.TextField(
        max_length=JOB_REQUIREMENTS_MAX_LENGTH,
        blank=True,
        default="",
    )

    requirements = models.TextField(
        max_length=JOB_REQUIREMENTS_MAX_LENGTH,
        blank=True,
        default="",
    )

    skills = models.CharField(
        max_length=JOB_SKILLS_MAX_LENGTH,
        blank=True,
        default="",
    )

    employment_type = models.CharField(
        max_length=30,
        choices=EmploymentType.choices,
        default=EmploymentType.FULL_TIME,
    )

    work_mode = models.CharField(
        max_length=20,
        choices=WorkMode.choices,
        default=WorkMode.ONSITE,
    )

    qualification = models.CharField(
        max_length=30,
        choices=JobQualification.choices,
        default=JobQualification.NOT_SPECIFIED,
    )

    experience_level = models.CharField(
        max_length=30,
        choices=ExperienceLevel.choices,
        default=ExperienceLevel.ANY,
    )

    district = models.CharField(
        max_length=20,
        choices=JOB_DISTRICTS,
    )

    town = models.CharField(
        max_length=100,
    )

    work_location = models.CharField(
        max_length=500,
        blank=True,
        default="",
    )

    salary_min = models.DecimalField(
        max_digits=12,
        decimal_places=2,
        null=True,
        blank=True,
        validators=[
            MinValueValidator(0),
        ],
    )

    salary_max = models.DecimalField(
        max_digits=12,
        decimal_places=2,
        null=True,
        blank=True,
        validators=[
            MinValueValidator(0),
        ],
    )

    salary_period = models.CharField(
        max_length=20,
        choices=SalaryPeriod.choices,
        default=SalaryPeriod.MONTHLY,
    )

    vacancies = models.PositiveIntegerField(
        default=1,
        validators=[
            MinValueValidator(1),
            MaxValueValidator(JOB_MAX_VACANCIES),
        ],
    )

    minimum_age = models.PositiveSmallIntegerField(
        default=JOB_DEFAULT_MINIMUM_AGE,
        validators=[
            MinValueValidator(JOB_DEFAULT_MINIMUM_AGE),
        ],
    )

    benefits = models.TextField(
        max_length=2000,
        blank=True,
        default="",
    )

    application_deadline = models.DateTimeField(
        db_index=True,
    )

    resume_required = models.BooleanField(
        default=False,
    )

    recruitment_status = models.CharField(
        max_length=20,
        choices=RecruitmentStatus.choices,
        default=RecruitmentStatus.DRAFT,
        db_index=True,
    )

    status = models.CharField(
        max_length=20,
        choices=JobModerationStatus.choices,
        default=JobModerationStatus.PENDING,
        db_index=True,
    )

    moderation_note = models.TextField(
        max_length=JOB_MODERATION_NOTE_MAX_LENGTH,
        blank=True,
        default="",
    )

    moderated_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name="moderated_job_postings",
    )

    moderated_at = models.DateTimeField(
        null=True,
        blank=True,
    )

    created_at = models.DateTimeField(
        auto_now_add=True,
    )

    updated_at = models.DateTimeField(
        auto_now=True,
    )

    class Meta:
        db_table = "job_postings"

        ordering = [
            "-created_at",
            "-id",
        ]

        indexes = [
            models.Index(
                fields=[
                    "district",
                    "status",
                    "recruitment_status",
                ],
                name="job_public_district_idx",
            ),
            models.Index(
                fields=["employer", "status"],
                name="job_employer_status_idx",
            ),
            models.Index(
                fields=["category", "status"],
                name="job_category_status_idx",
            ),
        ]

        constraints = [

            models.CheckConstraint(
                condition=(
                    Q(
                        salary_min__isnull=True,
                        salary_max__isnull=True,
                    )
                    |
                    Q(
                        salary_min__isnull=False,
                        salary_max__isnull=False,
                        salary_min__gte=0,
                        salary_max__gte=F("salary_min"),
                    )
                ),
                name="job_valid_salary_range",
            ),

            models.CheckConstraint(
                condition=Q(
                    vacancies__gte=1,
                    vacancies__lte=JOB_MAX_VACANCIES,
                ),
                name="job_valid_vacancies",
            ),

            models.CheckConstraint(
                condition=Q(
                    minimum_age__gte=JOB_DEFAULT_MINIMUM_AGE
                ),
                name="job_valid_minimum_age",
            ),

            models.CheckConstraint(
                condition=Q(
                    status__in=JobModerationStatus.values
                ),
                name="job_valid_moderation_status",
            ),

            models.CheckConstraint(
                condition=Q(
                    recruitment_status__in=RecruitmentStatus.values
                ),
                name="job_valid_recruitment_status",
            ),

            models.CheckConstraint(
                condition=Q(
                    employment_type__in=EmploymentType.values
                ),
                name="job_valid_employment_type",
            ),

            models.CheckConstraint(
                condition=Q(
                    work_mode__in=WorkMode.values
                ),
                name="job_valid_work_mode",
            ),

            models.CheckConstraint(
                condition=Q(
                    district__in=[
                        value for value, label in JOB_DISTRICTS
                    ]
                ),
                name="job_valid_district",
            ),
        ]

    @property
    def is_expired(self):
        return (
            self.application_deadline <= timezone.now()
        )

    @property
    def is_recruitment_open(self):
        return (
            self.recruitment_status
            == RecruitmentStatus.OPEN
            and not self.is_expired
        )

    def __str__(self):
        return (
            f"{self.title} - "
            f"{self.employer.business.business_name}"
        )
    # ==========================================
# 4. JOB SEEKER PROFILE
# ==========================================

class JobSeekerProfile(models.Model):

    user = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="job_seeker_profile",
    )

    headline = models.CharField(
        max_length=200,
        blank=True,
        default="",
    )

    qualification = models.CharField(
        max_length=30,
        choices=JobQualification.choices,
        default=JobQualification.NOT_SPECIFIED,
    )

    specialization = models.CharField(
        max_length=200,
        blank=True,
        default="",
    )

    experience_months = models.PositiveIntegerField(
        default=0,
        validators=[
            MaxValueValidator(1200),
        ],
    )

    skills = models.CharField(
        max_length=JOB_SKILLS_MAX_LENGTH,
        blank=True,
        default="",
    )

    career_summary = models.TextField(
        max_length=3000,
        blank=True,
        default="",
    )

    preferred_district = models.CharField(
        max_length=20,
        choices=JOB_DISTRICTS,
        blank=True,
        default="",
    )

    preferred_employment_type = models.CharField(
        max_length=30,
        choices=EmploymentType.choices,
        blank=True,
        default="",
    )

    preferred_work_mode = models.CharField(
        max_length=20,
        choices=WorkMode.choices,
        blank=True,
        default="",
    )

    # Must only be written by a trusted eligibility
    # verification workflow, never a profile edit request.

    verified_age_floor = models.PositiveSmallIntegerField(
        null=True,
        blank=True,
        editable=False,
    )

    eligibility_verified_at = models.DateTimeField(
        null=True,
        blank=True,
        editable=False,
    )

    is_active = models.BooleanField(
        default=True,
    )

    created_at = models.DateTimeField(
        auto_now_add=True,
    )

    updated_at = models.DateTimeField(
        auto_now=True,
    )

    class Meta:
        db_table = "job_seeker_profiles"

        ordering = [
            "-created_at",
            "-id",
        ]

        constraints = [
            models.CheckConstraint(
                condition=Q(experience_months__lte=1200),
                name="job_seeker_valid_experience",
            ),

            models.CheckConstraint(
                condition=(
                    Q(
                        verified_age_floor__isnull=True,
                        eligibility_verified_at__isnull=True,
                    )
                    |
                    Q(
                        verified_age_floor__isnull=False,
                        verified_age_floor__gte=18,
                        eligibility_verified_at__isnull=False,
                    )
                ),
                name="job_seeker_valid_eligibility",
            ),
        ]

    def __str__(self):
        return f"Job seeker profile #{self.pk}"


# ==========================================
# PRIVATE RESUME STORAGE
# ==========================================

class PrivateResumeStorage(FileSystemStorage):

    def url(self, name):
        raise ValueError(
            "Resumes do not have public URLs."
        )


def job_resume_storage():
    return PrivateResumeStorage(
        location=(
            settings.BASE_DIR
            / "private_job_resumes"
        )
    )


def job_resume_upload_path(instance, filename):
    return (
        f"user_{instance.seeker.user_id}/"
        f"{uuid.uuid4().hex}.pdf"
    )


# ==========================================
# 5. JOB SEEKER RESUME
# ==========================================

class JobSeekerResume(models.Model):

    seeker = models.ForeignKey(
        JobSeekerProfile,
        on_delete=models.CASCADE,
        related_name="resumes",
    )

    file = models.FileField(
        storage=job_resume_storage,
        upload_to=job_resume_upload_path,
        max_length=255,
    )

    original_filename = models.CharField(
        max_length=255,
        blank=True,
        default="",
    )

    file_size = models.PositiveIntegerField()

    is_current = models.BooleanField(
        default=True,
    )

    created_at = models.DateTimeField(
        auto_now_add=True,
    )

    updated_at = models.DateTimeField(
        auto_now=True,
    )

    class Meta:
        db_table = "job_seeker_resumes"

        ordering = [
            "-created_at",
            "-id",
        ]

        constraints = [

            models.UniqueConstraint(
                fields=["seeker"],
                condition=Q(is_current=True),
                name="job_one_current_resume",
            ),

            models.CheckConstraint(
                condition=Q(
                    file_size__gt=0,
                    file_size__lte=5 * 1024 * 1024,
                ),
                name="job_valid_resume_size",
            ),
        ]

    def __str__(self):
        return f"Private resume #{self.pk}"


# ==========================================
# DELETE PRIVATE FILE AFTER DATABASE COMMIT
# ==========================================

@receiver(post_delete, sender=JobSeekerResume)
def delete_resume_file(
    sender,
    instance,
    using,
    **kwargs,
):
    if not instance.file:
        return

    storage = instance.file.storage
    filename = instance.file.name

    def cleanup():
        try:
            if filename:
                storage.delete(filename)

        except Exception:
            logger.exception(
                "Unable to clean up private resume file."
            )

    transaction.on_commit(
        cleanup,
        using=using,
    )


# ==========================================
# 6. JOB APPLICATION
# ==========================================

class JobApplication(models.Model):

    job = models.ForeignKey(
        JobPosting,
        on_delete=models.CASCADE,
        related_name="applications",
    )

    applicant = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="job_applications",
    )

    resume = models.ForeignKey(
        JobSeekerResume,
        on_delete=models.SET_NULL,
        related_name="applications",
        null=True,
        blank=True,
    )

    resume_shared_at = models.DateTimeField(
        null=True,
        blank=True,
    )

    qualification = models.CharField(
        max_length=30,
        choices=JobQualification.choices,
        default=JobQualification.NOT_SPECIFIED,
    )

    experience_months = models.PositiveIntegerField(
        default=0,
        validators=[
            MaxValueValidator(1200),
        ],
    )

    skills = models.CharField(
        max_length=JOB_SKILLS_MAX_LENGTH,
        blank=True,
        default="",
    )

    cover_letter = models.TextField(
        max_length=JOB_APPLICATION_MESSAGE_MAX_LENGTH,
        blank=True,
        default="",
    )

    status = models.CharField(
        max_length=30,
        choices=ApplicationStatus.choices,
        default=ApplicationStatus.SUBMITTED,
        db_index=True,
    )

    employer_note = models.TextField(
        max_length=1000,
        blank=True,
        default="",
    )

    status_updated_at = models.DateTimeField(
        default=timezone.now,
    )

    submitted_at = models.DateTimeField(
        auto_now_add=True,
    )

    updated_at = models.DateTimeField(
        auto_now=True,
    )

    class Meta:
        db_table = "job_applications"

        ordering = [
            "-submitted_at",
            "-id",
        ]

        constraints = [

            models.UniqueConstraint(
                fields=[
                    "job",
                    "applicant",
                ],
                name="job_unique_application",
            ),

            models.CheckConstraint(
                condition=Q(
                    status__in=ApplicationStatus.values
                ),
                name="job_valid_application_status",
            ),

            models.CheckConstraint(
                condition=Q(
                    experience_months__lte=1200
                ),
                name="job_app_valid_experience",
            ),

            models.CheckConstraint(
                condition=(
                    Q(resume__isnull=True)
                    |
                    Q(resume_shared_at__isnull=False)
                ),
                name="job_resume_sharing_required",
            ),
        ]

        indexes = [
            models.Index(
                fields=["job", "status"],
                name="job_app_status_idx",
            ),

            models.Index(
                fields=["applicant", "status"],
                name="job_applicant_status_idx",
            ),
        ]

    def __str__(self):
        return f"Application #{self.pk}"
    # ==========================================
# 7. JOB APPLICATION HISTORY
# ==========================================

class JobApplicationHistory(models.Model):

    application = models.ForeignKey(
        JobApplication,
        on_delete=models.CASCADE,
        related_name="history",
    )

    changed_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="job_application_status_changes",
    )

    previous_status = models.CharField(
        max_length=30,
        choices=ApplicationStatus.choices,
        blank=True,
        default="",
    )

    new_status = models.CharField(
        max_length=30,
        choices=ApplicationStatus.choices,
    )

    note = models.TextField(
        max_length=1000,
        blank=True,
        default="",
    )

    created_at = models.DateTimeField(
        auto_now_add=True,
    )

    class Meta:
        db_table = "job_application_history"

        ordering = [
            "created_at",
            "id",
        ]

        constraints = [
            models.CheckConstraint(
                condition=Q(
                    new_status__in=ApplicationStatus.values
                ),
                name="job_history_valid_new_status",
            ),

            models.CheckConstraint(
                condition=(
                    Q(previous_status="")
                    |
                    Q(
                        previous_status__in=ApplicationStatus.values
                    )
                ),
                name="job_history_valid_old_status",
            ),

            models.CheckConstraint(
                condition=~Q(
                    previous_status=F("new_status")
                ),
                name="job_history_status_changed",
            ),
        ]

        indexes = [
            models.Index(
                fields=[
                    "application",
                    "created_at",
                ],
                name="job_app_history_idx",
            ),
        ]

    def __str__(self):
        return (
            f"Application {self.application_id}: "
            f"{self.previous_status or 'New'} "
            f"to {self.new_status}"
        )


# ==========================================
# 8. SAVED JOB
# ==========================================

class SavedJob(models.Model):

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="saved_jobs",
    )

    job = models.ForeignKey(
        JobPosting,
        on_delete=models.CASCADE,
        related_name="saved_by_users",
    )

    created_at = models.DateTimeField(
        auto_now_add=True,
    )

    class Meta:
        db_table = "saved_jobs"

        ordering = [
            "-created_at",
            "-id",
        ]

        constraints = [
            models.UniqueConstraint(
                fields=[
                    "user",
                    "job",
                ],
                name="job_unique_saved_record",
            ),
        ]

    def __str__(self):
        return (
            f"User {self.user_id} "
            f"saved job {self.job_id}"
        )


# ==========================================
# 9. JOB REPORT
# ==========================================

class JobReport(models.Model):

    job = models.ForeignKey(
        JobPosting,
        on_delete=models.CASCADE,
        related_name="reports",
    )

    reporter = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="submitted_job_reports",
    )

    reason = models.CharField(
        max_length=40,
        choices=JobReportReason.choices,
    )

    description = models.TextField(
        max_length=JOB_REPORT_DESCRIPTION_MAX_LENGTH,
        blank=True,
        default="",
    )

    status = models.CharField(
        max_length=20,
        choices=JobReportStatus.choices,
        default=JobReportStatus.PENDING,
        db_index=True,
    )

    admin_note = models.TextField(
        max_length=JOB_MODERATION_NOTE_MAX_LENGTH,
        blank=True,
        default="",
    )

    reviewed_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="reviewed_job_reports",
    )

    reviewed_at = models.DateTimeField(
        null=True,
        blank=True,
    )

    created_at = models.DateTimeField(
        auto_now_add=True,
    )

    updated_at = models.DateTimeField(
        auto_now=True,
    )

    class Meta:
        db_table = "job_reports"

        ordering = [
            "-created_at",
            "-id",
        ]

        constraints = [

            models.UniqueConstraint(
                fields=[
                    "job",
                    "reporter",
                ],
                name="job_unique_user_report",
            ),

            models.CheckConstraint(
                condition=Q(
                    reason__in=JobReportReason.values
                ),
                name="job_valid_report_reason",
            ),

            models.CheckConstraint(
                condition=Q(
                    status__in=JobReportStatus.values
                ),
                name="job_valid_report_status",
            ),

        ]

        indexes = [
            models.Index(
                fields=["job", "status"],
                name="job_report_status_idx",
            ),
        ]

    def __str__(self):
        return f"Job report #{self.pk}"