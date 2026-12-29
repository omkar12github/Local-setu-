import json

from django.apps import apps
from django.contrib.auth import get_user_model
from django.core.management.base import BaseCommand
from django.db.models import Q
from django.utils.text import slugify

from core.districts import JHARKHAND_DISTRICTS


PREFIX = "localsetu-demo-statewide-"


def model(name):
    return apps.get_model("core", name)


def expected_demo_accounts():

    accounts = {
        "localsetu-demo-owner@example.invalid": (
            "LocalSetu Demo Owner", "business", "Palamu"
        )
    }

    for district in JHARKHAND_DISTRICTS:

        slug = slugify(district)

        for role, numbers in (
            ("business", [1]),
            ("user", [1, 2]),
        ):

            for number in numbers:

                email = (
                    f"{PREFIX}{slug}-{role}-{number}@example.invalid"
                )

                accounts[email] = (
                    f"Demo {district} {role.title()} {number}",
                    role,
                    district,
                )

    return accounts


def audit_demo_data():

    User = get_user_model()

    expected = expected_demo_accounts()
    accepted = []
    conflicts = {}

    for user in User.objects.filter(email__in=expected):

        name, role, district = expected[user.email]

        if (
            user.name == name
            and user.role == role
            and user.district == district
            and not user.is_staff
            and not user.is_superuser
            and not user.has_usable_password()
        ):
            accepted.append(user.pk)
        else:
            conflicts["account_identity"] = (
                conflicts.get("account_identity", 0) + 1
            )

    unknown_accounts = (
        User.objects.filter(email__startswith=PREFIX)
        .exclude(email__in=expected)
        .count()
    )

    conflicts["unrecognized_demo_accounts"] = unknown_accounts

    users = User.objects.filter(pk__in=accepted)

    businesses = model("Business").objects.filter(
        owner__in=users
    )

    shops = model("ShopProfile").objects.filter(
        business__in=businesses
    )

    products = model("ShopProduct").objects.filter(
        shop__in=shops
    )

    employers = model("EmployerProfile").objects.filter(
        business__in=businesses
    )

    jobs = model("JobPosting").objects.filter(
        employer__in=employers
    )

    properties = model("PropertyListing").objects.filter(
        business__in=businesses
    )

    tickets = model("SupportTicket").objects.filter(
        customer__in=users
    )

    seekers = model("JobSeekerProfile").objects.filter(
        user__in=users
    )

    reviews = model("BusinessReview").objects.filter(
        business__in=businesses,
        user__in=users,
    )

    totals = {
        "demo_accounts": users.count(),
        "businesses": businesses.count(),
        "business_images": model("BusinessImage").objects.filter(
            business__in=businesses
        ).count(),
        "shops": shops.count(),
        "products": products.count(),
        "product_images": model("ShopProductImage").objects.filter(
            product__in=products
        ).count(),
        "offers": model("ShopOffer").objects.filter(
            shop__in=shops
        ).count(),
        "employers": employers.count(),
        "jobs": jobs.count(),
        "job_seeker_profiles": seekers.count(),
        "job_resumes": model("JobSeekerResume").objects.filter(
            seeker__in=seekers
        ).count(),
        "properties": properties.count(),
        "property_images": model("PropertyImage").objects.filter(
            listing__in=properties
        ).count(),
        "support_tickets": tickets.count(),
        "support_messages": model("SupportMessage").objects.filter(
            ticket__in=tickets
        ).count(),
    }

    # Detect records linking genuine and demo accounts.

    def inspect_relation(label, model_name, left, right):

        queryset = model(model_name).objects.all()

        left_query = Q(**left)
        right_query = Q(**right)

        totals[label] = queryset.filter(
            left_query & right_query
        ).count()

        conflicts[label] = queryset.filter(
            left_query | right_query
        ).exclude(
            left_query & right_query
        ).count()

    inspect_relation(
        "reviews", "BusinessReview",
        {"business__in": businesses},
        {"user__in": users},
    )

    inspect_relation(
        "review_replies", "ReviewReply",
        {"review__in": reviews},
        {"owner__in": users},
    )

    inspect_relation(
        "review_reports", "ReviewReport",
        {"review__in": reviews},
        {"reporter__in": users},
    )

    inspect_relation(
        "saved_businesses", "SavedBusiness",
        {"business__in": businesses},
        {"user__in": users},
    )

    inspect_relation(
        "shopping_enquiries", "ShopEnquiry",
        {"shop__in": shops},
        {"user__in": users},
    )

    inspect_relation(
        "saved_products", "SavedProduct",
        {"product__in": products},
        {"user__in": users},
    )

    inspect_relation(
        "job_applications", "JobApplication",
        {"job__in": jobs},
        {"applicant__in": users},
    )

    inspect_relation(
        "saved_jobs", "SavedJob",
        {"job__in": jobs},
        {"user__in": users},
    )

    inspect_relation(
        "job_reports", "JobReport",
        {"job__in": jobs},
        {"reporter__in": users},
    )

    inspect_relation(
        "property_enquiries", "PropertyEnquiry",
        {"listing__in": properties},
        {"customer__in": users},
    )

    inspect_relation(
        "saved_properties", "SavedProperty",
        {"listing__in": properties},
        {"customer__in": users},
    )

    inspect_relation(
        "property_reports", "PropertyReport",
        {"listing__in": properties},
        {"reporter__in": users},
    )

    # Preserve and review audit history separately.

    protected = {
        "account_audit_links": model("AccountAuditLog").objects.filter(
            Q(actor__in=users) | Q(target__in=users)
        ).distinct().count(),

        "property_moderation_history": model(
            "PropertyModerationLog"
        ).objects.filter(
            listing__in=properties
        ).count(),

        "non_demo_accounts": User.objects.exclude(
            pk__in=accepted
        ).count(),

        "non_demo_businesses": model("Business").objects.exclude(
            owner__in=users
        ).count(),
    }

    districts = {
        district: businesses.filter(district=district).count()
        for district in JHARKHAND_DISTRICTS
    }

    return {
        "mode": "READ_ONLY",
        "demo_records": totals,
        "districts": districts,
        "protected": protected,
        "conflicts": conflicts,
        "review_required": (
            any(conflicts.values())
            or protected["account_audit_links"] > 0
            or protected["property_moderation_history"] > 0
        ),
    }


class Command(BaseCommand):

    help = "Preview known demo records without modifying the database."

    def add_arguments(self, parser):
        parser.add_argument(
            "--json",
            action="store_true",
            dest="json_output",
        )

    def handle(self, *args, **options):

        report = audit_demo_data()

        if options["json_output"]:
            self.stdout.write(json.dumps(report, indent=2))
            return

        self.stdout.write("===== DEMO DATA AUDIT =====")

        for name, count in report["demo_records"].items():
            self.stdout.write(f"{name}: {count}")

        self.stdout.write("\n===== DISTRICT COVERAGE =====")

        for district, count in report["districts"].items():
            self.stdout.write(f"{district}: {count}")

        self.stdout.write("\n===== PROTECTED RECORDS =====")

        for name, count in report["protected"].items():
            self.stdout.write(f"{name}: {count}")

        self.stdout.write("\n===== CLEANUP CONFLICTS =====")

        for name, count in report["conflicts"].items():
            self.stdout.write(f"{name}: {count}")

        if report["review_required"]:
            self.stdout.write(
                self.style.WARNING(
                    "Manual review required before future cleanup."
                )
            )

        self.stdout.write(
            self.style.SUCCESS(
                "AUDIT COMPLETE - NO DATA DELETED"
            )
        )