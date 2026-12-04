import re

from rest_framework.exceptions import ValidationError


# ==========================================
# CONTACT INFORMATION DETECTION
# ==========================================

EMAIL_PATTERN = re.compile(
    r"\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b",
    re.IGNORECASE,
)

URL_PATTERN = re.compile(
    r"https?://|www\.|wa\.me/",
    re.IGNORECASE,
)

PHONE_PATTERN = re.compile(
    r"(?<!\d)(?:\+?91[\s.-]?)?"
    r"[6-9](?:[\s.-]?\d){9}(?!\d)"
)


def validate_platform_text(value):

    if not value:
        return value

    value = value.strip()

    if (
        EMAIL_PATTERN.search(value)
        or URL_PATTERN.search(value)
        or PHONE_PATTERN.search(value)
    ):
        raise ValidationError(
            "Do not include personal contact details, "
            "external links or phone numbers."
        )

    return value


# ==========================================
# SALARY VALIDATION
# ==========================================

def validate_salary_range(
    salary_min,
    salary_max,
):

    if salary_min is None and salary_max is None:
        return

    if salary_min is None or salary_max is None:
        raise ValidationError({
            "salary_min": (
                "Provide both salary values or leave both empty."
            )
        })

    if salary_min < 0 or salary_max < 0:
        raise ValidationError({
            "salary_min": "Salary cannot be negative."
        })

    if salary_max < salary_min:
        raise ValidationError({
            "salary_max": (
                "Maximum salary cannot be below minimum salary."
            )
        })


# ==========================================
# NON-BLANK TEXT
# ==========================================

def validate_required_text(value):

    value = value.strip()

    if not value:
        raise ValidationError(
            "This field cannot be blank."
        )

    return validate_platform_text(value)