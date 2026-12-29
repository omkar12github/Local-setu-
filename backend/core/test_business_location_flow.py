from django.test import TestCase
from rest_framework.test import APIClient

from .models import Business, User


class BusinessLocationFlowTests(TestCase):

    @classmethod
    def setUpTestData(cls):
        cls.owner = User.objects.create(
            name="Location Test Owner",
            email="location-test@example.com",
            role="business",
            is_active=True,
            is_verified=True,
        )

        cls.hospital = cls.create_business(
            business_name="Demo Hospital",
            town="Medininagar",
            locality="Maplelocality",
            street="Cedarlane",
            landmark="Pinegate",
        )

        cls.private_business = cls.create_business(
            business_name="Private Test Business",
            locality="Hiddenlocality",
            street="Hiddenstreet",
            landmark="Hiddenlandmark",
            show_public_address=False,
        )

        cls.create_business(
            business_name="Ranchi Demo Hospital",
            district="Ranchi",
            town="Ranchi",
            locality="Ranchitestarea",
        )

        cls.create_business(
            business_name="Pending Hospital",
            locality="Pendinglocality",
            status="pending",
        )

    @classmethod
    def create_business(cls, **kwargs):
        data = {
            "owner": cls.owner,
            "business_name": "Test Hospital",
            "category": "Healthcare",
            "district": "Palamu",
            "town": "Daltonganj",
            "pincode": "822101",
            "phone": "9000000000",
            "address": "Demo address",
            "description": "Hospital and healthcare services",
            "status": "approved",
            "show_public_address": True,
        }

        data.update(kwargs)

        return Business.objects.create(**data)

    def setUp(self):
        self.client = APIClient()

    def test_location_suggestions(self):
        response = self.client.get(
            "/api/businesses/public/locations/",
            {
                "district": "Palamu",
                "town": "Daltonganj",
            },
        )

        self.assertEqual(response.status_code, 200)

        data = response.json()

        self.assertIn("Daltonganj", data["towns"])
        self.assertIn("Medininagar", data["towns"])
        self.assertIn("Maplelocality", data["localities"])

        self.assertNotIn("Ranchitestarea", data["localities"])
        self.assertNotIn("Pendinglocality", data["localities"])
        self.assertNotIn("Hiddenlocality", data["localities"])

    def search(self, keyword):
        response = self.client.get(
            "/api/businesses/public/",
            {"search": keyword, "page": 1},
        )

        self.assertEqual(response.status_code, 200)

        data = response.json()

        return data["results"] if isinstance(data, dict) else data

    def test_natural_language_search(self):
        results = self.search("best hospital in daltonganj")

        self.assertIn(
            self.hospital.pk,
            [item["id"] for item in results],
        )

        self.assertTrue(
            all(item["district"] == "Palamu" for item in results)
        )

    def test_location_keywords(self):
        for keyword in (
            "Maplelocality",
            "Cedarlane",
            "Pinegate",
            "822101",
        ):
            with self.subTest(keyword=keyword):
                results = self.search(keyword)

                self.assertIn(
                    self.hospital.pk,
                    [item["id"] for item in results],
                )

    def test_private_location_search(self):
        for keyword in (
            "Hiddenlocality",
            "Hiddenstreet",
            "Hiddenlandmark",
        ):
            with self.subTest(keyword=keyword):
                results = self.search(keyword)

                self.assertNotIn(
                    self.private_business.pk,
                    [item["id"] for item in results],
                )

    def test_private_location_response(self):
        response = self.client.get(
            f"/api/businesses/public/{self.private_business.pk}/"
        )

        self.assertEqual(response.status_code, 200)

        for value in (
            "Hiddenlocality",
            "Hiddenstreet",
            "Hiddenlandmark",
        ):
            self.assertNotContains(response, value)

    def test_owner_can_update_location(self):
        self.client.force_authenticate(user=self.owner)

        response = self.client.patch(
            f"/api/businesses/{self.hospital.pk}/",
            {
                "locality": "Updatedlocality",
                "street": "Updatedstreet",
                "landmark": "Updatedlandmark",
            },
            format="json",
        )

        self.assertEqual(
            response.status_code,
            200,
            response.content,
        )

        self.hospital.refresh_from_db()

        self.assertEqual(self.hospital.locality, "Updatedlocality")
        self.assertEqual(self.hospital.street, "Updatedstreet")
        self.assertEqual(self.hospital.landmark, "Updatedlandmark")
        self.assertEqual(self.hospital.status, "pending")
