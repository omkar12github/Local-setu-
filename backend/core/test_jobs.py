from datetime import timedelta
from decimal import Decimal
from io import BytesIO

from django.conf import settings
from django.contrib.auth import get_user_model
from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import TestCase, override_settings
from django.urls import reverse, resolve
from django.utils import timezone

from rest_framework import status
from rest_framework.test import APITestCase
from rest_framework.exceptions import ValidationError

from pypdf import PdfWriter

from .models import Business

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
    JobReportStatus,
)

from .job_permissions import (
    public_jobs,
    public_employers,
)

from .job_serializers import (
    JobSeekerProfileWriteSerializer,
    JobApplicationCreateSerializer,
    EmployerApplicationSerializer,
    JobSeekerResumeSerializer,
)

from .job_resume_utils import (
    validate_resume_pdf,
)

from .job_models import job_resume_storage


User = get_user_model()


# ==========================================
# SYNTHETIC TEST ACCOUNT HELPER
# ==========================================

def make_test_user(email, role="user", is_staff=False):

    user = User(
        email=email,
        name="Synthetic Test Account",
        role=role,
        district="Palamu",
        is_active=True,
        is_staff=is_staff,
    )

    user.set_unusable_password()

    user.save()

    return user


# ==========================================
# BASE JOB API TEST CLASS
# ==========================================

@override_settings(
    JOB_APPLICATIONS_ENABLED=False,
    JOB_RESUME_UPLOADS_ENABLED=False,
    JOB_EMPLOYER_RESUME_DOWNLOADS_ENABLED=False,
    CACHES={
        "default": {
            "BACKEND": (
                "django.core.cache.backends.locmem.LocMemCache"
            ),
            "LOCATION": "localsetu-isolated-job-tests",
        },
    },
)
class JobAPITestBase(APITestCase):

    @classmethod
    def setUpTestData(cls):

        # ----------------------------------
        # SYNTHETIC ACCOUNTS
        # ----------------------------------

        cls.customer = make_test_user(
            "customer@example.test"
        )

        cls.other_customer = make_test_user(
            "other-customer@example.test"
        )

        cls.employer_user = make_test_user(
            "employer@example.test",
            role="business",
        )

        cls.other_employer_user = make_test_user(
            "other-employer@example.test",
            role="business",
        )

        cls.admin_user = make_test_user(
            "admin@example.test",
            role="admin",
            is_staff=True,
        )

        # ----------------------------------
        # JOB CATEGORY
        # ----------------------------------

        cls.category = JobCategory.objects.create(
            name="Synthetic IT Category",
            slug="synthetic-it",
            icon="laptop",
            description="Synthetic testing category.",
            sort_order=1,
            is_active=True,
        )

        # ----------------------------------
        # REGISTERED BUSINESSES
        # ----------------------------------

        cls.business = Business.objects.create(
            owner=cls.employer_user,
            business_name="Synthetic Test Business",
            category="Shopping & Retail",
            district="Palamu",
            town="Medininagar",
            pincode="822101",
            phone="0000000000",
            address="Synthetic test address",
            description="Synthetic business record.",
            status="approved",
        )

        cls.other_business = Business.objects.create(
            owner=cls.other_employer_user,
            business_name="Second Synthetic Business",
            category="Shopping & Retail",
            district="Garhwa",
            town="Garhwa",
            pincode="822114",
            phone="0000000001",
            address="Synthetic test address",
            description="Synthetic business record.",
            status="approved",
        )

        # ----------------------------------
        # EMPLOYER PROFILES
        # ----------------------------------

        cls.employer = EmployerProfile.objects.create(
            business=cls.business,
            company_overview="Synthetic company overview.",
            industry="Information Technology",
            company_size="Small",
            is_active=True,
        )

        cls.other_employer = (
            EmployerProfile.objects.create(
                business=cls.other_business,
                company_overview="Synthetic company overview.",
                industry="Information Technology",
                company_size="Small",
                is_active=True,
            )
        )

        # ----------------------------------
        # PUBLIC TEST VACANCY
        # ----------------------------------

        cls.job = JobPosting.objects.create(
            employer=cls.employer,
            category=cls.category,
            title="Synthetic Computer Operator",
            description="Synthetic vacancy for testing.",
            requirements="Synthetic qualification requirements.",
            skills="Computer, Excel",
            employment_type="full_time",
            work_mode="onsite",
            qualification="12th",
            experience_level="fresher",
            district="Palamu",
            town="Medininagar",
            salary_min=Decimal("12000.00"),
            salary_max=Decimal("18000.00"),
            salary_period="monthly",
            vacancies=2,
            minimum_age=18,
            application_deadline=(
                timezone.now() + timedelta(days=30)
            ),
            resume_required=False,
            recruitment_status=RecruitmentStatus.OPEN,
            status=JobModerationStatus.APPROVED,
        )

        cls.other_job = JobPosting.objects.create(
            employer=cls.other_employer,
            category=cls.category,
            title="Synthetic Office Assistant",
            description="Synthetic vacancy for testing.",
            skills="Documentation",
            employment_type="full_time",
            work_mode="onsite",
            qualification="graduate",
            experience_level="fresher",
            district="Garhwa",
            town="Garhwa",
            salary_min=Decimal("20000.00"),
            salary_max=Decimal("28000.00"),
            salary_period="monthly",
            vacancies=1,
            minimum_age=18,
            application_deadline=(
                timezone.now() + timedelta(days=30)
            ),
            resume_required=False,
            recruitment_status=RecruitmentStatus.OPEN,
            status=JobModerationStatus.APPROVED,
        )

        # ----------------------------------
        # SYNTHETIC CAREER PROFILE
        # ----------------------------------

        # This represents a fictional, already
        # verified adult account in the isolated
        # test database. It is not a verification
        # mechanism for real users.

        cls.profile = JobSeekerProfile.objects.create(
            user=cls.customer,
            headline="Synthetic career profile",
            qualification="graduate",
            experience_months=12,
            skills="Computer, Excel",
            career_summary="Synthetic testing profile.",
            verified_age_floor=25,
            eligibility_verified_at=timezone.now(),
            is_active=True,
        )

    # ======================================
    # TEST REQUEST HELPERS
    # ======================================

    def authenticate(self, user):

        self.client.force_authenticate(
            user=user,
        )

    def url(self, name, **kwargs):

        return reverse(
            name,
            kwargs=kwargs or None,
        )

    def timestamp(self, instance):

        instance.refresh_from_db()

        return instance.updated_at.isoformat()

    def assert_api_success(
        self,
        response,
        expected=200,
    ):

        self.assertEqual(
            response.status_code,
            expected,
            getattr(response, "data", None),
        )

        self.assertTrue(
            response.data["success"]
        )

    def create_test_application(self):

        now = timezone.now()

        application = JobApplication.objects.create(
            job=self.job,
            applicant=self.customer,
            qualification=self.profile.qualification,
            experience_months=self.profile.experience_months,
            skills=self.profile.skills,
            cover_letter="Synthetic test application.",
            status=ApplicationStatus.SUBMITTED,
            status_updated_at=now,
        )

        JobApplicationHistory.objects.create(
            application=application,
            changed_by=self.customer,
            previous_status="",
            new_status=ApplicationStatus.SUBMITTED,
            note="Synthetic application submitted.",
        )

        return application

    def create_test_report(self):

        return JobReport.objects.create(
            job=self.job,
            reporter=self.customer,
            reason="fake_job",
            description="Synthetic test report.",
            status=JobReportStatus.PENDING,
        )

    def create_test_resume(self):

        # Metadata-only fixture. No real document
        # is written to private resume storage.

        return JobSeekerResume.objects.create(
            seeker=self.profile,
            file="synthetic-tests/nonexistent.pdf",
            original_filename="resume.pdf",
            file_size=100,
            is_current=True,
        )

    # ==========================================
