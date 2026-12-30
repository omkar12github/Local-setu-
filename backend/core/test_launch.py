from django.test import TestCase
from django.urls import reverse
from rest_framework.test import APIClient

from .models import User, BusinessSubcategory


class LaunchTests(TestCase):
    def test_owner_registration_login_review_and_publication(self):
        client = APIClient()
        password = "Sample-Only!2207-Launch"
        email = "launch-owner@example.test"
        registration = client.post(reverse("register"), {
            "email": email, "password": password, "confirmPassword": password,
            "name": "Launch Owner", "phone": "9678900123", "district": "Palamu",
            "role": "business", "businessName": "Launch Store",
        }, format="json")
        self.assertEqual(registration.status_code, 201, registration.data)
        login = client.post(reverse("login"), {
            "email": email, "password": password,
        }, format="json")
        self.assertEqual(login.status_code, 200)
        client.credentials(HTTP_AUTHORIZATION="Bearer " + login.data["access"])
        # PHASE 23 REGISTRATION TEST

        subcategory = BusinessSubcategory.objects.filter(
            category__code="Businesses",
            category__is_active=True,
            is_active=True,
        ).order_by("pk").first()

        self.assertIsNotNone(
            subcategory,
            "Businesses category requires an active subcategory.",
        )

        created = client.post(reverse("business-list-create"), {
            "business_name": "Launch Store", "category": "Businesses",
            "subcategory_ids": [subcategory.pk],
            "district": "Palamu", "town": "Demo Town", "pincode": "822101",
            "phone": "9678900123", "address": "Demo Road",
            "description": "Automated launch test listing.", "status": "approved",
        }, format="json")
        self.assertEqual(created.status_code, 201, created.data)
        self.assertEqual(created.data["status"], "pending")
        pk = created.data["id"]
        detail = reverse("public-business-detail", args=[pk])
        review = reverse("admin-business-review", args=[pk])
        visitor = APIClient()
        self.assertEqual(visitor.get(detail).status_code, 404)
        decision = {"status": "approved", "review_note": "", "expected_updated_at": created.data["updated_at"]}
        self.assertEqual(client.patch(review, decision, format="json").status_code, 403)
        admin = User.objects.create(name="Reviewer", role="admin", is_staff=True, is_active=True,
                                    email="launch-reviewer@example.test")
        staff = APIClient()
        staff.force_authenticate(user=admin)
        self.assertEqual(staff.patch(review, decision, format="json").status_code, 200)
        published = visitor.get(detail)
        self.assertEqual(published.status_code, 200)
        self.assertEqual(published.data["business"]["id"], pk)
        self.assertEqual(
            published.data["business"]["subcategories"],
            [{"id": subcategory.pk, "name": subcategory.name}],
        )

    def test_public_catalogues(self):
        for path, field in [
            ("/api/properties/", "properties"),
            ("/api/jobs/listings/", "jobs"),
            ("/api/shops/products/", "products"),
        ]:
            with self.subTest(path=path):
                result = APIClient().get(path, {"page": 1, "page_size": 12})
                self.assertEqual(result.status_code, 200)
                self.assertIsInstance(result.data[field], list)
