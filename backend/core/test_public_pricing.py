from datetime import timedelta
from decimal import Decimal

from rest_framework.test import APITestCase

from .models import (
    Business,
    BusinessPlan,
    BusinessPlanInterest,
    BusinessCategory,
    BusinessSubcategory,
    User,
)


class PublicPricingTests(APITestCase):

    PUBLIC = "/api/business-plans/"
    REGISTER = "/api/businesses/"

    @classmethod
    def setUpTestData(cls):

        cls.owner = User.objects.create(
            name="Pricing Test Owner",
            email="plan-owner@example.test",
            role="business",
            is_active=True
        )

        cls.food = BusinessCategory.objects.get(
            code="Food"
        )

        cls.restaurant = BusinessSubcategory.objects.get(
            category=cls.food,
            name="Restaurant"
        )

        cls.free = BusinessPlan.objects.create(
            name="Free",
            code="free",
            is_active=True
        )

        cls.premium = BusinessPlan.objects.create(
            name="Premium",
            code="premium",
            registration_price=Decimal("999.00"),
            renewal_price=Decimal("799.00"),
            is_active=True,
            is_recommended=True,
            premium_badge=True
        )

        cls.palamu = BusinessPlan.objects.create(
            name="Palamu Special",
            code="palamu-special",
            district="Palamu",
            registration_price=Decimal("299.00"),
            is_active=True
        )

        cls.food_plan = BusinessPlan.objects.create(
            name="Restaurant Pro",
            code="restaurant-pro",
            category=cls.food,
            registration_price=Decimal("499.00"),
            is_active=True
        )

        cls.hidden = BusinessPlan.objects.create(
            name="Hidden",
            code="hidden",
            is_active=False
        )

    def payload(self, plan=None, **extra):

        data = {
            "business_name": "Pricing Demo Restaurant",
            "category": "Food",
            "subcategory_ids": [
                self.restaurant.pk
            ],
            "district": "Palamu",
            "town": "Daltonganj",
            "pincode": "822101",
            "phone": "9876543210",
            "address": "Demo restaurant address",
            "description": (
                "Restaurant created for pricing verification."
            ),
        }

        if plan is not None:

            data.update({
                "plan_code": plan.code,
                "plan_version": plan.updated_at.isoformat(),
            })

        data.update(extra)

        return data

    def register(self, plan=None, **extra):

        self.client.force_authenticate(
            user=self.owner
        )

        return self.client.post(
            self.REGISTER,
            self.payload(plan, **extra),
            format="json"
        )

    def _festival_quote(self):

        from django.utils import timezone
        from .models import FestivalCampaign, FestivalOffer

        now = timezone.now()

        self.premium.allow_festival_discounts = True
        self.premium.save()
        self.premium.refresh_from_db()

        campaign = FestivalCampaign.objects.create(
            name="Registration test",
            heading="Festival savings",
            message="Test campaign",
            district="",
            is_published=True,
            starts_at=now - timedelta(hours=1),
            ends_at=now + timedelta(hours=1),
        )

        offer = FestivalOffer.objects.create(
            campaign=campaign,
            plan=self.premium,
            headline="Save 30 percent",
            discount_percentage=30,
            is_enabled=True,
        )

        response = self.client.get(
            self.PUBLIC,
            {"district": "Palamu"}
        )

        self.assertEqual(response.status_code, 200)

        plan = next(
            p for p in response.data["plans"]
            if p["code"] == self.premium.code
        )

        self.assertEqual(
            plan["offer"]["id"],
            offer.pk
        )

        return offer, plan["offer"]["offer_version"]


    def test_registration_keeps_verified_offer(self):

        from .models import BusinessPlanInterest

        offer, version = self._festival_quote()

        result = self.register(
            self.premium,
            offer_version=version,
            final_price="0.00",
            offer_snapshot={"final_price": "0.00"},
        )

        self.assertIn(
            result.status_code,
            (200, 201),
            result.data
        )

        row = BusinessPlanInterest.objects.get(
            plan=self.premium
        )

        saved = row.offer_snapshot

        self.assertEqual(
            row.registration_price,
            Decimal("999.00")
        )

        self.assertEqual(
            saved["offer_version"],
            version
        )

        self.assertEqual(
            Decimal(saved["final_price"]),
            Decimal("699.30")
        )

        self.assertEqual(
            Decimal(saved["savings"]),
            Decimal("299.70")
        )

        offer.is_enabled = False
        offer.save()

        row.refresh_from_db()

        self.assertEqual(
            row.offer_snapshot,
            saved
        )


    def _reject_offer(self, plan, **extra):

        from .models import Business, BusinessPlanInterest

        before = (
            Business.objects.count(),
            BusinessPlanInterest.objects.count()
        )

        result = self.register(plan, **extra)

        self.assertEqual(
            result.status_code,
            400,
            result.data
        )

        self.assertEqual(
            before,
            (
                Business.objects.count(),
                BusinessPlanInterest.objects.count()
            )
        )


    def test_registration_rejects_forged_offer(self):

        self._festival_quote()

        self._reject_offer(
            self.premium,
            offer_version="invalid"
        )


    def test_registration_requires_offer_confirmation(self):

        self._festival_quote()

        self._reject_offer(self.premium)


    def test_registration_rejects_offer_without_plan(self):

        self._reject_offer(
            None,
            offer_version="unbound"
        )


    def test_registration_rejects_disabled_offer(self):

        offer, version = self._festival_quote()

        offer.is_enabled = False
        offer.save()

        self._reject_offer(
            self.premium,
            offer_version=version
        )


    def test_registration_rejects_expired_offer(self):

        from django.utils import timezone

        offer, version = self._festival_quote()

        offer.campaign.ends_at = (
            timezone.now() - timedelta(minutes=1)
        )

        offer.campaign.save()

        self._reject_offer(
            self.premium,
            offer_version=version
        )


    def test_registration_rejects_repriced_offer(self):

        offer, version = self._festival_quote()

        offer.discount_percentage = 20
        offer.save()

        self._reject_offer(
            self.premium,
            offer_version=version
        )


    def _pricing_admin(self):

        from .models import User

        return User.objects.create_user(
            email="pricing-admin@example.com",
            name="Pricing Administrator",
            role="admin",
            is_staff=True,
            is_active=True,
            is_verified=True,
        )


    def test_admin_registration_discount_history(self):

        from .models import BusinessPlanInterest

        offer, version = self._festival_quote()

        response = self.register(
            self.premium,
            offer_version=version
        )

        self.assertIn(
            response.status_code,
            (200, 201),
            response.data
        )

        interest = BusinessPlanInterest.objects.get(
            plan=self.premium
        )

        offer.is_enabled = False
        offer.save()

        self.client.force_authenticate(
            user=self._pricing_admin()
        )

        result = self.client.get(
            "/api/admin/businesses/"
        )

        self.assertEqual(result.status_code, 200)

        listing = next(
            item for item in result.data
            if item["id"] == interest.business_id
        )

        pricing = listing["registration_pricing"]

        self.assertEqual(
            pricing["plan_name"],
            interest.plan_name
        )

        self.assertEqual(
            Decimal(pricing["original_price"]),
            Decimal("999.00")
        )

        self.assertEqual(
            Decimal(pricing["offer"]["final_price"]),
            Decimal("699.30")
        )

        self.assertEqual(
            Decimal(pricing["offer"]["savings"]),
            Decimal("299.70")
        )

        self.assertNotIn(
            "offer_version",
            pricing["offer"]
        )


    def test_admin_registration_without_discount(self):

        from .models import BusinessPlanInterest

        response = self.register(self.premium)

        self.assertIn(
            response.status_code,
            (200, 201),
            response.data
        )

        interest = BusinessPlanInterest.objects.get(
            plan=self.premium
        )

        self.client.force_authenticate(
            user=self._pricing_admin()
        )

        result = self.client.get(
            "/api/admin/businesses/"
        )

        self.assertEqual(result.status_code, 200)

        listing = next(
            item for item in result.data
            if item["id"] == interest.business_id
        )

        self.assertIsNone(
            listing["registration_pricing"]["offer"]
        )


    def test_admin_registration_without_plan(self):

        from .models import Business

        response = self.register()

        self.assertIn(
            response.status_code,
            (200, 201),
            response.data
        )

        business = Business.objects.filter(
            owner=self.owner
        ).order_by("-pk").first()

        self.client.force_authenticate(
            user=self._pricing_admin()
        )

        result = self.client.get(
            "/api/admin/businesses/"
        )

        self.assertEqual(result.status_code, 200)

        listing = next(
            item for item in result.data
            if item["id"] == business.pk
        )

        self.assertIsNone(
            listing["registration_pricing"]
        )


    def test_registration_history_owner_denied(self):

        self.client.force_authenticate(
            user=self.owner
        )

        response = self.client.get(
            "/api/admin/businesses/"
        )

        self.assertEqual(response.status_code, 403)


    def test_registration_history_anonymous_denied(self):

        self.client.force_authenticate(user=None)

        response = self.client.get(
            "/api/admin/businesses/"
        )

        self.assertIn(
            response.status_code,
            (401, 403)
        )


    def test_registration_history_not_public(self):

        from .public_business import PublicBusinessSerializer

        fields = PublicBusinessSerializer().fields

        self.assertNotIn("registration_pricing", fields)
        self.assertNotIn("offer_snapshot", fields)
        self.assertNotIn("plan_version", fields)


    def test_public_access(self):

        result = self.client.get(self.PUBLIC)

        self.assertEqual(result.status_code, 200)

        self.assertTrue(result.data["success"])

        self.assertFalse(
            result.data["payment_enabled"]
        )

    def test_global_plans(self):

        result = self.client.get(self.PUBLIC)

        codes = {
            plan["code"]
            for plan in result.data["plans"]
        }

        self.assertEqual(
            codes,
            {"free", "premium"}
        )

    def test_inactive_plan_hidden(self):

        result = self.client.get(self.PUBLIC)

        codes = [
            item["code"]
            for item in result.data["plans"]
        ]

        self.assertNotIn("hidden", codes)

    def test_district_specific_plan(self):

        result = self.client.get(
            self.PUBLIC,
            {"district": "Palamu"}
        )

        codes = [
            item["code"]
            for item in result.data["plans"]
        ]

        self.assertIn("palamu-special", codes)

        self.assertIn("premium", codes)

    def test_wrong_district_hidden(self):

        result = self.client.get(
            self.PUBLIC,
            {"district": "Ranchi"}
        )

        codes = [
            item["code"]
            for item in result.data["plans"]
        ]

        self.assertNotIn("palamu-special", codes)

    def test_category_specific_plan(self):

        result = self.client.get(
            self.PUBLIC,
            {"category": "Food"}
        )

        codes = [
            item["code"]
            for item in result.data["plans"]
        ]

        self.assertIn("restaurant-pro", codes)

    def test_combined_targeting(self):

        result = self.client.get(
            self.PUBLIC,
            {
                "district": "Palamu",
                "category": "Food",
            }
        )

        self.assertEqual(result.data["count"], 4)

    def test_invalid_district(self):

        result = self.client.get(
            self.PUBLIC,
            {"district": "UnknownDistrict"}
        )

        self.assertEqual(result.status_code, 400)

    def test_invalid_category(self):

        result = self.client.get(
            self.PUBLIC,
            {"category": "InvalidCategory"}
        )

        self.assertEqual(result.status_code, 400)

    def test_public_privacy(self):

        result = self.client.get(self.PUBLIC)

        for plan in result.data["plans"]:

            for field in (
                "created_by",
                "updated_by",
                "history",
                "created_at",
                "is_active",
            ):

                self.assertNotIn(field, plan)

    def test_registration_without_plan(self):

        response = self.register()

        self.assertEqual(
            response.status_code,
            201,
            response.data
        )

        self.assertFalse(
            BusinessPlanInterest.objects.exists()
        )

    def test_registration_with_free_plan(self):

        result = self.register(self.free)

        self.assertEqual(
            result.status_code,
            201,
            result.data
        )

        interest = BusinessPlanInterest.objects.get()

        self.assertEqual(
            interest.registration_price,
            Decimal("0.00")
        )

    def test_registration_with_paid_plan(self):

        result = self.register(self.premium)

        self.assertEqual(
            result.status_code,
            201,
            result.data
        )

        interest = BusinessPlanInterest.objects.get()

        self.assertEqual(
            interest.plan_code,
            "premium"
        )

        self.assertEqual(
            interest.registration_price,
            Decimal("999.00")
        )

        self.assertEqual(
            interest.business.status,
            "pending"
        )

    def test_inactive_selection_rejected(self):

        result = self.register(self.hidden)

        self.assertEqual(result.status_code, 400)

        self.assertFalse(Business.objects.exists())

    def test_wrong_district_rejected(self):

        result = self.register(
            self.palamu,
            district="Ranchi"
        )

        self.assertEqual(result.status_code, 400)

        self.assertFalse(Business.objects.exists())

    def test_wrong_category_rejected(self):

        other = BusinessSubcategory.objects.filter(
            category__code="Businesses",
            is_active=True,
            category__is_active=True
        ).first()

        self.assertIsNotNone(other)

        result = self.register(
            self.food_plan,
            category="Businesses",
            subcategory_ids=[other.pk]
        )

        self.assertEqual(result.status_code, 400)

        self.assertIn("plan_code", result.data)

    def test_stale_price_rejected(self):

        previous = (
            self.premium.updated_at - timedelta(days=1)
        ).isoformat()

        result = self.register(
            self.premium,
            plan_version=previous
        )

        self.assertEqual(result.status_code, 400)

        self.assertFalse(Business.objects.exists())

    def test_missing_version_rejected(self):

        result = self.register(
            plan_code="premium"
        )

        self.assertEqual(result.status_code, 400)

    def test_server_controls_price(self):

        result = self.register(
            self.premium,
            registration_price="0.00",
            renewal_price="0.00",
            status="approved"
        )

        self.assertEqual(
            result.status_code,
            201,
            result.data
        )

        interest = BusinessPlanInterest.objects.get()

        self.assertEqual(
            interest.registration_price,
            Decimal("999.00")
        )

        self.assertEqual(
            interest.business.status,
            "pending"
        )

    def test_selected_price_snapshot(self):

        result = self.register(self.premium)

        self.assertEqual(
            result.status_code,
            201,
            result.data
        )

        self.premium.registration_price = Decimal(
            "1999.00"
        )

        self.premium.save()

        interest = BusinessPlanInterest.objects.get()

        self.assertEqual(
            interest.registration_price,
            Decimal("999.00")
        )

    def test_anonymous_registration_denied(self):

        result = self.client.post(
            self.REGISTER,
            self.payload(self.premium),
            format="json"
        )

        self.assertIn(
            result.status_code,
            [401, 403]
        )