# AUTHENTICATION AND PERMISSION TESTS
# ==========================================

class JobPermissionTests(JobAPITestBase):

    def test_anonymous_public_access(self):

        response = self.client.get(
            self.url("public-jobs")
        )

        self.assert_api_success(response)

    def test_anonymous_owner_access_denied(self):

        response = self.client.get(
            self.url("owner-jobs")
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_401_UNAUTHORIZED,
        )

    def test_anonymous_customer_access_denied(self):

        response = self.client.get(
            self.url("job-seeker-profile")
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_401_UNAUTHORIZED,
        )

    def test_customer_cannot_access_owner_api(self):

        self.authenticate(self.customer)

        response = self.client.get(
            self.url("owner-jobs")
        )

        self.assertEqual(response.status_code, 403)

    def test_employer_cannot_access_customer_api(self):

        self.authenticate(self.employer_user)

        response = self.client.get(
            self.url("job-seeker-profile")
        )

        self.assertEqual(response.status_code, 403)

    def test_customer_cannot_access_admin_api(self):

        self.authenticate(self.customer)

        response = self.client.get(
            self.url("admin-job-statistics")
        )

        self.assertEqual(response.status_code, 403)

    def test_employer_cannot_access_admin_api(self):

        self.authenticate(self.employer_user)

        response = self.client.get(
            self.url("admin-job-statistics")
        )

        self.assertEqual(response.status_code, 403)

    def test_authorized_admin_access(self):

        self.authenticate(self.admin_user)

        response = self.client.get(
            self.url("admin-job-statistics")
        )

        self.assert_api_success(response)

    def test_admin_role_without_staff_access_denied(self):

        user = make_test_user(
            "nonstaff-admin@example.test",
            role="admin",
            is_staff=False,
        )

        self.authenticate(user)

        response = self.client.get(
            self.url("admin-job-statistics")
        )

        self.assertEqual(response.status_code, 403)

    def test_inactive_employer_access_denied(self):

        self.employer_user.is_active = False
        self.employer_user.save(
            update_fields=["is_active"]
        )

        self.authenticate(self.employer_user)

        response = self.client.get(
            self.url("owner-jobs")
        )

        self.assertEqual(response.status_code, 403)


# ==========================================
# PUBLIC JOB VISIBILITY TESTS
# ==========================================

