from datetime import timedelta

from django.test import TestCase
from django.utils import timezone
from rest_framework.test import APIClient

from .models import FestivalCampaign, User


class FestivalCampaignTests(TestCase):

    PUBLIC = "/api/campaigns/active/"
    ADMIN = "/api/admin/campaigns/"

    @classmethod
    def setUpTestData(cls):

        cls.admin = User.objects.create(
            name="Campaign Admin",
            email="campaign-admin@example.com",
            role="admin",
            is_staff=True,
            is_active=True,
        )

        cls.customer = User.objects.create(
            name="Campaign Customer",
            email="campaign-user@example.com",
            role="user",
            is_active=True,
        )

    def setUp(self):

        self.api = APIClient()
        self.now = timezone.now()

    def create_campaign(self, **extra):

        data = {
            "name": "Festival Test",
            "heading": "Happy Festival",
            "message": "Greetings from LocalSetu",
            "theme": "diwali",
            "starts_at": self.now - timedelta(hours=1),
            "ends_at": self.now + timedelta(days=1),
            "is_published": True,
        }

        data.update(extra)

        return FestivalCampaign.objects.create(**data)

    def payload(self):

        return {
            "name": "New Year Campaign",
            "heading": "Happy New Year",
            "message": "Welcome to LocalSetu",
            "theme": "new_year",
            "starts_at": (
                self.now + timedelta(hours=1)
            ).isoformat(),
            "ends_at": (
                self.now + timedelta(days=2)
            ).isoformat(),
        }

    def test_public_access(self):

        response = self.api.get(self.PUBLIC)

        self.assertEqual(response.status_code, 200)

    def test_active_campaign(self):

        self.create_campaign()

        response = self.api.get(self.PUBLIC)

        self.assertEqual(response.data["count"], 1)

    def test_draft_hidden(self):

        self.create_campaign(is_published=False)

        response = self.api.get(self.PUBLIC)

        self.assertEqual(response.data["count"], 0)

    def test_future_campaign_hidden(self):

        self.create_campaign(
            starts_at=self.now + timedelta(hours=2)
        )

        response = self.api.get(self.PUBLIC)

        self.assertEqual(response.data["count"], 0)

    def test_expired_campaign_hidden(self):

        self.create_campaign(
            starts_at=self.now - timedelta(days=2),
            ends_at=self.now - timedelta(hours=1),
        )

        response = self.api.get(self.PUBLIC)

        self.assertEqual(response.data["count"], 0)

    def test_district_targeting(self):

        self.create_campaign(district="Palamu")

        response = self.api.get(
            self.PUBLIC,
            {"district": "Palamu"},
        )

        self.assertEqual(response.data["count"], 1)

    def test_wrong_district_hidden(self):

        self.create_campaign(district="Palamu")

        response = self.api.get(
            self.PUBLIC,
            {"district": "Ranchi"},
        )

        self.assertEqual(response.data["count"], 0)

    def test_statewide_campaign(self):

        self.create_campaign(district="")

        response = self.api.get(
            self.PUBLIC,
            {"district": "Garhwa"},
        )

        self.assertEqual(response.data["count"], 1)

    def test_no_district_only_statewide(self):

        self.create_campaign(district="Palamu")
        self.create_campaign(district="")

        response = self.api.get(self.PUBLIC)

        self.assertEqual(response.data["count"], 1)

    def test_invalid_district(self):

        response = self.api.get(
            self.PUBLIC,
            {"district": "InvalidDistrict"},
        )

        self.assertEqual(response.status_code, 400)

    def test_admin_access_required(self):

        response = self.api.get(self.ADMIN)

        self.assertIn(response.status_code, [401, 403])

    def test_customer_cannot_create(self):

        self.api.force_authenticate(user=self.customer)

        response = self.api.post(
            self.ADMIN,
            self.payload(),
            format="json",
        )

        self.assertEqual(response.status_code, 403)

    def test_admin_can_create_draft(self):

        self.api.force_authenticate(user=self.admin)

        response = self.api.post(
            self.ADMIN,
            self.payload(),
            format="json",
        )

        self.assertEqual(response.status_code, 201)
        self.assertFalse(response.data["is_published"])
        self.assertEqual(response.data["campaign_status"], "draft")

    def test_admin_can_publish(self):

        campaign = self.create_campaign(is_published=False)

        self.api.force_authenticate(user=self.admin)

        response = self.api.patch(
            self.ADMIN + str(campaign.pk) + "/",
            {"is_published": True},
            format="json",
        )

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["campaign_status"], "live")

    def test_invalid_schedule_rejected(self):

        self.api.force_authenticate(user=self.admin)

        data = self.payload()

        data["ends_at"] = data["starts_at"]

        response = self.api.post(
            self.ADMIN,
            data,
            format="json",
        )

        self.assertEqual(response.status_code, 400)

    def test_all_features_disabled_rejected(self):

        self.api.force_authenticate(user=self.admin)

        data = self.payload()

        data.update({
            "is_published": True,
            "show_banner": False,
            "show_popup": False,
            "show_theme": False,
            "show_notification": False,
        })

        response = self.api.post(
            self.ADMIN,
            data,
            format="json",
        )

        self.assertEqual(response.status_code, 400)

    def test_priority_order(self):

        self.create_campaign(priority=5)
        first = self.create_campaign(priority=90)

        response = self.api.get(self.PUBLIC)

        self.assertEqual(
            response.data["campaigns"][0]["id"], first.pk
        )

    def test_public_data_privacy(self):

        self.create_campaign(created_by=self.admin)

        response = self.api.get(self.PUBLIC)

        campaign = response.data["campaigns"][0]

        self.assertNotIn("created_by", campaign)
        self.assertNotIn("created_at", campaign)

    def test_display_switches(self):

        self.create_campaign(
            show_banner=False,
            show_popup=True,
            show_theme=True,
            show_notification=True,
            show_registration_button=True,
        )

        response = self.api.get(self.PUBLIC)

        campaign = response.data["campaigns"][0]

        self.assertFalse(campaign["show_banner"])
        self.assertTrue(campaign["show_popup"])
        self.assertTrue(campaign["show_theme"])
        self.assertTrue(campaign["show_notification"])
        self.assertTrue(campaign["show_registration_button"])
