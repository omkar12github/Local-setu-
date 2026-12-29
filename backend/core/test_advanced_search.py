from django.test import TestCase
from rest_framework.test import APIClient

from .models import Business, User


class AdvancedSearchTests(TestCase):

    URL = "/api/businesses/public/"

    @classmethod
    def setUpTestData(cls):

        cls.owner = User.objects.create(
            name="LocalSetu Test Owner",
            email="search-owner@example.com",
            role="business",
            is_active=True,
            is_verified=True
        )

        cls.inactive_owner = User.objects.create(
            name="Inactive Test Owner",
            email="inactive-owner@example.com",
            role="business",
            is_active=False
        )

        records = []

        for i in range(60):

            records.append(
                Business(
                    owner=cls.owner,
                    business_name=f"Local Shop {i:03d}",
                    category="Food" if i % 2 == 0 else "Healthcare",
                    district="Ranchi" if i < 30 else "Palamu",
                    town="Ranchi" if i < 30 else "Medininagar",
                    pincode="834001" if i < 30 else "822101",
                    phone=f"900000{i:04d}",
                    address="Main Market Road",
                    description="Quality local service",
                    status="approved"
                )
            )

        Business.objects.bulk_create(records)

        for index, status in enumerate(["pending", "rejected"]):

            Business.objects.create(
                owner=cls.owner,
                business_name=f"Hidden Business {index}",
                category="Food",
                district="Ranchi",
                town="Ranchi",
                pincode="834001",
                phone=f"910000000{index}",
                address="Test Market",
                description="Hidden listing",
                status=status
            )

        Business.objects.create(
            owner=cls.inactive_owner,
            business_name="Inactive Owner Business",
            category="Food",
            district="Ranchi",
            town="Ranchi",
            pincode="834001",
            phone="9200000000",
            address="Test Market",
            description="Inactive listing",
            status="approved"
        )

    def setUp(self):
        self.client = APIClient()

    def get_results(self, **params):

        params.setdefault("page", 1)

        response = self.client.get(
            self.URL,
            params
        )

        self.assertEqual(
            response.status_code,
            200,
            response.content[:500]
        )

        return response.json()

    def test_01_existing_api_compatibility(self):

        response = self.client.get(self.URL)

        self.assertEqual(response.status_code, 200)
        self.assertIsInstance(response.json(), list)
        self.assertEqual(len(response.json()), 60)

    def test_02_default_pagination(self):

        data = self.get_results()

        self.assertEqual(data["count"], 60)
        self.assertEqual(len(data["results"]), 12)
        self.assertIsNotNone(data["next"])
        self.assertIsNone(data["previous"])

    def test_03_second_page(self):

        first = self.get_results(page=1)
        second = self.get_results(page=2)

        first_ids = {item["id"] for item in first["results"]}
        second_ids = {item["id"] for item in second["results"]}

        self.assertEqual(len(second_ids), 12)
        self.assertFalse(first_ids.intersection(second_ids))
        self.assertIsNotNone(second["previous"])

    def test_04_maximum_page_size(self):

        data = self.get_results(page_size=100)

        self.assertEqual(len(data["results"]), 48)

    def test_05_district_filter(self):

        data = self.get_results(district="Ranchi")

        self.assertEqual(data["count"], 30)

        for item in data["results"]:
            self.assertEqual(item["district"], "Ranchi")

    def test_06_town_filter(self):

        data = self.get_results(town="medininagar")

        self.assertEqual(data["count"], 30)

    def test_07_category_filter(self):

        data = self.get_results(category="Healthcare")

        self.assertEqual(data["count"], 30)

    def test_08_keyword_search(self):

        data = self.get_results(search="LOCAL SHOP")

        self.assertEqual(data["count"], 60)

    def test_09_multiple_keywords(self):

        data = self.get_results(search="Food Ranchi")

        self.assertEqual(data["count"], 15)

    def test_10_combined_filters(self):

        data = self.get_results(
            district="Palamu",
            category="Food",
            town="Medininagar",
            search="Shop"
        )

        self.assertEqual(data["count"], 15)

    def test_11_empty_results(self):

        data = self.get_results(
            search="NotExistingBusinessXYZ"
        )

        self.assertEqual(data["count"], 0)
        self.assertEqual(data["results"], [])

    def test_12_alphabetical_sort(self):

        data = self.get_results(sort="name")

        self.assertEqual(
            data["results"][0]["business_name"],
            "Local Shop 000"
        )

    def test_13_filter_metadata(self):

        data = self.get_results(
            district="Ranchi",
            include_filters=1
        )

        self.assertEqual(
            data["filters"]["towns"],
            ["Ranchi"]
        )

        self.assertEqual(
            set(data["filters"]["categories"]),
            {"Food", "Healthcare"}
        )

    def test_14_unapproved_business_hidden(self):

        data = self.get_results(search="Hidden Business")

        self.assertEqual(data["count"], 0)

    def test_15_inactive_owner_hidden(self):

        data = self.get_results(search="Inactive Owner")

        self.assertEqual(data["count"], 0)

    def test_16_search_length_limit(self):

        response = self.client.get(
            self.URL,
            {"search": "a" * 151}
        )

        self.assertEqual(response.status_code, 400)

    def test_17_keyword_limit(self):

        response = self.client.get(
            self.URL,
            {"search": "one two three four five six seven eight nine ten eleven"}
        )

        self.assertEqual(response.status_code, 400)

    def test_18_last_page(self):

        data = self.get_results(page=5)

        self.assertEqual(len(data["results"]), 12)
        self.assertIsNone(data["next"])

    def test_19_invalid_page(self):

        response = self.client.get(
            self.URL,
            {"page": 999}
        )

        self.assertEqual(response.status_code, 404)

    def test_20_description_search(self):

        data = self.get_results(
            search="Quality service"
        )

        self.assertEqual(data["count"], 60)

    def test_filter_options_do_not_join_reviews(self):
        from django.db import connection
        from django.test.utils import CaptureQueriesContext
        from .models import BusinessReview

        with CaptureQueriesContext(connection) as queries:
            data = self.get_results(district="Ranchi", include_filters="1")
        self.assertEqual(data["filters"]["categories"], ["Food", "Healthcare"])
        self.assertEqual(data["filters"]["towns"], ["Ranchi"])
        options = [q["sql"] for q in queries if "SELECT DISTINCT " in q["sql"].upper()]
        self.assertEqual(len(options), 2)
        for sql in options:
            self.assertNotIn(BusinessReview._meta.db_table, sql)