class PublicJobTests(JobAPITestBase):

    def test_public_jobs_list(self):

        response = self.client.get(
            self.url("public-jobs")
        )

        self.assert_api_success(response)

        self.assertEqual(response.data["count"], 2)

    def test_public_job_detail(self):

        response = self.client.get(
            self.url(
                "public-job-detail",
                job_id=self.job.pk,
            )
        )

        self.assert_api_success(response)

        self.assertEqual(
            response.data["job"]["id"],
            self.job.pk,
        )

    def test_pending_job_hidden(self):

        self.job.status = JobModerationStatus.PENDING
        self.job.save(update_fields=["status"])

        self.assertFalse(
            public_jobs().filter(pk=self.job.pk).exists()
        )

    def test_rejected_job_hidden(self):

        self.job.status = JobModerationStatus.REJECTED
        self.job.save(update_fields=["status"])

        response = self.client.get(
            self.url(
                "public-job-detail",
                job_id=self.job.pk,
            )
        )

        self.assertEqual(response.status_code, 404)

    def test_draft_job_hidden(self):

        self.job.recruitment_status = (
            RecruitmentStatus.DRAFT
        )

        self.job.save(
            update_fields=["recruitment_status"]
        )

        self.assertFalse(
            public_jobs().filter(pk=self.job.pk).exists()
        )

    def test_paused_job_hidden(self):

        self.job.recruitment_status = (
            RecruitmentStatus.PAUSED
        )

        self.job.save(
            update_fields=["recruitment_status"]
        )

        self.assertFalse(
            public_jobs().filter(pk=self.job.pk).exists()
        )

    def test_closed_job_hidden(self):

        self.job.recruitment_status = (
            RecruitmentStatus.CLOSED
        )

        self.job.save(
            update_fields=["recruitment_status"]
        )

        self.assertFalse(
            public_jobs().filter(pk=self.job.pk).exists()
        )

    def test_expired_job_hidden(self):

        self.job.application_deadline = (
            timezone.now() - timedelta(days=1)
        )

        self.job.save(
            update_fields=["application_deadline"]
        )

        self.assertFalse(
            public_jobs().filter(pk=self.job.pk).exists()
        )

    def test_inactive_category_hides_jobs(self):

        self.category.is_active = False
        self.category.save(update_fields=["is_active"])

        self.assertFalse(
            public_jobs().filter(
                category=self.category
            ).exists()
        )

    def test_inactive_employer_hides_jobs(self):

        self.employer.is_active = False
        self.employer.save(update_fields=["is_active"])

        self.assertFalse(
            public_jobs().filter(pk=self.job.pk).exists()
        )

        self.assertFalse(
            public_employers().filter(
                pk=self.employer.pk
            ).exists()
        )

    def test_unapproved_business_hides_jobs(self):

        self.business.status = "pending"
        self.business.save(update_fields=["status"])

        self.assertFalse(
            public_jobs().filter(pk=self.job.pk).exists()
        )

    def test_suspended_owner_hides_jobs(self):

        self.employer_user.is_active = False

        self.employer_user.save(
            update_fields=["is_active"]
        )

        self.assertFalse(
            public_jobs().filter(pk=self.job.pk).exists()
        )


# ==========================================
# PUBLIC SEARCH AND FILTER TESTS
# ==========================================

class PublicJobFilterTests(JobAPITestBase):

    def test_search_by_job_title(self):

        response = self.client.get(
            self.url("public-jobs"),
            {"search": "Computer Operator"},
        )

        self.assert_api_success(response)

        self.assertEqual(response.data["count"], 1)

    def test_district_filter(self):

        response = self.client.get(
            self.url("public-jobs"),
            {"district": "Garhwa"},
        )

        self.assert_api_success(response)

        self.assertEqual(response.data["count"], 1)

        self.assertEqual(
            response.data["jobs"][0]["id"],
            self.other_job.pk,
        )

    def test_category_filter(self):

        response = self.client.get(
            self.url("public-jobs"),
            {"category": self.category.slug},
        )

        self.assert_api_success(response)

        self.assertEqual(response.data["count"], 2)

    def test_salary_range_filter(self):

        response = self.client.get(
            self.url("public-jobs"),
            {
                "min_salary": "20000",
                "max_salary": "30000",
                "salary_period": "monthly",
            },
        )

        self.assert_api_success(response)

        self.assertEqual(response.data["count"], 1)

        self.assertEqual(
            response.data["jobs"][0]["id"],
            self.other_job.pk,
        )

    def test_salary_sort_high_to_low(self):

        response = self.client.get(
            self.url("public-jobs"),
            {"sort": "salary_high"},
        )

        self.assert_api_success(response)

        self.assertEqual(
            response.data["jobs"][0]["id"],
            self.other_job.pk,
        )

    def test_invalid_salary_range_rejected(self):

        response = self.client.get(
            self.url("public-jobs"),
            {
                "min_salary": "30000",
                "max_salary": "10000",
            },
        )

        self.assertEqual(response.status_code, 400)

    def test_invalid_district_rejected(self):

        response = self.client.get(
            self.url("public-jobs"),
            {"district": "Invalid"},
        )

        self.assertEqual(response.status_code, 400)

    def test_pagination(self):

        response = self.client.get(
            self.url("public-jobs"),
            {"page_size": 1},
        )

        self.assert_api_success(response)

        self.assertEqual(response.data["count"], 2)
        self.assertEqual(len(response.data["jobs"]), 1)
        self.assertIsNotNone(response.data["next"])

    def test_public_statistics(self):

        response = self.client.get(
            self.url("public-job-statistics")
        )

        self.assert_api_success(response)

        self.assertEqual(
            response.data["statistics"]["total_jobs"],
            2,
        )

        # ==========================================
# EMPLOYER OWNERSHIP TESTS
# ==========================================

class EmployerOwnershipTests(JobAPITestBase):

    def test_owner_sees_only_own_employer_profiles(self):

        self.authenticate(self.employer_user)

        response = self.client.get(
            self.url("owner-employers")
        )

        self.assert_api_success(response)

        self.assertEqual(response.data["count"], 1)

        self.assertEqual(
            response.data["employers"][0]["id"],
            self.employer.pk,
        )

    def test_other_employer_profile_access_denied(self):

        self.authenticate(self.employer_user)

        response = self.client.get(
            self.url(
                "owner-employer-detail",
                employer_id=self.other_employer.pk,
            )
        )

        self.assertEqual(response.status_code, 404)

    def test_owner_sees_only_own_jobs(self):

        self.authenticate(self.employer_user)

        response = self.client.get(
            self.url("owner-jobs")
        )

        self.assert_api_success(response)

        self.assertEqual(response.data["count"], 1)

        self.assertEqual(
            response.data["jobs"][0]["id"],
            self.job.pk,
        )

    def test_other_owner_job_access_denied(self):

        self.authenticate(self.employer_user)

        response = self.client.get(
            self.url(
                "owner-job-detail",
                job_id=self.other_job.pk,
            )
        )

        self.assertEqual(response.status_code, 404)

    def test_other_owner_job_update_denied(self):

        self.authenticate(self.employer_user)

        response = self.client.patch(
            self.url(
                "owner-job-detail",
                job_id=self.other_job.pk,
            ),
            {
                "title": "Unauthorized synthetic update",
                "expected_updated_at": self.timestamp(
                    self.other_job
                ),
            },
            format="json",
        )

        self.assertEqual(response.status_code, 404)


