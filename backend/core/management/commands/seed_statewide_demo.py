import os
from datetime import time, timedelta

from django.conf import settings
from django.core.management.base import BaseCommand, CommandError
from django.db import transaction
from django.utils import timezone
from django.utils.text import slugify

from core.districts import JHARKHAND_DISTRICTS

from core.models import (
    User,
    Business,
    BusinessReview,
    SavedBusiness,
    ShopCategory,
    ShopProfile,
    ShopProduct,
    ShopOffer,
    ShopEnquiry,
    SavedProduct,
)

from core.job_models import (
    JobCategory,
    EmployerProfile,
    JobPosting,
    JobApplication,
    JobSeekerProfile,
    SavedJob,
)

from core.property_models import (
    PropertyCategory,
    PropertyListing,
    PropertyEnquiry,
    SavedProperty,
)

from core.support_models import SupportTicket, SupportMessage

from core.shopping_permissions import public_shops, public_products
from core.job_permissions import public_jobs
from core.property_permissions import public_properties


PREFIX = "localsetu-demo-statewide-"

GROUPS = {
    "Businesses": ["Office Services"],
    "Shopping & Retail": ["Retail Store"],
    "Food": [
        "Restaurant", "Cafe", "Bakery", "Tiffin Catering"
    ],
    "Healthcare": [
        "Hospital", "Dental Clinic", "Medical Store", "Diagnostic Lab"
    ],
    "Education": [
        "School", "College", "Coaching Centre", "Computer Training"
    ],
    "Local Services": [
        "Electrician", "Plumber", "Repair Centre", "Cleaning Services"
    ],
    "Transport": [
        "Taxi Service", "Bus Service", "Vehicle Rental", "Courier Service"
    ],
    "Property": ["Property Agency"],
}

CITY_MAP = {
    "Palamu": "Daltonganj",
    "East Singhbhum": "Jamshedpur",
    "West Singhbhum": "Chaibasa",
    "Saraikela Kharsawan": "Saraikela",
}

PRODUCTS = {
    "fashion-clothing": [
        ("Cotton Kurta", 699), ("Casual Shirt", 499)
    ],
    "mobile-electronics": [
        ("Phone Case", 299), ("USB Cable", 199)
    ],
    "jewellery-accessories": [
        ("Fashion Bracelet", 399), ("Pendant", 299)
    ],
    "grocery-supermarkets": [
        ("Rice Pack", 450), ("Flour Pack", 250)
    ],
    "footwear": [
        ("Casual Shoes", 799), ("Sandals", 399)
    ],
    "furniture-home-decor": [
        ("Study Table", 2499), ("Wooden Chair", 1499)
    ],
    "beauty-cosmetics": [
        ("Comb Set", 199), ("Cosmetic Pouch", 299)
    ],
    "books-stationery": [
        ("Notebook Set", 249), ("Stationery Kit", 399)
    ],
    "hardware-electrical": [
        ("Tool Kit", 899), ("Extension Board", 499)
    ],
    "gifts-toys": [
        ("Gift Box", 299), ("Puzzle Set", 499)
    ],
    "automobile-accessories": [
        ("Car Cleaning Kit", 499), ("Seat Cover", 899)
    ],
    "other-retail-shops": [
        ("Storage Basket", 299), ("Home Utility Kit", 499)
    ],
}

RENT_TYPES = [
    "single-room",
    "apartment-flat",
    "pg-accommodation",
    "boys-hostel",
    "girls-hostel",
    "shop-showroom",
    "office-space",
    "warehouse-godown",
]

SALE_TYPES = [
    "independent-house",
    "villa",
    "residential-plot",
    "agricultural-land",
    "industrial-land",
    "commercial-building",
    "farmhouse",
    "other-property",
]


