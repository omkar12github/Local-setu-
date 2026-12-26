from .districts import JHARKHAND_DISTRICTS
from django.db import models


# ==========================================
# SUPPORTED DISTRICTS
# ==========================================

JOB_DISTRICTS = [(name, name) for name in JHARKHAND_DISTRICTS]


# ==========================================
# EMPLOYMENT TYPES
# ==========================================

class EmploymentType(models.TextChoices):
    FULL_TIME = "full_time", "Full-time"
    PART_TIME = "part_time", "Part-time"
    INTERNSHIP = "internship", "Internship"
    APPRENTICESHIP = "apprenticeship", "Apprenticeship"
    CONTRACT = "contract", "Contract"
    TEMPORARY = "temporary", "Temporary"


# ==========================================
# WORK MODES
# ==========================================

class WorkMode(models.TextChoices):
    ONSITE = "onsite", "On-site"
    REMOTE = "remote", "Remote"
    HYBRID = "hybrid", "Hybrid"


# ==========================================
# QUALIFICATIONS
# ==========================================

class JobQualification(models.TextChoices):
    NOT_SPECIFIED = "not_specified", "Not specified"
    TENTH = "10th", "10th pass"
    TWELFTH = "12th", "12th pass"
    ITI = "iti", "ITI"
    DIPLOMA = "diploma", "Diploma"
    GRADUATE = "graduate", "Graduate"
    POSTGRADUATE = "postgraduate", "Postgraduate"
    PROFESSIONAL = "professional", "Professional qualification"
    OTHER = "other", "Other qualification"


# ==========================================
# EXPERIENCE LEVELS
# ==========================================

class ExperienceLevel(models.TextChoices):
    ANY = "any", "Any experience"
    FRESHER = "fresher", "Fresher"
    UNDER_ONE = "under_one", "Less than 1 year"
    ONE_THREE = "one_three", "1 to 3 years"
    THREE_FIVE = "three_five", "3 to 5 years"
    FIVE_PLUS = "five_plus", "5 or more years"


# ==========================================
# SALARY PERIOD
# ==========================================

class SalaryPeriod(models.TextChoices):
    HOURLY = "hourly", "Per hour"
    DAILY = "daily", "Per day"
    MONTHLY = "monthly", "Per month"
    YEARLY = "yearly", "Per year"
    FIXED = "fixed", "Fixed stipend or contract"


# ==========================================
# JOB APPROVAL STATUS
# ==========================================

class JobModerationStatus(models.TextChoices):
    PENDING = "pending", "Pending"
    APPROVED = "approved", "Approved"
    REJECTED = "rejected", "Rejected"


# ==========================================
# RECRUITMENT STATUS
# ==========================================

class RecruitmentStatus(models.TextChoices):
    DRAFT = "draft", "Draft"
    OPEN = "open", "Open"
    PAUSED = "paused", "Paused"
    CLOSED = "closed", "Closed"


# ==========================================
# APPLICATION STATUS
# ==========================================

class ApplicationStatus(models.TextChoices):
    SUBMITTED = "submitted", "Submitted"
    UNDER_REVIEW = "under_review", "Under review"
    SHORTLISTED = "shortlisted", "Shortlisted"
    INTERVIEW = "interview", "Interview requested"
    SELECTED = "selected", "Selected"
    REJECTED = "rejected", "Rejected"
    WITHDRAWN = "withdrawn", "Withdrawn"


# ==========================================
# REPORT REASONS
# ==========================================

class JobReportReason(models.TextChoices):
    FAKE_JOB = "fake_job", "Fake or misleading job"

    RECRUITMENT_FEE = (
        "recruitment_fee",
        "Suspicious recruitment fee",
    )

    INCORRECT_DETAILS = (
        "incorrect_details",
        "Incorrect job information",
    )

    UNSAFE_WORK = "unsafe_work", "Unsafe employment"

    DISCRIMINATION = (
        "discrimination",
        "Discriminatory listing",
    )

    PRIVACY = "privacy", "Privacy concern"

    SPAM = "spam", "Spam"

    OTHER = "other", "Other"


# ==========================================
# REPORT STATUS
# ==========================================

class JobReportStatus(models.TextChoices):
    PENDING = "pending", "Pending"
    RESOLVED = "resolved", "Resolved"
    DISMISSED = "dismissed", "Dismissed"


# ==========================================
# APPLICATION STATUS TRANSITIONS
# ==========================================

EMPLOYER_APPLICATION_TRANSITIONS = {
    ApplicationStatus.SUBMITTED: {
        ApplicationStatus.UNDER_REVIEW,
        ApplicationStatus.SHORTLISTED,
        ApplicationStatus.REJECTED,
    },

    ApplicationStatus.UNDER_REVIEW: {
        ApplicationStatus.SHORTLISTED,
        ApplicationStatus.INTERVIEW,
        ApplicationStatus.REJECTED,
    },

    ApplicationStatus.SHORTLISTED: {
        ApplicationStatus.INTERVIEW,
        ApplicationStatus.SELECTED,
        ApplicationStatus.REJECTED,
    },

    ApplicationStatus.INTERVIEW: {
        ApplicationStatus.SELECTED,
        ApplicationStatus.REJECTED,
    },

    ApplicationStatus.SELECTED: set(),

    ApplicationStatus.REJECTED: set(),

    ApplicationStatus.WITHDRAWN: set(),
}


WITHDRAWABLE_APPLICATION_STATUSES = {
    ApplicationStatus.SUBMITTED,
    ApplicationStatus.UNDER_REVIEW,
    ApplicationStatus.SHORTLISTED,
    ApplicationStatus.INTERVIEW,
    ApplicationStatus.SELECTED,
}


def can_employer_change_application_status(
    current_status,
    next_status,
):
    allowed = EMPLOYER_APPLICATION_TRANSITIONS.get(
        current_status,
        set(),
    )

    return next_status in allowed


def can_withdraw_application(current_status):
    return current_status in WITHDRAWABLE_APPLICATION_STATUSES


# ==========================================
# VALIDATION LIMITS
# ==========================================

JOB_TITLE_MAX_LENGTH = 200

JOB_DESCRIPTION_MAX_LENGTH = 5000

JOB_REQUIREMENTS_MAX_LENGTH = 3000

JOB_SKILLS_MAX_LENGTH = 1000

JOB_APPLICATION_MESSAGE_MAX_LENGTH = 2000

JOB_MODERATION_NOTE_MAX_LENGTH = 1000

JOB_REPORT_DESCRIPTION_MAX_LENGTH = 1000

JOB_MAX_VACANCIES = 1000

JOB_MAX_RESUME_SIZE = 5 * 1024 * 1024

JOB_RESUME_ALLOWED_EXTENSION = ".pdf"

JOB_DEFAULT_PAGE_SIZE = 12

JOB_MAX_PAGE_SIZE = 50


# ==========================================
# RECRUITMENT SAFETY DEFAULTS
# ==========================================

JOB_DEFAULT_MINIMUM_AGE = 18

JOB_RECRUITMENT_FEES_ALLOWED = False