# ==========================================
# EMPLOYER JOB MANAGEMENT TESTS
# ==========================================

class EmployerJobManagementTests(JobAPITestBase):

    def job_payload(self):

        return {
            "employer_id": self.employer.pk,
            "category": self.category.pk,
            "title": "Synthetic New Vacancy",
            "description": "Synthetic job description.",
            "skills": "Computer",
            "employment_type": "full_time",
            "work_mode": "onsite",
            "qualification": "graduate",
            "experience_level": "fresher",
            "district": "Palamu",
            "town": "Medininagar",
            "salary_min": "10000.00",
            "salary_max": "15000.00",
            "salary_period": "monthly",
            "vacancies": 1,
            "minimum_age": 18,
            "application_deadline": (
                timezone.now() + timedelta(days=15)
            ).isoformat(),
            "resume_required": False,
        }

    def test_create_job_as_pending_draft(self):

        self.authenticate(self.employer_user)

        response = self.client.post(
            self.url("owner-jobs"),
            self.job_payload(),
            format="json",
        )

        self.assert_api_success(response, 201)

        self.assertEqual(
            response.data["job"]["status"],
            "pending",
        )

        self.assertEqual(
            response.data["job"]["recruitment_status"],
            "draft",
        )

    def test_owner_cannot_create_job_for_other_employer(self):

        self.authenticate(self.employer_user)

        payload = self.job_payload()

        payload["employer_id"] = self.other_employer.pk

        response = self.client.post(
            self.url("owner-jobs"),
            payload,
            format="json",
        )

        self.assertEqual(response.status_code, 404)

    def test_owner_cannot_assign_approved_status(self):

        self.authenticate(self.employer_user)

        payload = self.job_payload()
        payload["status"] = "approved"

        response = self.client.post(
            self.url("owner-jobs"),
            payload,
            format="json",
        )

        # Protected fields may either be rejected
        # or ignored, but must never grant approval.

        if response.status_code == 201:

            self.assertEqual(
                response.data["job"]["status"],
                "pending",
            )

        else:

            self.assertEqual(response.status_code, 400)

    def test_job_update_resets_moderation(self):

        self.authenticate(self.employer_user)

        response = self.client.patch(
            self.url(
                "owner-job-detail",
                job_id=self.job.pk,
            ),
            {
                "title": "Updated Synthetic Vacancy",
                "expected_updated_at": self.timestamp(
                    self.job
                ),
            },
            format="json",
        )

        self.assert_api_success(response)

        self.job.refresh_from_db()

        self.assertEqual(self.job.status, "pending")

        self.assertIsNone(self.job.moderated_by_id)
        self.assertIsNone(self.job.moderated_at)

    def test_stale_job_update_rejected(self):

        self.authenticate(self.employer_user)

        response = self.client.patch(
            self.url(
                "owner-job-detail",
                job_id=self.job.pk,
            ),
            {
                "title": "Stale synthetic update",
                "expected_updated_at": (
                    "2000-01-01T00:00:00Z"
                ),
            },
            format="json",
        )

        self.assertEqual(response.status_code, 409)

    def test_pause_recruitment_preserves_approval(self):

        self.authenticate(self.employer_user)

        response = self.client.patch(
            self.url(
                "owner-job-recruitment",
                job_id=self.job.pk,
            ),
            {
                "recruitment_status": "paused",
                "expected_updated_at": self.timestamp(
                    self.job
                ),
            },
            format="json",
        )

        self.assert_api_success(response)

        self.job.refresh_from_db()

        self.assertEqual(self.job.status, "approved")

        self.assertEqual(
            self.job.recruitment_status,
            "paused",
        )

        self.assertFalse(
            public_jobs().filter(pk=self.job.pk).exists()
        )

    def test_closed_recruitment_cannot_reopen(self):

        self.job.recruitment_status = (
            RecruitmentStatus.CLOSED
        )

        self.job.save(
            update_fields=[
                "recruitment_status",
                "updated_at",
            ]
        )

        self.authenticate(self.employer_user)

        response = self.client.patch(
            self.url(
                "owner-job-recruitment",
                job_id=self.job.pk,
            ),
            {
                "recruitment_status": "open",
                "expected_updated_at": self.timestamp(
                    self.job
                ),
            },
            format="json",
        )

        self.assertEqual(response.status_code, 400)

    def test_open_job_cannot_be_deleted(self):

        self.authenticate(self.employer_user)

        response = self.client.delete(
            self.url(
                "owner-job-detail",
                job_id=self.job.pk,
            ),
            {
                "expected_updated_at": self.timestamp(
                    self.job
                ),
            },
            format="json",
        )

        self.assertEqual(response.status_code, 409)

        self.assertTrue(
            JobPosting.objects.filter(
                pk=self.job.pk
            ).exists()
        )

    def test_unused_draft_can_be_deleted(self):

        self.authenticate(self.employer_user)

        self.job.recruitment_status = (
            RecruitmentStatus.DRAFT
        )

        self.job.status = JobModerationStatus.PENDING

        self.job.save(
            update_fields=[
                "recruitment_status",
                "status",
                "updated_at",
            ]
        )

        response = self.client.delete(
            self.url(
                "owner-job-detail",
                job_id=self.job.pk,
            ),
            {
                "expected_updated_at": self.timestamp(
                    self.job
                ),
            },
            format="json",
        )

        self.assert_api_success(response)

        self.assertFalse(
            JobPosting.objects.filter(
                pk=self.job.pk
            ).exists()
        )

    def test_job_with_applications_cannot_be_deleted(self):

        self.create_test_application()

        self.job.recruitment_status = (
            RecruitmentStatus.DRAFT
        )

        self.job.save(
            update_fields=[
                "recruitment_status",
                "updated_at",
            ]
        )

        self.authenticate(self.employer_user)

        response = self.client.delete(
            self.url(
                "owner-job-detail",
                job_id=self.job.pk,
            ),
            {
                "expected_updated_at": self.timestamp(
                    self.job
                ),
            },
            format="json",
        )

        self.assertEqual(response.status_code, 409)

        self.assertTrue(
            JobApplication.objects.filter(
                job=self.job
            ).exists()
        )

        # ==========================================
