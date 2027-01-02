from rest_framework.test import APITestCase

from .models import (
    BusinessPlan,
    BusinessPlanHistory,
    BusinessCategory,
    User,
)


class PricingTests(APITestCase):

    URL = "/api/admin/business-plans/"

    @classmethod
    def setUpTestData(cls):

        cls.admin = User.objects.create(
            email="pricing-admin@example.test",
            name="Pricing Admin",
            role="admin",
            is_staff=True,
            is_active=True
        )

        cls.owner = User.objects.create(
            email="pricing-owner@example.test",
            name="Pricing Owner",
            role="business",
            is_staff=False,
            is_active=True
        )

        cls.food = BusinessCategory.objects.get(
            code="Food"
        )

    def setUp(self):

        self.client.force_authenticate(
            user=self.admin
        )

    def payload(self, **extra):

        data = {
            "name": "Premium",
            "code": "premium",
            "registration_price": "999.00",
            "renewal_price": "799.00",
            "billing_cycle": "yearly",
            "allow_festival_discounts": True,
        }

        data.update(extra)

        return data

    def create(self, **extra):

        response = self.client.post(
            self.URL,
            self.payload(**extra),
            format="json"
        )

        self.assertEqual(
            response.status_code,
            201,
            response.data
        )

        return response.data

    def edit(self, plan, **extra):

        return self.client.patch(
            self.URL + str(plan["id"]) + "/",
            {
                "expected_updated_at": plan["updated_at"],
                **extra,
            },
            format="json"
        )

    def test_anonymous_denied(self):

        self.client.force_authenticate(user=None)

        response = self.client.get(self.URL)

        self.assertIn(
            response.status_code,
            [401, 403]
        )

    def test_owner_denied(self):

        self.client.force_authenticate(user=self.owner)

        self.assertEqual(
            self.client.get(self.URL).status_code,
            403
        )

        response = self.client.post(
            self.URL,
            self.payload(),
            format="json"
        )

        self.assertEqual(response.status_code, 403)

    def test_admin_create(self):

        plan = self.create()

        self.assertEqual(plan["name"], "Premium")

        self.assertFalse(plan["is_active"])

        self.assertEqual(
            BusinessPlan.objects.get().created_by,
            self.admin
        )

    def test_admin_list(self):

        self.create()

        result = self.client.get(self.URL)

        self.assertEqual(result.status_code, 200)

        self.assertEqual(len(result.data), 1)

        self.assertIn(
            "no-store",
            result["Cache-Control"]
        )

    def test_options(self):

        result = self.client.get(
            self.URL + "options/"
        )

        self.assertEqual(result.status_code, 200)

        self.assertEqual(
            len(result.data["districts"]),
            24
        )

        self.assertEqual(
            len(result.data["billing_cycles"]),
            5
        )

    def test_district_category(self):

        plan = self.create(
            district="Palamu",
            category=self.food.pk
        )

        self.assertEqual(plan["district"], "Palamu")

        self.assertEqual(
            plan["category"],
            self.food.pk
        )

    def test_invalid_values(self):

        cases = [
            {"registration_price": "-1.00"},
            {"renewal_price": "-5.00"},
            {"district": "InvalidDistrict"},
            {"trial_days": 366},
            {"max_images": 101},
            {"display_order": 1001},
            {"billing_cycle": "invalid"},
            {"name": "   "},
            {"analytics_level": "invalid"},
        ]

        for invalid in cases:

            with self.subTest(invalid=invalid):

                result = self.client.post(
                    self.URL,
                    self.payload(**invalid),
                    format="json"
                )

                self.assertEqual(
                    result.status_code,
                    400,
                    result.data
                )

    def test_lifetime_renewal_rejected(self):

        result = self.client.post(
            self.URL,
            self.payload(
                billing_cycle="lifetime",
                renewal_price="100.00"
            ),
            format="json"
        )

        self.assertEqual(result.status_code, 400)

    def test_duplicate_code(self):

        self.create()

        result = self.client.post(
            self.URL,
            self.payload(code="PREMIUM"),
            format="json"
        )

        self.assertEqual(result.status_code, 400)

    def test_free_plan(self):

        plan = self.create(
            registration_price="0.00",
            renewal_price="0.00"
        )

        self.assertTrue(plan["is_free"])

    def test_activation(self):

        plan = self.create()

        result = self.edit(plan, is_active=True)

        self.assertEqual(result.status_code, 200)

        self.assertTrue(result.data["is_active"])

        self.assertEqual(
            BusinessPlanHistory.objects.first().action,
            "activated"
        )

    def test_deactivation(self):

        plan = self.create(is_active=True)

        result = self.edit(plan, is_active=False)

        self.assertEqual(result.status_code, 200)

        self.assertFalse(result.data["is_active"])

    def test_price_history(self):

        plan = self.create()

        result = self.edit(
            plan,
            registration_price="1499.00"
        )

        self.assertEqual(result.status_code, 200)

        history = BusinessPlanHistory.objects.first()

        self.assertEqual(
            history.previous_data["registration_price"],
            "999.00"
        )

        self.assertEqual(
            history.current_data["registration_price"],
            "1499.00"
        )

        self.assertEqual(
            BusinessPlanHistory.objects.count(),
            2
        )

    def test_history_endpoint(self):

        plan = self.create()

        response = self.client.get(
            self.URL + str(plan["id"]) + "/history/"
        )

        self.assertEqual(response.status_code, 200)

        self.assertEqual(
            response.data[0]["action"],
            "created"
        )

    def test_discount_preview(self):

        plan = self.create()

        url = (
            self.URL
            + str(plan["id"])
            + "/discount-preview/"
        )

        for percentage, expected in [
            (0, "999.00"),
            (50, "499.50"),
            (70, "299.70"),
            (100, "0.00"),
        ]:

            result = self.client.post(
                url,
                {"percentage": percentage},
                format="json"
            )

            self.assertEqual(
                result.status_code,
                200
            )

            self.assertEqual(
                result.data["final_price"],
                expected
            )

    def test_invalid_discount(self):

        plan = self.create()

        result = self.client.post(
            self.URL + str(plan["id"]) + "/discount-preview/",
            {"percentage": 101},
            format="json"
        )

        self.assertEqual(result.status_code, 400)

    def test_disabled_discount(self):

        plan = self.create(
            allow_festival_discounts=False
        )

        result = self.client.post(
            self.URL + str(plan["id"]) + "/discount-preview/",
            {"percentage": 70},
            format="json"
        )

        self.assertEqual(result.status_code, 400)

    def test_delete_blocked(self):

        plan = self.create()

        result = self.client.delete(
            self.URL + str(plan["id"]) + "/"
        )

        self.assertEqual(result.status_code, 405)

        self.assertTrue(
            BusinessPlan.objects.filter(
                pk=plan["id"]
            ).exists()
        )

    def test_stale_update_blocked(self):

        plan = self.create()

        first = self.edit(
            plan,
            registration_price="1299.00"
        )

        self.assertEqual(first.status_code, 200)

        stale = self.edit(
            plan,
            registration_price="1599.00"
        )

        self.assertEqual(stale.status_code, 400)

        current = BusinessPlan.objects.get()

        self.assertEqual(
            str(current.registration_price),
            "1299.00"
        )

    def test_plan_code_immutable(self):

        plan = self.create()

        result = self.edit(
            plan,
            code="different-plan"
        )

        self.assertEqual(result.status_code, 400)
