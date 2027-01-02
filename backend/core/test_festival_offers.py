from datetime import timedelta
from decimal import Decimal

from django.utils import timezone

from rest_framework.test import APITestCase

from .models import (
    User,
    BusinessPlan,
    FestivalCampaign,
    FestivalOffer,
)


class FestivalOfferTests(APITestCase):

    PUBLIC = "/api/business-plans/"
    ADMIN = "/api/admin/festival-offers/"

    @classmethod
    def setUpTestData(cls):

        cls.admin = User.objects.create(
            name="Offer Admin",
            email="offer-admin@example.test",
            role="admin",
            is_staff=True,
            is_active=True
        )

        cls.owner = User.objects.create(
            name="Offer Owner",
            email="offer-owner@example.test",
            role="business",
            is_active=True
        )

        cls.plan = BusinessPlan.objects.create(
            name="Premium",
            code="premium",
            registration_price=Decimal("999.00"),
            renewal_price=Decimal("799.00"),
            allow_festival_discounts=True,
            is_active=True
        )

        now = timezone.now()

        cls.campaign = FestivalCampaign.objects.create(
            name="Diwali Campaign",
            heading="Happy Diwali",
            message="Festival wishes",
            theme="diwali",
            starts_at=now - timedelta(hours=1),
            ends_at=now + timedelta(days=2),
            is_published=True
        )

    def create_offer(self, **extra):

        data = {
            "campaign": self.campaign,
            "plan": self.plan,
            "headline": "Diwali Mega Offer",
            "discount_percentage": 70,
            "is_enabled": True,
        }

        data.update(extra)

        return FestivalOffer.objects.create(**data)

    def public_plan(self, district=""):

        response = self.client.get(
            self.PUBLIC,
            {"district": district}
        )

        self.assertEqual(
            response.status_code,
            200,
            response.data
        )

        return response.data["plans"][0]

    def admin_payload(self, **extra):

        body = {
            "campaign": self.campaign.pk,
            "plan": self.plan.pk,
            "headline": "Festival Offer",
            "discount_percentage": 70,
        }

        body.update(extra)

        return body

    def test_no_offer(self):

        self.assertIsNone(
            self.public_plan()["offer"]
        )

    def test_active_discount(self):

        self.create_offer()

        offer = self.public_plan()["offer"]

        self.assertEqual(offer["percentage"], 70)

        self.assertEqual(
            offer["final_price"],
            "299.70"
        )

        self.assertEqual(
            offer["savings"],
            "699.30"
        )

    def test_full_discount(self):

        self.create_offer(discount_percentage=100)

        self.assertEqual(
            self.public_plan()["offer"]["final_price"],
            "0.00"
        )

    def test_disabled_offer(self):

        self.create_offer(is_enabled=False)

        self.assertIsNone(
            self.public_plan()["offer"]
        )

    def test_unpublished_campaign(self):

        self.create_offer()

        self.campaign.is_published = False
        self.campaign.save()

        self.assertIsNone(
            self.public_plan()["offer"]
        )

    def test_expired_campaign(self):

        self.create_offer()

        self.campaign.ends_at = (
            timezone.now() - timedelta(minutes=10)
        )

        self.campaign.save()

        self.assertIsNone(
            self.public_plan()["offer"]
        )

    def test_future_campaign(self):

        self.create_offer()

        self.campaign.starts_at = (
            timezone.now() + timedelta(hours=2)
        )

        self.campaign.save()

        self.assertIsNone(
            self.public_plan()["offer"]
        )

    def test_district_targeting(self):

        self.create_offer()

        self.campaign.district = "Palamu"
        self.campaign.save()

        self.assertIsNotNone(
            self.public_plan("Palamu")["offer"]
        )

        self.assertIsNone(
            self.public_plan("Ranchi")["offer"]
        )

        self.assertIsNone(
            self.public_plan()["offer"]
        )

    def test_discount_disabled_on_plan(self):

        self.create_offer()

        self.plan.allow_festival_discounts = False
        self.plan.save()

        self.assertIsNone(
            self.public_plan()["offer"]
        )

    def test_admin_only_access(self):

        result = self.client.get(self.ADMIN)

        self.assertIn(
            result.status_code,
            [401, 403]
        )

    def test_business_owner_denied(self):

        self.client.force_authenticate(
            user=self.owner
        )

        result = self.client.post(
            self.ADMIN,
            self.admin_payload(),
            format="json"
        )

        self.assertEqual(result.status_code, 403)

    def test_admin_creation(self):

        self.client.force_authenticate(
            user=self.admin
        )

        result = self.client.post(
            self.ADMIN,
            self.admin_payload(),
            format="json"
        )

        self.assertEqual(
            result.status_code,
            201,
            result.data
        )

        self.assertFalse(result.data["is_enabled"])

    def test_invalid_percentage(self):

        self.client.force_authenticate(
            user=self.admin
        )

        for percentage in [-10, 0, 101, 150]:

            with self.subTest(percentage=percentage):

                result = self.client.post(
                    self.ADMIN,
                    self.admin_payload(
                        discount_percentage=percentage
                    ),
                    format="json"
                )

                self.assertEqual(
                    result.status_code,
                    400
                )

    def test_duplicate_offer_rejected(self):

        self.create_offer()

        self.client.force_authenticate(
            user=self.admin
        )

        result = self.client.post(
            self.ADMIN,
            self.admin_payload(),
            format="json"
        )

        self.assertEqual(result.status_code, 400)

    def test_campaign_priority(self):

        self.create_offer()

        now = timezone.now()

        higher = FestivalCampaign.objects.create(
            name="Higher Priority",
            heading="Another Festival",
            message="Special offer",
            starts_at=now - timedelta(hours=1),
            ends_at=now + timedelta(days=1),
            priority=95,
            is_published=True
        )

        self.create_offer(
            campaign=higher,
            discount_percentage=50
        )

        offer = self.public_plan()["offer"]

        self.assertEqual(offer["percentage"], 50)

    def test_original_price_preserved(self):

        self.create_offer()

        self.public_plan()

        self.plan.refresh_from_db()

        self.assertEqual(
            self.plan.registration_price,
            Decimal("999.00")
        )

    def test_renewal_price_preserved(self):

        self.create_offer()

        plan = self.public_plan()

        self.assertEqual(
            plan["renewal_price"],
            "799.00"
        )

    def test_public_offer_privacy(self):

        self.create_offer()

        offer = self.public_plan()["offer"]

        self.assertNotIn("created_by", offer)

        self.assertNotIn("updated_by", offer)

        self.assertNotIn("created_at", offer)