# CAREER PROFILE TESTS
# ==========================================

class JobSeekerProfileTests(JobAPITestBase):

    def test_view_own_career_profile(self):

        self.authenticate(self.customer)

        response = self.client.get(
            self.url("job-seeker-profile")
        )

        self.assert_api_success(response)

        self.assertTrue(response.data["has_profile"])

        self.assertEqual(
            response.data["profile"]["id"],
            self.profile.pk,
        )

    def test_create_career_profile(self):

        self.authenticate(self.other_customer)

        response = self.client.post(
            self.url("job-seeker-profile"),
            {
                "headline": "Synthetic career profile",
                "qualification": "graduate",
                "skills": "Computer",
            },
            format="json",
        )

        self.assert_api_success(response, 201)

        self.assertTrue(
            JobSeekerProfile.objects.filter(
                user=self.other_customer
            ).exists()
        )

    def test_duplicate_profile_rejected(self):

        self.authenticate(self.customer)

        response = self.client.post(
            self.url("job-seeker-profile"),
            {
                "headline": "Duplicate synthetic profile",
            },
            format="json",
        )

        self.assertEqual(response.status_code, 409)

    def test_eligibility_fields_are_not_writable(self):

        fields = JobSeekerProfileWriteSerializer().fields

        self.assertNotIn(
            "verified_age_floor",
            fields,
        )

        self.assertNotIn(
            "eligibility_verified_at",
            fields,
        )

        self.assertNotIn("user", fields)


# ==========================================
# PRIVATE RESUME API TESTS
# ==========================================

class PrivateResumeTests(JobAPITestBase):

    def test_resume_upload_disabled(self):

        self.authenticate(self.customer)

        response = self.client.post(
            self.url("job-seeker-resumes"),
            {},
            format="multipart",
        )

        self.assertEqual(response.status_code, 503)

    def test_unverified_resume_upload_denied(self):

        self.authenticate(self.other_customer)

        response = self.client.post(
            self.url("job-seeker-resumes"),
            {},
            format="multipart",
        )

        self.assertEqual(response.status_code, 403)

    def test_resume_metadata_has_no_storage_path(self):

        fields = JobSeekerResumeSerializer().fields

        self.assertNotIn("file", fields)
        self.assertNotIn("seeker", fields)

    def test_other_customer_resume_access_denied(self):

        resume = self.create_test_resume()

        self.authenticate(self.other_customer)

        response = self.client.get(
            self.url(
                "job-seeker-resume-detail",
                resume_id=resume.pk,
            )
        )

        self.assertEqual(response.status_code, 404)

    def test_other_customer_resume_download_denied(self):

        resume = self.create_test_resume()

        self.authenticate(self.other_customer)

        response = self.client.get(
            self.url(
                "job-seeker-resume-download",
                resume_id=resume.pk,
            )
        )

        self.assertEqual(response.status_code, 404)

    def test_employer_download_feature_disabled(self):

        application = self.create_test_application()

        self.authenticate(self.employer_user)

        response = self.client.get(
            self.url(
                "employer-application-resume",
                application_id=application.pk,
            )
        )

        self.assertEqual(response.status_code, 503)

    def test_disabled_download_not_advertised(self):

        serializer = EmployerApplicationSerializer()

        self.assertFalse(
            serializer.get_resume_available(None)
        )


# ==========================================
# PRIVATE PDF VALIDATION TESTS
# ==========================================

class ResumePDFValidationTests(TestCase):

    def generate_pdf(self, pages=1, encrypted=False):

        writer = PdfWriter()

        for index in range(pages):

            writer.add_blank_page(
                width=595,
                height=842,
            )

        if encrypted:

            writer.encrypt(
                "synthetic-test-password"
            )

        buffer = BytesIO()

        writer.write(buffer)

        return buffer.getvalue()

    def test_valid_pdf(self):

        upload = SimpleUploadedFile(
            "sample.pdf",
            self.generate_pdf(),
            content_type="application/pdf",
        )

        validate_resume_pdf(upload)

        self.assertEqual(upload.tell(), 0)

    def test_fake_pdf_rejected(self):

        upload = SimpleUploadedFile(
            "sample.pdf",
            b"This is not a PDF.",
        )

        with self.assertRaises(ValidationError):

            validate_resume_pdf(upload)

    def test_invalid_extension_rejected(self):

        upload = SimpleUploadedFile(
            "sample.txt",
            self.generate_pdf(),
        )

        with self.assertRaises(ValidationError):

            validate_resume_pdf(upload)

    def test_oversized_pdf_rejected(self):

        upload = SimpleUploadedFile(
            "sample.pdf",
            b"x" * (5 * 1024 * 1024 + 1),
        )

        with self.assertRaises(ValidationError):

            validate_resume_pdf(upload)

    def test_encrypted_pdf_rejected(self):

        upload = SimpleUploadedFile(
            "sample.pdf",
            self.generate_pdf(encrypted=True),
        )

        with self.assertRaises(ValidationError):

            validate_resume_pdf(upload)

    def test_excessive_pages_rejected(self):

        upload = SimpleUploadedFile(
            "sample.pdf",
            self.generate_pdf(pages=11),
        )

        with self.assertRaises(ValidationError):

            validate_resume_pdf(upload)

    def test_private_storage_has_no_public_url(self):

        storage = job_resume_storage()

        with self.assertRaises(ValueError):

            storage.url("sample.pdf")


            # ==========================================
