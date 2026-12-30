from django.test import TestCase
from rest_framework.test import APIClient

from .models import Business, BusinessCategory, User


class BusinessCategoryFilterTests(TestCase):

    URL = "/api/businesses/public/"

    @classmethod
    def setUpTestData(cls):
        owner = User.objects.create(
            name="Category Filter Owner",
            email="category-filter@example.com",
            role="business",
            is_active=True,
            is_verified=True,
        )

        cls.food = BusinessCategory.objects.get(code="Food")

        cls.restaurant = cls.food.subcategories.get(
            name="Restaurant"
        )

        cls.cafe = cls.food.subcategories.get(name="Cafe")

        def create(name, status="approved"):
            return Business.objects.create(
                owner=owner,
                business_name=name,
                category="Food",
                district="Palamu",
                town="Daltonganj",
                pincode="822101",
                phone="9000000001",
                address="Demo Road",
                description="Local dining services",
                status=status,
            )

        cls.first = create("Demo Restaurant")
        cls.first.subcategories.add(cls.restaurant, cls.cafe)

        cls.second = create("Demo Cafe")
        cls.second.subcategories.add(cls.cafe)

        cls.legacy = create("Legacy Food Store")

        cls.pending = create("Pending Restaurant", "pending")
        cls.pending.subcategories.add(cls.restaurant)

    def query(self, **params):
        return APIClient().get(self.URL, {"page": 1, **params})

    def test_public_subcategory_badges(self):
        response = self.query(category="Food")
        self.assertEqual(response.status_code, 200)

        row = next(
            item for item in response.data["results"]
            if item["id"] == self.first.pk
        )

        self.assertEqual(
            {item["name"] for item in row["subcategories"]},
            {"Restaurant", "Cafe"},
        )

    def test_public_badges_only_expose_id_and_name(self):
        response = self.query(category="Food")

        row = next(
            item for item in response.data["results"]
            if item["id"] == self.first.pk
        )

        for item in row["subcategories"]:
            self.assertEqual(set(item), {"id", "name"})

    def test_legacy_business_empty_badges(self):
        response = self.query(category="Food")

        row = next(
            item for item in response.data["results"]
            if item["id"] == self.legacy.pk
        )

        self.assertEqual(row["subcategories"], [])

    def test_inactive_badges_hidden(self):
        self.restaurant.is_active = False
        self.restaurant.save(update_fields=["is_active"])

        response = self.query(category="Food")

        row = next(
            item for item in response.data["results"]
            if item["id"] == self.first.pk
        )

        self.assertEqual(
            [item["name"] for item in row["subcategories"]],
            ["Cafe"],
        )

    def test_inactive_parent_badges_hidden(self):
        self.food.is_active = False
        self.food.save(update_fields=["is_active"])

        response = self.query(category="Food")

        for row in response.data["results"]:
            self.assertEqual(row["subcategories"], [])

    def test_details_subcategory_badges(self):
        response = self.client.get(
            f"{self.URL}{self.first.pk}/"
        )

        self.assertEqual(response.status_code, 200)

        data = response.json()

        self.assertEqual(
            len(data["business"]["subcategories"]), 2
        )

        self.assertTrue(data["related"])

        for row in data["related"]:
            self.assertIn("subcategories", row)

    def test_badges_do_not_create_extra_queries(self):
        from .public_business import (
            PublicBusinessSerializer,
            public_businesses,
        )

        businesses = list(public_businesses())

        with self.assertNumQueries(0):
            data = PublicBusinessSerializer(
                businesses, many=True
            ).data

        self.assertTrue(data)

    def test_main_category_preserves_legacy(self):
        response = self.query(category="Food")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["count"], 3)

    def test_restaurant_filter(self):
        response = self.query(
            category="Food",
            subcategory=self.restaurant.pk,
        )
        self.assertEqual(response.data["count"], 1)
        self.assertEqual(
            response.data["results"][0]["id"], self.first.pk
        )

    def test_multiple_subcategory_membership(self):
        response = self.query(subcategory=self.cafe.pk)
        self.assertEqual(response.data["count"], 2)

    def test_wrong_parent(self):
        response = self.query(
            category="Healthcare",
            subcategory=self.restaurant.pk,
        )
        self.assertEqual(response.data["count"], 0)

    def test_combined_location_filters(self):
        response = self.query(
            district="Palamu",
            town="Daltonganj",
            category="Food",
            subcategory=self.restaurant.pk,
        )
        self.assertEqual(response.data["count"], 1)

    def test_wrong_district(self):
        response = self.query(
            district="Ranchi",
            subcategory=self.restaurant.pk,
        )
        self.assertEqual(response.data["count"], 0)

    def test_inactive_subcategory(self):
        self.restaurant.is_active = False
        self.restaurant.save(update_fields=["is_active"])
        response = self.query(subcategory=self.restaurant.pk)
        self.assertEqual(response.data["count"], 0)

    def test_inactive_parent(self):
        self.food.is_active = False
        self.food.save(update_fields=["is_active"])
        response = self.query(subcategory=self.restaurant.pk)
        self.assertEqual(response.data["count"], 0)

    def test_invalid_subcategory(self):
        for value in ("abc", "-1", "0", "1.5", "9" * 30):
            with self.subTest(value=value):
                response = self.query(subcategory=value)
                self.assertEqual(response.status_code, 400)

    def test_unknown_subcategory(self):
        response = self.query(subcategory=99999999)
        self.assertEqual(response.data["count"], 0)

    def test_keyword_and_subcategory(self):
        response = self.query(
            search="Demo",
            category="Food",
            subcategory=self.restaurant.pk,
        )
        self.assertEqual(response.data["count"], 1)

    def test_no_duplicate_businesses(self):
        response = self.query(category="Food")
        ids = [item["id"] for item in response.data["results"]]
        self.assertEqual(len(ids), len(set(ids)))
