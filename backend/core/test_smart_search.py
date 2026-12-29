from django.test import TestCase
from rest_framework.test import APIClient
from .models import Business, User, BusinessReview
from .smart_search import parse_search


class SmartSearchTests(TestCase):

    @classmethod
    def setUpTestData(cls):
        owner = User.objects.create(
            email="smart-owner@example.test",
            name="Search Owner",
            role="business",
            is_active=True,
        )

        reviewer = User.objects.create(
            email="smart-reviewer@example.test",
            name="Reviewer",
            role="user",
            is_active=True,
        )

        def listing(name, town, locality, **extra):
            return Business.objects.create(
                owner=owner,
                business_name=name,
                category="Healthcare",
                district=extra.pop("district", "Palamu"),
                town=town,
                locality=locality,
                pincode="822101",
                phone="9000000001",
                address=extra.pop("address", "Demo address"),
                description="Sample healthcare listing.",
                status="approved",
                **extra
            )

        cls.first = listing(
            "Sample Hospital A", "Medininagar", "Redma",
            street="Private Test Road",
        )

        cls.second = listing(
            "Sample Hospital B", "Daltonganj", "Redma",
            landmark="Demo Junction",
            show_public_address=True,
        )

        listing(
            "Sample Hospital C", "Ranchi", "Redma",
            district="Ranchi",
        )

        BusinessReview.objects.create(
            business=cls.first,
            user=reviewer,
            rating=4,
            status="approved",
        )

        BusinessReview.objects.create(
            business=cls.second,
            user=reviewer,
            rating=5,
            status="approved",
        )

    def search(self, query, **params):
        response = APIClient().get(
            "/api/businesses/public/",
            {"search": query, "page": 1, **params}
        )
        self.assertEqual(response.status_code, 200)
        return response.json()

    def test_location_detection(self):
        intent = parse_search(
            "Best hospital in Redma Daltonganj"
        )

        self.assertEqual(intent["district"], "Palamu")
        self.assertEqual(intent["city"], "Daltonganj")
        self.assertEqual(intent["place"], "redma")
        self.assertTrue(intent["ranked"])

    def test_aliases_and_ranking(self):
        data = self.search(
            "Best hospital in Daltonganj",
            district="Ranchi",
        )

        self.assertEqual(data["count"], 2)
        self.assertEqual(
            data["results"][0]["id"], self.second.id
        )

    def test_locality(self):
        data = self.search(
            "hospital in Redma",
            district="Palamu",
        )
        self.assertEqual(data["count"], 1)
        self.assertEqual(
            [item["id"] for item in data["results"]],
            [self.second.id],
        )

    def test_landmark(self):
        data = self.search("hospital in Demo Junction")
        self.assertEqual(data["count"], 1)

    def test_private_address_protection(self):
        data = self.search("hospital in Private Test Road")
        self.assertEqual(data["count"], 0)

    def test_pincode(self):
        data = self.search("hospital 822101")
        self.assertEqual(data["count"], 1)


    def test_hindi_search(self):
        data = self.search(
            "\u0921\u093e\u0932\u094d\u091f\u0928\u0917\u0902\u091c \u092e\u0947\u0902 \u0905\u0938\u094d\u092a\u0924\u093e\u0932"
        )
        self.assertEqual(data["count"], 2)
        self.assertEqual(data["search_context"]["district"], "Palamu")

    def test_hindi_ranked_search(self):
        data = self.search(
            "\u0921\u093e\u0932\u094d\u091f\u0928\u0917\u0902\u091c \u092e\u0947\u0902 \u0938\u092c\u0938\u0947 \u0905\u091a\u094d\u091b\u093e \u0905\u0938\u094d\u092a\u0924\u093e\u0932"
        )
        self.assertEqual(data["count"], 2)
        self.assertEqual(data["results"][0]["id"], self.second.id)

    def test_common_spelling_correction(self):
        data = self.search("hosptal in daltonganj")
        self.assertEqual(data["count"], 2)

    def test_mixed_language_locality(self):
        data = self.search(
            "Redma \u092e\u0947\u0902 hospital",
            district="Palamu",
        )
        self.assertEqual(data["count"], 1)
        self.assertEqual(data["results"][0]["id"], self.second.id)

    def test_hindi_business_name(self):
        self.second.business_name = (
            "\u0909\u0926\u093e\u0939\u0930\u0923 \u0905\u0938\u094d\u092a\u0924\u093e\u0932"
        )
        self.second.save(update_fields=["business_name"])

        data = self.search("hospital in Daltonganj")

        self.assertIn(
            self.second.id,
            [item["id"] for item in data["results"]]
        )

    def test_hindi_search_privacy(self):
        data = self.search(
            "Private Test Road \u092e\u0947\u0902 \u0905\u0938\u094d\u092a\u0924\u093e\u0932"
        )
        self.assertEqual(data["count"], 0)

    def test_explicit_statewide_search(self):
        data = self.search(
            "hospital in Jharkhand",
            district="Palamu",
        )

        self.assertEqual(data["count"], 3)
        self.assertTrue(data["search_context"]["statewide"])

    def test_district_takes_priority_over_state(self):
        data = self.search(
            "hospital in Palamu Jharkhand",
        )

        self.assertEqual(data["count"], 2)
        self.assertEqual(data["search_context"]["district"], "Palamu")