# CUSTOMER APPLICATION TESTS
# ==========================================

class JobApplicationTests(JobAPITestBase):

    def test_application_submission_disabled(self):

        self.authenticate(self.customer)

        response = self.client.post(
            self.url("create-job-application"),
            {"job_id": self.job.pk},
            format="json",
        )

        self.assertEqual(response.status_code, 503)

    def test_unverified_applicant_denied(self):

        self.authenticate(self.other_customer)

        response = self.client.post(
            self.url("create-job-application"),
            {"job_id": self.job.pk},
            format="json",
        )

        self.assertEqual(response.status_code, 403)

    @override_settings(JOB_APPLICATIONS_ENABLED=True)
    def test_synthetic_application_and_duplicate_protection(self):

        # Temporary override applies only inside
        # this isolated automated test.

        self.authenticate(self.customer)

        payload = {
            "job_id": self.job.pk,
            "cover_letter": "Synthetic application.",
        }

        response = self.client.post(
            self.url("create-job-application"),
            payload,
            format="json",
        )

        self.assert_api_success(response, 201)

        application = JobApplication.objects.get(
            job=self.job,
            applicant=self.customer,
        )

        self.assertEqual(
            application.status,
            ApplicationStatus.SUBMITTED,
        )

        self.assertTrue(
            application.history.filter(
                new_status=ApplicationStatus.SUBMITTED,
            ).exists()
        )

        duplicate = self.client.post(
            self.url("create-job-application"),
            payload,
            format="json",
        )

        self.assertEqual(duplicate.status_code, 409)

        self.assertEqual(
            JobApplication.objects.filter(
                job=self.job,
                applicant=self.customer,
            ).count(),
            1,
        )

    @override_settings(JOB_APPLICATIONS_ENABLED=True)
    def test_paused_job_application_rejected(self):

        self.job.recruitment_status = (
            RecruitmentStatus.PAUSED
        )

        self.job.save(
            update_fields=["recruitment_status"]
        )

        self.authenticate(self.customer)

        response = self.client.post(
            self.url("create-job-application"),
            {"job_id": self.job.pk},
            format="json",
        )

        self.assertEqual(response.status_code, 404)

        self.assertFalse(
            JobApplication.objects.filter(
                job=self.job
            ).exists()
        )

    def test_resume_sharing_requires_consent(self):

        serializer = JobApplicationCreateSerializer(
            data={
                "job_id": self.job.pk,
                "resume_id": 1,
                "share_resume": False,
            }
        )

        self.assertFalse(serializer.is_valid())

        self.assertIn(
            "share_resume",
            serializer.errors,
        )

    def test_customer_application_history(self):

        application = self.create_test_application()

        self.authenticate(self.customer)

        response = self.client.get(
            self.url(
                "my-job-application-detail",
                application_id=application.pk,
            )
        )

        self.assert_api_success(response)

        self.assertEqual(
            len(response.data["application"]["history"]),
            1,
        )

    def test_other_customer_application_hidden(self):

        application = self.create_test_application()

        self.authenticate(self.other_customer)

        response = self.client.get(
            self.url(
                "my-job-application-detail",
                application_id=application.pk,
            )
        )

        self.assertEqual(response.status_code, 404)

    def test_withdraw_application(self):

        application = self.create_test_application()

        self.authenticate(self.customer)

        response = self.client.patch(
            self.url(
                "withdraw-job-application",
                application_id=application.pk,
            ),
            {
                "expected_updated_at": self.timestamp(
                    application
                ),
            },
            format="json",
        )

        self.assert_api_success(response)

        application.refresh_from_db()

        self.assertEqual(
            application.status,
            ApplicationStatus.WITHDRAWN,
        )

        self.assertIsNone(application.resume_id)

        self.assertTrue(
            application.history.filter(
                new_status=ApplicationStatus.WITHDRAWN,
            ).exists()
        )


# ==========================================
# EMPLOYER APPLICANT MANAGEMENT TESTS
# ==========================================

