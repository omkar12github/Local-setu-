from django.urls import reverse
from rest_framework.test import APITestCase

from .models import (
    User,
    BusinessCategory,
    BusinessSubcategory,
)


class BusinessCategoryAdminTests(APITestCase):

    @classmethod
    def setUpTestData(cls):

        cls.admin = User.objects.create(
            name="Category Admin",
            email="category-admin@example.test",
            role="admin",
            is_staff=True,
            is_active=True,
        )

        cls.owner = User.objects.create(
            name="Category Owner",
            email="category-owner@example.test",
            role="business",
            is_active=True,
        )

        cls.food = BusinessCategory.objects.get(
            code="Food"
        )

        cls.restaurant = BusinessSubcategory.objects.get(
            category=cls.food,
            name="Restaurant"
        )

    def setUp(self):

        self.client.force_authenticate(
            user=self.admin
        )

        self.categories = reverse(
            "admin-business-category-list"
        )

        self.subcategories = reverse(
            "admin-business-subcategory-list"
        )

        self.food_url = reverse(
            "admin-business-category-detail",
            args=[self.food.pk]
        )

        self.restaurant_url = reverse(
            "admin-business-subcategory-detail",
            args=[self.restaurant.pk]
        )

        self.public = reverse(
            "public-business-categories"
        )

    def test_01_category_list(self):

        result = self.client.get(self.categories)

        self.assertEqual(result.status_code, 200)
        self.assertEqual(len(result.data), 26)

    def test_02_subcategory_list(self):

        result = self.client.get(self.subcategories)

        self.assertEqual(result.status_code, 200)
        self.assertEqual(len(result.data), 312)

    def test_03_anonymous_blocked(self):

        self.client.force_authenticate(user=None)

        result = self.client.get(self.categories)

        self.assertIn(result.status_code, [401, 403])

    def test_04_owner_blocked(self):

        self.client.force_authenticate(user=self.owner)

        result = self.client.post(
            self.categories,
            {"display_name": "Unauthorized"},
            format="json"
        )

        self.assertEqual(result.status_code, 403)

    def test_05_create_category(self):

        result = self.client.post(
            self.categories,
            {"display_name": "Entertainment"},
            format="json"
        )

        self.assertEqual(
            result.status_code, 201, result.data
        )

    def test_06_duplicate_category(self):

        result = self.client.post(
            self.categories,
            {"display_name": "FOOD"},
            format="json"
        )

        self.assertEqual(result.status_code, 400)

    def test_07_create_subcategory(self):

        result = self.client.post(
            self.subcategories,
            {
                "category": self.food.pk,
                "name": "Pizza Restaurant"
            },
            format="json"
        )

        self.assertEqual(
            result.status_code, 201, result.data
        )

    def test_08_duplicate_subcategory(self):

        result = self.client.post(
            self.subcategories,
            {
                "category": self.food.pk,
                "name": "restaurant"
            },
            format="json"
        )

        self.assertEqual(result.status_code, 400)

    def test_09_rename_preserves_code(self):

        result = self.client.patch(
            self.food_url,
            {
                "display_name": "Dining Services",
                "code": "Changed"
            },
            format="json"
        )

        self.assertEqual(result.status_code, 200)

        self.food.refresh_from_db()

        self.assertEqual(self.food.code, "Food")

        self.assertEqual(
            self.food.display_name,
            "Dining Services"
        )

    def test_10_disable_category(self):

        result = self.client.patch(
            self.food_url,
            {"is_active": False},
            format="json"
        )

        self.assertEqual(result.status_code, 200)

        public = self.client.get(self.public)

        codes = [
            item["code"]
            for item in public.data["categories"]
        ]

        self.assertNotIn("Food", codes)

    def test_11_disable_subcategory(self):

        result = self.client.patch(
            self.restaurant_url,
            {"is_active": False},
            format="json"
        )

        self.assertEqual(result.status_code, 200)

        public = self.client.get(self.public)

        ids = [
            sub["id"]
            for item in public.data["categories"]
            for sub in item["subcategories"]
        ]

        self.assertNotIn(self.restaurant.pk, ids)

    def test_12_delete_blocked(self):

        result = self.client.delete(self.food_url)

        self.assertEqual(result.status_code, 405)

    def test_13_parent_change_blocked(self):

        healthcare = BusinessCategory.objects.get(
            code="Healthcare"
        )

        result = self.client.patch(
            self.restaurant_url,
            {"category": healthcare.pk},
            format="json"
        )

        self.assertEqual(result.status_code, 400)

    def test_14_display_order(self):

        result = self.client.patch(
            self.food_url,
            {"display_order": 50},
            format="json"
        )

        self.assertEqual(result.status_code, 200)

        self.food.refresh_from_db()

        self.assertEqual(self.food.display_order, 50)

    def test_15_rename_subcategory(self):

        result = self.client.patch(
            self.restaurant_url,
            {"name": "Dining Restaurant"},
            format="json"
        )

        self.assertEqual(result.status_code, 200)

        self.restaurant.refresh_from_db()

        self.assertEqual(
            self.restaurant.name,
            "Dining Restaurant"
        )
