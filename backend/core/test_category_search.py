from django.test import TestCase

from rest_framework.test import APIClient

from .models import (
    User,
    Business,
    BusinessCategory,
    BusinessSubcategory,
)


class CategorySearchTests(TestCase):

    @classmethod
    def setUpTestData(cls):

        cls.owner = User.objects.create(
            name="Category Search Owner",
            email="category-search@example.test",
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

        cls.fastfood = BusinessSubcategory.objects.get(
            category=cls.food,
            name="Fast Food"
        )

        cls.family = BusinessSubcategory.objects.get(
            category=cls.food,
            name="Family Dining"
        )

        def listing(name, district, town, status="approved"):

            return Business.objects.create(
                owner=cls.owner,
                business_name=name,
                category="Food",
                district=district,
                town=town,
                pincode="822101",
                phone="9000000001",
                address="Private Demo Address",
                locality="Hiddenlocality",
                show_public_address=False,
                description="A sample local business.",
                status=status,
            )

        cls.first = listing(
            "Demo Cedar",
            "Palamu",
            "Daltonganj"
        )

        cls.first.subcategories.set([
            cls.restaurant,
            cls.fastfood,
            cls.family,
        ])

        cls.second = listing(
            "Demo Maple",
            "Ranchi",
            "Ranchi"
        )

        cls.second.subcategories.add(
            cls.restaurant
        )

        cls.pending = listing(
            "Demo Pending",
            "Palamu",
            "Daltonganj",
            "pending"
        )

        cls.pending.subcategories.add(
            cls.restaurant
        )

        cls.legacy = listing(
            "Legacy Cedar Store",
            "Palamu",
            "Daltonganj"
        )

    def search(self, query):

        result = APIClient().get(
            "/api/businesses/public/",
            {
                "search": query,
                "page": 1
            }
        )

        self.assertEqual(
            result.status_code,
            200,
            result.content
        )

        return result.json()

    def ids(self, query):

        return [
            item["id"]
            for item in self.search(query)["results"]
        ]

    def test_01_restaurant_search(self):

        self.assertIn(
            self.first.pk,
            self.ids("restaurant in Daltonganj")
        )

    def test_02_restaurant_alias(self):

        self.assertIn(
            self.first.pk,
            self.ids("restro in Palamu")
        )

    def test_03_fast_food(self):

        self.assertIn(
            self.first.pk,
            self.ids("fast food in Daltonganj")
        )

    def test_04_family_dining(self):

        self.assertIn(
            self.first.pk,
            self.ids("family dining in Palamu")
        )

    def test_05_city_alias(self):

        self.assertIn(
            self.first.pk,
            self.ids("restaurant in Medininagar")
        )

    def test_06_spelling_correction(self):

        self.assertIn(
            self.first.pk,
            self.ids("resturant in Daltonganj")
        )

    def test_07_hindi_search(self):

        query = (
            "\u0921\u093e\u0932\u094d\u091f\u0928"
            "\u0917\u0902\u091c "
            "\u092e\u0947\u0902 "
            "\u0930\u0947\u0938\u094d\u091f\u094b"
            "\u0930\u0947\u0902\u091f"
        )

        self.assertIn(
            self.first.pk,
            self.ids(query)
        )

    def test_08_district_isolation(self):

        results = self.ids("restaurant in Ranchi")

        self.assertIn(self.second.pk, results)

        self.assertNotIn(self.first.pk, results)

    def test_09_pending_hidden(self):

        self.assertNotIn(
            self.pending.pk,
            self.ids("restaurant")
        )

    def test_10_no_duplicate_results(self):

        results = self.ids("food in Palamu")

        self.assertEqual(
            results.count(self.first.pk),
            1
        )

    def test_11_disabled_subcategory(self):

        self.restaurant.is_active = False

        self.restaurant.save()

        self.assertNotIn(
            self.first.pk,
            self.ids("restaurant in Palamu")
        )

    def test_12_disabled_parent_category(self):

        self.food.is_active = False

        self.food.save()

        self.assertNotIn(
            self.first.pk,
            self.ids("restaurant in Palamu")
        )

    def test_13_private_location(self):

        self.assertNotIn(
            self.first.pk,
            self.ids("restaurant in Hiddenlocality")
        )

    def test_14_legacy_business(self):

        self.assertIn(
            self.legacy.pk,
            self.ids("Legacy Cedar Store")
        )

    def test_15_new_admin_subcategory(self):

        new_item = BusinessSubcategory.objects.create(
            category=self.food,
            name="Pizza Corner",
        )

        self.first.subcategories.add(new_item)

        self.assertIn(
            self.first.pk,
            self.ids("pizza in Daltonganj")
        )

    def test_16_renamed_category(self):

        self.food.display_name = "Culinary Services"

        self.food.save()

        self.assertIn(
            self.first.pk,
            self.ids("culinary in Palamu")
        )

    def test_17_ranked_search(self):

        data = self.search(
            "best restaurant in Daltonganj"
        )

        self.assertTrue(
            data["search_context"]["ranked"]
        )

        self.assertEqual(
            data["count"],
            1
        )

    def test_18_statewide_search(self):

        results = self.ids(
            "restaurant in Jharkhand"
        )

        self.assertIn(self.first.pk, results)

        self.assertIn(self.second.pk, results)

        self.assertNotIn(self.pending.pk, results)