class EmployerApplicationTests(JobAPITestBase):

    def test_employer_can_view_own_applications(self):

        application = self.create_test_application()

        self.authenticate(self.employer_user)

        response = self.client.get(
            self.url("employer-applications")
        )

        self.assert_api_success(response)

        self.assertEqual(response.data["count"], 1)

        self.assertEqual(
            response.data["applications"][0]["id"],
            application.pk,
        )

    def test_other_employer_application_access_denied(self):

        application = self.create_test_application()

        self.authenticate(self.other_employer_user)

        response = self.client.get(
            self.url(
                "employer-application-detail",
                application_id=application.pk,
            )
        )

        self.assertEqual(response.status_code, 404)

    def test_application_status_and_history_updated(self):

        application = self.create_test_application()

        self.authenticate(self.employer_user)

        response = self.client.patch(
            self.url(
                "employer-application-status",
                application_id=application.pk,
            ),
            {
                "status": "shortlisted",
                "employer_note": "Synthetic review.",
                "expected_updated_at": self.timestamp(
                    application
                ),
            },
            format="json",
        )

        self.assert_api_success(response)

        application.refresh_from_db()

        self.assertEqual(
            application.status,
            ApplicationStatus.SHORTLISTED,
        )

        self.assertEqual(
            application.history.count(),
            2,
        )

    def test_invalid_status_transition_rejected(self):

        application = self.create_test_application()

        self.authenticate(self.employer_user)

        response = self.client.patch(
            self.url(
                "employer-application-status",
                application_id=application.pk,
            ),
            {
                "status": "selected",
                "expected_updated_at": self.timestamp(
                    application
                ),
            },
            format="json",
        )

        self.assertEqual(response.status_code, 400)

        application.refresh_from_db()

        self.assertEqual(
            application.status,
            ApplicationStatus.SUBMITTED,
        )

    def test_stale_application_update_rejected(self):

        application = self.create_test_application()

        self.authenticate(self.employer_user)

        response = self.client.patch(
            self.url(
                "employer-application-status",
                application_id=application.pk,
            ),
            {
                "status": "under_review",
                "expected_updated_at": (
                    "2000-01-01T00:00:00Z"
                ),
            },
            format="json",
        )

        self.assertEqual(response.status_code, 409)

    def test_rejection_requires_reason(self):

        application = self.create_test_application()

        self.authenticate(self.employer_user)

        response = self.client.patch(
            self.url(
                "employer-application-status",
                application_id=application.pk,
            ),
            {
                "status": "rejected",
                "employer_note": "",
                "expected_updated_at": self.timestamp(
                    application
                ),
            },
            format="json",
        )

        self.assertEqual(response.status_code, 400)

    def test_revoked_eligibility_hides_application(self):

        application = self.create_test_application()

        self.profile.verified_age_floor = None
        self.profile.eligibility_verified_at = None

        self.profile.save(
            update_fields=[
                "verified_age_floor",
                "eligibility_verified_at",
            ]
        )

        self.authenticate(self.employer_user)

        response = self.client.get(
            self.url(
                "employer-application-detail",
                application_id=application.pk,
            )
        )

        self.assertEqual(response.status_code, 404)

        # ==========================================
# SAVED JOB TESTS
# ==========================================

class SavedJobTests(JobAPITestBase):

    def test_save_job(self):

        self.authenticate(self.customer)

        response = self.client.post(
            self.url("saved-jobs"),
            {"job_id": self.job.pk},
            format="json",
        )

        self.assert_api_success(response, 201)

        self.assertTrue(
            SavedJob.objects.filter(
                user=self.customer,
                job=self.job,
            ).exists()
        )

    def test_duplicate_saved_job_prevented(self):

        SavedJob.objects.create(
            user=self.customer,
            job=self.job,
        )

        self.authenticate(self.customer)

        response = self.client.post(
            self.url("saved-jobs"),
            {"job_id": self.job.pk},
            format="json",
        )

        self.assert_api_success(response)

        self.assertFalse(response.data["created"])

        self.assertEqual(
            SavedJob.objects.filter(
                user=self.customer,
                job=self.job,
            ).count(),
            1,
        )

    def test_saved_jobs_account_isolation(self):

        SavedJob.objects.create(
            user=self.customer,
            job=self.job,
        )

        self.authenticate(self.other_customer)

        response = self.client.get(
            self.url("saved-jobs")
        )

        self.assert_api_success(response)

        self.assertEqual(response.data["count"], 0)

    def test_unavailable_saved_job_hidden(self):

        SavedJob.objects.create(
            user=self.customer,
            job=self.job,
        )

        self.job.recruitment_status = (
            RecruitmentStatus.PAUSED
        )

        self.job.save(
            update_fields=["recruitment_status"]
        )

        self.authenticate(self.customer)

        response = self.client.get(
            self.url("saved-job-ids")
        )

        self.assert_api_success(response)

        self.assertNotIn(
            self.job.pk,
            response.data["job_ids"],
        )

        self.assertIn(
            self.job.pk,
            response.data["unavailable_job_ids"],
        )

    def test_remove_saved_job(self):

        SavedJob.objects.create(
            user=self.customer,
            job=self.job,
        )

        self.authenticate(self.customer)

        response = self.client.delete(
            self.url(
                "saved-job-detail",
                job_id=self.job.pk,
            )
        )

        self.assert_api_success(response)

        self.assertFalse(
            SavedJob.objects.filter(
                user=self.customer,
                job=self.job,
            ).exists()
        )


# ==========================================
# JOB REPORTING TESTS
# ==========================================

class JobReportingTests(JobAPITestBase):

    def test_create_job_report(self):

        self.authenticate(self.customer)

        response = self.client.post(
            self.url("create-job-report"),
            {
                "job_id": self.job.pk,
                "reason": "fake_job",
                "description": "Synthetic test report.",
            },
            format="json",
        )

        self.assert_api_success(response, 201)

        self.assertEqual(
            response.data["report"]["status"],
            "pending",
        )

    def test_duplicate_job_report_rejected(self):

        self.create_test_report()

        self.authenticate(self.customer)

        response = self.client.post(
            self.url("create-job-report"),
            {
                "job_id": self.job.pk,
                "reason": "spam",
            },
            format="json",
        )

        self.assertEqual(response.status_code, 409)

    def test_customer_can_view_own_report(self):

        report = self.create_test_report()

        self.authenticate(self.customer)

        response = self.client.get(
            self.url(
                "my-job-report-detail",
                report_id=report.pk,
            )
        )

        self.assert_api_success(response)

        self.assertEqual(
            response.data["report"]["id"],
            report.pk,
        )

        self.assertNotIn(
            "admin_note",
            response.data["report"],
        )

    def test_other_customer_report_hidden(self):

        report = self.create_test_report()

        self.authenticate(self.other_customer)

        response = self.client.get(
            self.url(
                "my-job-report-detail",
                report_id=report.pk,
            )
        )

        self.assertEqual(response.status_code, 404)

        # ==========================================
# ADMIN JOB MANAGEMENT TESTS
# ==========================================