class Command(BaseCommand):
    help = "Generate fictional statewide demo data for local development."

    def add_arguments(self, parser):
        parser.add_argument(
            "--confirm-local",
            action="store_true",
        )

    def check_local_environment(self):
        db = settings.DATABASES["default"]

        if (
            os.name != "nt"
            or settings.SETTINGS_MODULE != "config.settings"
            or db.get("HOST") not in (
                "localhost", "127.0.0.1", "::1"
            )
        ):
            raise CommandError(
                "Demo generation is restricted to local Windows development."
            )

    def demo_account(self, district, role, number):
        slug = slugify(district)

        email = (
            f"{PREFIX}{slug}-{role}-{number}@example.invalid"
        )

        name = f"Demo {district} {role.title()} {number}"

        user, created = User.objects.get_or_create(
            email=email,
            defaults={
                "name": name,
                "role": role,
                "district": district,
                "is_active": True,
            },
        )

        if created:
            user.set_unusable_password()
            user.save(update_fields=["password"])

        if (
            user.name != name
            or user.role != role
            or user.is_staff
            or user.is_superuser
            or user.has_usable_password()
        ):
            raise CommandError(
                f"Unexpected demo account conflict: {email}"
            )

        return user

    @transaction.atomic
    def handle(self, *args, **options):

        if not options["confirm_local"]:
            raise CommandError("Use --confirm-local.")

        self.check_local_environment()

        shop_categories = list(
            ShopCategory.objects.filter(is_active=True)
            .order_by("sort_order", "id")
        )

        job_categories = list(
            JobCategory.objects.filter(is_active=True)
            .order_by("sort_order", "id")
        )

        rental_categories = list(
            PropertyCategory.objects.filter(
                slug__in=RENT_TYPES,
                is_active=True,
            ).order_by("display_order", "id")
        )

        sale_categories = list(
            PropertyCategory.objects.filter(
                slug__in=SALE_TYPES,
                is_active=True,
            ).order_by("display_order", "id")
        )

        if not all([
            shop_categories,
            job_categories,
            rental_categories,
            sale_categories,
        ]):
            raise CommandError(
                "Required categories are missing. Apply migrations first."
            )

        now = timezone.now()
        deadline = now + timedelta(days=365)

        owners = []

        for district_index, district in enumerate(JHARKHAND_DISTRICTS):

            owner = self.demo_account(district, "business", 1)

            customers = [
                self.demo_account(district, "user", 1),
                self.demo_account(district, "user", 2),
            ]

            owners.append(owner)

            town = CITY_MAP.get(district, district)

            pincode = {
                "Palamu": "822101",
                "Ranchi": "834001",
            }.get(
                district,
                f"999{district_index + 1:03d}",
            )

            localities = (
                ["Redma", "Bairia"]
                if district == "Palamu"
                else ["Demo Market", "Demo Colony"]
            )

            records = {}

            # ==========================================
            # BUSINESS DIRECTORY AND REVIEWS
            # ==========================================

            for category, groups in GROUPS.items():

                records[category] = []

                for group in groups:

                    for index in range(2):

                        business_town = town

                        if district == "Palamu" and index == 1:
                            business_town = "Medininagar"

                        name = f"Demo {district} {group} {index + 1}"

                        business, _ = Business.objects.get_or_create(
                            owner=owner,
                            district=district,
                            business_name=name,
                            defaults={
                                "category": category,
                                "town": business_town,
                                "locality": localities[index],
                                "street": "Demo Market Road",
                                "landmark": "Demo Junction",
                                "pincode": pincode,
                                "phone": "0000000000",
                                "show_public_phone": False,
                                "show_public_whatsapp": False,
                                "show_public_address": True,
                                "address": "Fictional demonstration address.",
                                "description": (
                                    f"Demo {group} listing in {business_town}. "
                                    "For software testing only."
                                ),
                                "opening_time": time(9, 0),
                                "closing_time": time(20, 0),
                                "status": "approved",
                            },
                        )

                        records[category].append(business)

                        for customer_index, customer in enumerate(customers):

                            BusinessReview.objects.get_or_create(
                                business=business,
                                user=customer,
                                defaults={
                                    "rating": 5 - ((index + customer_index) % 3),
                                    "comment": "Fictional demo review.",
                                    "status": "approved",
                                },
                            )

            # ==========================================
            # SHOPPING, PRODUCTS AND OFFERS
            # ==========================================

            for index, business in enumerate(records["Shopping & Retail"]):

                category = shop_categories[
                    (district_index * 2 + index) % len(shop_categories)
                ]

                shop, _ = ShopProfile.objects.get_or_create(
                    business=business,
                    defaults={
                        "category": category,
                        "tagline": f"Demo {category.name} shop",
                        "home_delivery_available": index == 0,
                    },
                )

                items = PRODUCTS.get(
                    shop.category.slug,
                    [("Sample Product A", 499), ("Sample Product B", 799)],
                )

                products = []

                for product_index, (name, price) in enumerate(items):

                    product, _ = ShopProduct.objects.get_or_create(
                        shop=shop,
                        sku=f"DEMO-{product_index + 1:02d}",
                        defaults={
                            "name": f"Demo {name}",
                            "brand": "Demo",
                            "product_type": shop.category.name,
                            "description": "Fictional product for testing.",
                            "price": price,
                            "discounted_price": price - price // 10,
                            "status": "approved",
                            "stock_status": (
                                "in_stock" if product_index == 0
                                else "on_request"
                            ),
                        },
                    )

                    products.append(product)

                ShopOffer.objects.get_or_create(
                    shop=shop,
                    title="Demo Special Offer",
                    defaults={
                        "description": "Fictional promotional offer.",
                        "starts_at": now,
                        "ends_at": deadline,
                        "status": "approved",
                    },
                )

                ShopEnquiry.objects.get_or_create(
                    shop=shop,
                    user=customers[index],
                    subject="Demo Product Enquiry",
                    defaults={
                        "product": products[0],
                        "message": "Demo stock availability question.",
                    },
                )

                SavedProduct.objects.get_or_create(
                    user=customers[index],
                    product=products[0],
                )

            # ==========================================
            # JOBS AND EMPLOYMENT
            # ==========================================

            for index, business in enumerate(records["Businesses"]):

                employer, _ = EmployerProfile.objects.get_or_create(
                    business=business,
                    defaults={
                        "company_overview": "Fictional demo employer.",
                        "industry": "Local Services",
                        "company_size": "10-50",
                    },
                )

                category = job_categories[
                    (district_index * 2 + index) % len(job_categories)
                ]

                job, _ = JobPosting.objects.get_or_create(
                    employer=employer,
                    title=f"Demo {category.name} Assistant",
                    defaults={
                        "category": category,
                        "description": "Fictional job. Do not apply in real life.",
                        "requirements": "Sample qualification requirements.",
                        "employment_type": (
                            "full_time" if index == 0 else "part_time"
                        ),
                        "district": district,
                        "town": town,
                        "work_location": "Demo Office",
                        "salary_min": 10000 + index * 5000,
                        "salary_max": 18000 + index * 5000,
                        "vacancies": index + 2,
                        "application_deadline": deadline,
                        "recruitment_status": "open",
                        "status": "approved",
                    },
                )

                customer = customers[index]

                JobSeekerProfile.objects.get_or_create(
                    user=customer,
                    defaults={
                        "headline": "Demo Job Seeker",
                        "preferred_district": district,
                        "skills": "Communication and computer skills",
                    },
                )

                JobApplication.objects.get_or_create(
                    job=job,
                    applicant=customer,
                    defaults={
                        "cover_letter": "Fictional test application.",
                        "status": "submitted",
                    },
                )

                SavedJob.objects.get_or_create(
                    user=customer,
                    job=job,
                )

            # ==========================================
            # PROPERTY MARKETPLACE
            # ==========================================

            for index, business in enumerate(records["Property"]):

                renting = index == 0

                category = (
                    rental_categories[
                        district_index % len(rental_categories)
                    ]
                    if renting
                    else sale_categories[
                        district_index % len(sale_categories)
                    ]
                )

                listing, _ = PropertyListing.objects.get_or_create(
                    business=business,
                    title=f"Demo {category.name} in {district}",
                    defaults={
                        "category": category,
                        "description": (
                            "Fictional property listing for software testing."
                        ),
                        "purpose": "rent" if renting else "sale",
                        "district": district,
                        "town": business.town,
                        "locality": localities[index],
                        "pincode": pincode,
                        "address": "Demo property address",
                        "show_public_address": False,
                        "price": 6500 if renting else 2500000,
                        "rent_period": "monthly" if renting else "",
                        "security_deposit": 13000 if renting else 0,
                        "area": 750 if renting else 1200,
                        "area_unit": "sqft",
                        "negotiable": True,
                        "status": "approved",
                        "published_at": now,
                    },
                )

                PropertyEnquiry.objects.get_or_create(
                    listing=listing,
                    customer=customers[index],
                    defaults={
                        "message": "Fictional demo property enquiry.",
                    },
                )

                SavedProperty.objects.get_or_create(
                    listing=listing,
                    customer=customers[index],
                )

            # ==========================================
            # SAVED BUSINESSES AND CUSTOMER SUPPORT
            # ==========================================

            for index, customer in enumerate(customers):

                SavedBusiness.objects.get_or_create(
                    user=customer,
                    business=records["Healthcare"][index],
                )

                ticket, _ = SupportTicket.objects.get_or_create(
                    customer=customer,
                    subject=f"Demo Support Ticket {index + 1}",
                    defaults={
                        "topic": "Account" if index == 0 else "Shopping",
                        "priority": "Normal",
                        "status": "Open",
                    },
                )

                SupportMessage.objects.get_or_create(
                    ticket=ticket,
                    text="Fictional support message for testing.",
                    defaults={"staff": False},
                )

            # ==========================================
            # VERIFY DISTRICT COVERAGE
            # ==========================================

            for category in GROUPS:

                count = Business.objects.filter(
                    owner=owner,
                    district=district,
                    category=category,
                    status="approved",
                ).count()

                if count < 2:
                    raise CommandError(
                        f"Insufficient {category} records in {district}"
                    )

            checks = {
                "shops": public_shops().filter(
                    business__owner=owner
                ).count(),
                "products": public_products().filter(
                    shop__business__owner=owner
                ).count(),
                "jobs": public_jobs().filter(
                    employer__business__owner=owner
                ).count(),
                "properties": public_properties().filter(
                    business__owner=owner
                ).count(),
            }

            if any(count < 2 for count in checks.values()):
                raise CommandError(
                    f"Marketplace coverage failed: {district}: {checks}"
                )

            self.stdout.write(
                self.style.SUCCESS(
                    f"PASS: {district} - 46 business listings; "
                    f"shops, products, jobs and properties verified"
                )
            )

        self.stdout.write("")
        self.stdout.write(self.style.SUCCESS(
            "ALL 24 DISTRICTS VERIFIED"
        ))

        self.stdout.write(
            f"Demo businesses: "
            f"{Business.objects.filter(owner__in=owners).count()}"
        )

        self.stdout.write(
            f"Demo products: "
            f"{ShopProduct.objects.filter(shop__business__owner__in=owners).count()}"
        )

        self.stdout.write(
            f"Demo jobs: "
            f"{JobPosting.objects.filter(employer__business__owner__in=owners).count()}"
        )

        self.stdout.write(
            f"Demo properties: "
            f"{PropertyListing.objects.filter(business__owner__in=owners).count()}"
        )

        self.stdout.write(self.style.SUCCESS(
            "STATEWIDE DEMO DATA GENERATION SUCCESSFUL"
        ))