class AdminJobManagementTests(JobAPITestBase):

    def test_admin_create_category(self):

        self.authenticate(self.admin_user)

        response = self.client.post(
            self.url("admin-job-categories"),
            {
                "name": "Synthetic Design Category",
                "slug": "synthetic-design",
                "icon": "palette",
                "description": "Synthetic test category.",
                "sort_order": 20,
                "is_active": True,
            },
            format="json",
        )

        self.assert_api_success(response, 201)

        self.assertTrue(
            JobCategory.objects.filter(
                slug="synthetic-design"
            ).exists()
        )

    def test_admin_deactivate_category(self):

        self.authenticate(self.admin_user)

        response = self.client.patch(
            self.url(
                "admin-job-category-detail",
                category_id=self.category.pk,
            ),
            {
                "is_active": False,
                "expected_updated_at": self.timestamp(
                    self.category
                ),
            },
            format="json",
        )

        self.assert_api_success(response)

        self.category.refresh_from_db()

        self.assertFalse(self.category.is_active)

        self.assertFalse(
            public_jobs().filter(
                category=self.category
            ).exists()
        )

    def test_admin_approve_pending_job(self):

        self.job.status = JobModerationStatus.PENDING

        self.job.save(
            update_fields=["status", "updated_at"]
        )

        self.authenticate(self.admin_user)

        response = self.client.patch(
            self.url(
                "admin-job-moderation",
                job_id=self.job.pk,
            ),
            {
                "status": "approved",
                "moderation_note": "Synthetic review completed.",
                "expected_updated_at": self.timestamp(
                    self.job
                ),
            },
            format="json",
        )

        self.assert_api_success(response)

        self.job.refresh_from_db()

        self.assertEqual(
            self.job.status,
            JobModerationStatus.APPROVED,
        )

        self.assertEqual(
            self.job.moderated_by_id,
            self.admin_user.pk,
        )

        self.assertIsNotNone(self.job.moderated_at)

    def test_admin_reject_job(self):

        self.authenticate(self.admin_user)

        response = self.client.patch(
            self.url(
                "admin-job-moderation",
                job_id=self.job.pk,
            ),
            {
                "status": "rejected",
                "moderation_note": "Synthetic rejection reason.",
                "expected_updated_at": self.timestamp(
                    self.job
                ),
            },
            format="json",
        )

        self.assert_api_success(response)

        self.job.refresh_from_db()

        self.assertEqual(self.job.status, "rejected")

        self.assertFalse(
            public_jobs().filter(pk=self.job.pk).exists()
        )

    def test_admin_cannot_approve_expired_job(self):

        self.job.status = JobModerationStatus.PENDING

        self.job.application_deadline = (
            timezone.now() - timedelta(days=1)
        )

        self.job.save(
            update_fields=[
                "status",
                "application_deadline",
                "updated_at",
            ]
        )

        self.authenticate(self.admin_user)

        response = self.client.patch(
            self.url(
                "admin-job-moderation",
                job_id=self.job.pk,
            ),
            {
                "status": "approved",
                "moderation_note": "Synthetic approval test.",
                "expected_updated_at": self.timestamp(
                    self.job
                ),
            },
            format="json",
        )

        self.assertEqual(response.status_code, 400)

    def test_admin_stale_moderation_rejected(self):

        self.authenticate(self.admin_user)

        response = self.client.patch(
            self.url(
                "admin-job-moderation",
                job_id=self.job.pk,
            ),
            {
                "status": "rejected",
                "moderation_note": "Synthetic rejection.",
                "expected_updated_at": (
                    "2000-01-01T00:00:00Z"
                ),
            },
            format="json",
        )

        self.assertEqual(response.status_code, 409)

    def test_admin_resolve_report(self):

        report = self.create_test_report()

        self.authenticate(self.admin_user)

        response = self.client.patch(
            self.url(
                "admin-job-report-resolution",
                report_id=report.pk,
            ),
            {
                "status": "resolved",
                "admin_note": "Synthetic investigation completed.",
                "expected_updated_at": self.timestamp(
                    report
                ),
            },
            format="json",
        )

        self.assert_api_success(response)

        report.refresh_from_db()

        self.assertEqual(
            report.status,
            JobReportStatus.RESOLVED,
        )

        self.assertEqual(
            report.reviewed_by_id,
            self.admin_user.pk,
        )

        self.assertIsNotNone(report.reviewed_at)

    def test_reviewed_report_cannot_be_changed(self):

        report = self.create_test_report()

        report.status = JobReportStatus.RESOLVED
        report.admin_note = "Synthetic investigation."
        report.reviewed_by = self.admin_user
        report.reviewed_at = timezone.now()

        report.save()

        self.authenticate(self.admin_user)

        response = self.client.patch(
            self.url(
                "admin-job-report-resolution",
                report_id=report.pk,
            ),
            {
                "status": "dismissed",
                "admin_note": "Synthetic second decision.",
                "expected_updated_at": self.timestamp(
                    report
                ),
            },
            format="json",
        )

        self.assertEqual(response.status_code, 409)


# ==========================================
# JOB URL CONFIGURATION TESTS
# ==========================================

class JobURLTests(TestCase):

    def test_all_job_url_patterns(self):

        from .job_urls import urlpatterns as job_urls

        from .job_admin_urls import (
            urlpatterns as admin_urls
        )

        self.assertEqual(len(job_urls), 36)

        self.assertEqual(len(admin_urls), 11)

        patterns = [
            *job_urls,
            *admin_urls,
        ]

        self.assertEqual(len(patterns), 47)

        self.assertEqual(
            len({
                pattern.name
                for pattern in patterns
            }),
            47,
        )

        for pattern in patterns:

            with self.subTest(name=pattern.name):

                kwargs = {
                    name: 1
                    for name
                    in pattern.pattern.converters
                }

                url = reverse(
                    pattern.name,
                    kwargs=kwargs or None,
                )

                self.assertEqual(
                    resolve(url).url_name,
                    pattern.name,
                )