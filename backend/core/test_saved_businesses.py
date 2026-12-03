from django.test import TestCase
from django.contrib.auth import get_user_model

from rest_framework.test import APIClient

from .models import Business, SavedBusiness


User = get_user_model()


# ==========================================
# SAVED BUSINESS AUTOMATED TESTS
# ==========================================

class SavedBusinessTests(TestCase):

    def setUp(self):

        self.client = APIClient()

        # ======================================
        # FIRST INDIVIDUAL USER
        # ======================================

        self.user = User.objects.create_user(
            email="saved-user@example.test",
            password=None,
            name="Test Individual User",
            phone="9000000011",
            district="Palamu",
            role="user",
            is_active=True
        )

        # ======================================
        # SECOND INDIVIDUAL USER
        # ======================================

        self.other_user = User.objects.create_user(
            email="other-saved-user@example.test",
            password=None,
            name="Another Individual User",
            phone="9000000012",
            district="Garhwa",
            role="user",
            is_active=True
        )

        # ======================================
        # BUSINESS OWNER
        # ======================================

        self.owner = User.objects.create_user(
            email="saved-owner@example.test",
            password=None,
            name="Test Business Owner",
            phone="9000000013",
            district="Palamu",
            role="business",
            business_name="Demo Store",
            is_active=True
        )

        # ======================================
        # ADMINISTRATOR
        # ======================================

        self.admin = User.objects.create_superuser(
            email="saved-admin@example.test",
            password=None,
            name="Test Administrator"
        )

        # ======================================
        # APPROVED BUSINESS
        # ======================================

        self.business = Business.objects.create(
            owner=self.owner,
            business_name="Demo Book Store",
            category="Businesses",
            district="Palamu",
            town="Demo Town",
            pincode="822101",
            phone="9000000013",
            address="Fictional test address",
            description="Books and stationery.",
            status="approved"
        )

        # ======================================
        # PENDING BUSINESS
        # ======================================

        self.pending_business = Business.objects.create(
            owner=self.owner,
            business_name="Pending Demo Store",
            category="Businesses",
            district="Palamu",
            town="Demo Town",
            pincode="822101",
            phone="9000000013",
            address="Fictional test address",
            description="Pending test business.",
            status="pending"
        )

        # ======================================
        # API ENDPOINTS
        # ======================================

        self.list_url = "/api/saved/"

        self.ids_url = "/api/saved/ids/"

        self.delete_url = (
            f"/api/saved/{self.business.pk}/"
        )

        self.client.force_authenticate(
            user=self.user
        )


    # ==========================================
    # HELPER — SAVE BUSINESS
    # ==========================================

    def save_business(self, business=None):

        if business is None:

            business = self.business

        return self.client.post(
            self.list_url,
            {
                "business_id": business.pk
            },
            format="json"
        )


    # ==========================================
    # TEST 1 — AUTHENTICATION REQUIRED
    # ==========================================

    def test_authentication_required(self):

        self.client.force_authenticate(
            user=None
        )

        response = self.client.get(
            self.list_url
        )

        self.assertEqual(
            response.status_code,
            401
        )

        response = self.client.get(
            self.ids_url
        )

        self.assertEqual(
            response.status_code,
            401
        )

        response = self.save_business()

        self.assertEqual(
            response.status_code,
            401
        )

        response = self.client.delete(
            self.delete_url
        )

        self.assertEqual(
            response.status_code,
            401
        )

        self.assertFalse(
            SavedBusiness.objects.exists()
        )


    # ==========================================
    # TEST 2 — BUSINESS OWNER ACCESS DENIED
    # ==========================================

    def test_business_owner_cannot_save(self):

        self.client.force_authenticate(
            user=self.owner
        )

        response = self.save_business()

        self.assertEqual(
            response.status_code,
            403
        )

        self.assertFalse(
            SavedBusiness.objects.exists()
        )


    # ==========================================
    # TEST 3 — ADMINISTRATOR ACCESS DENIED
    # ==========================================

    def test_admin_cannot_save(self):

        self.client.force_authenticate(
            user=self.admin
        )

        response = self.save_business()

        self.assertEqual(
            response.status_code,
            403
        )

        self.assertFalse(
            SavedBusiness.objects.exists()
        )


    # ==========================================
    # TEST 4 — SAVE APPROVED BUSINESS
    # ==========================================

    def test_save_approved_business(self):

        response = self.save_business()

        self.assertEqual(
            response.status_code,
            201
        )

        self.assertTrue(
            response.data["success"]
        )

        self.assertTrue(
            response.data["created"]
        )

        self.assertEqual(
            response.data["saved_business"]["business_id"],
            self.business.pk
        )

        self.assertTrue(
            SavedBusiness.objects.filter(
                user=self.user,
                business=self.business
            ).exists()
        )


    # ==========================================
    # TEST 5 — PREVENT DUPLICATE RECORDS
    # ==========================================

    def test_duplicate_saved_business(self):

        first = self.save_business()

        self.assertEqual(
            first.status_code,
            201
        )

        second = self.save_business()

        self.assertEqual(
            second.status_code,
            200
        )

        self.assertFalse(
            second.data["created"]
        )

        self.assertEqual(
            SavedBusiness.objects.filter(
                user=self.user,
                business=self.business
            ).count(),
            1
        )


    # ==========================================
    # TEST 6 — PENDING BUSINESS CANNOT BE SAVED
    # ==========================================

    def test_pending_business_cannot_be_saved(self):

        response = self.save_business(
            self.pending_business
        )

        self.assertEqual(
            response.status_code,
            400
        )

        self.assertFalse(
            SavedBusiness.objects.filter(
                user=self.user,
                business=self.pending_business
            ).exists()
        )


    # ==========================================
    # TEST 7 — INVALID BUSINESS ID
    # ==========================================

    def test_invalid_business_id(self):

        response = self.client.post(
            self.list_url,
            {
                "business_id": 0
            },
            format="json"
        )

        self.assertEqual(
            response.status_code,
            400
        )

        response = self.client.post(
            self.list_url,
            {
                "business_id": 999999999
            },
            format="json"
        )

        self.assertEqual(
            response.status_code,
            400
        )


    # ==========================================
    # TEST 8 — RETRIEVE SAVED BUSINESSES
    # ==========================================

    def test_get_saved_businesses(self):

        SavedBusiness.objects.create(
            user=self.user,
            business=self.business
        )

        response = self.client.get(
            self.list_url
        )

        self.assertEqual(
            response.status_code,
            200
        )

        self.assertEqual(
            response.data["count"],
            1
        )

        saved = response.data[
            "saved_businesses"
        ][0]

        self.assertEqual(
            saved["business_id"],
            self.business.pk
        )

        self.assertEqual(
            saved["business"]["business_name"],
            self.business.business_name
        )

        self.assertIn(
            "images",
            saved["business"]
        )

        self.assertIn(
            "no-store",
            response["Cache-Control"]
        )


    # ==========================================
    # TEST 9 — RETRIEVE SAVED BUSINESS IDS
    # ==========================================

    def test_get_saved_business_ids(self):

        SavedBusiness.objects.create(
            user=self.user,
            business=self.business
        )

        response = self.client.get(
            self.ids_url
        )

        self.assertEqual(
            response.status_code,
            200
        )

        self.assertEqual(
            response.data["count"],
            1
        )

        self.assertEqual(
            response.data["business_ids"],
            [self.business.pk]
        )


    # ==========================================
    # TEST 10 — REMOVE SAVED BUSINESS
    # ==========================================

    def test_remove_saved_business(self):

        SavedBusiness.objects.create(
            user=self.user,
            business=self.business
        )

        response = self.client.delete(
            self.delete_url
        )

        self.assertEqual(
            response.status_code,
            200
        )

        self.assertTrue(
            response.data["removed"]
        )

        self.assertFalse(
            SavedBusiness.objects.filter(
                user=self.user,
                business=self.business
            ).exists()
        )

        # Repeated deletion should be harmless.

        response = self.client.delete(
            self.delete_url
        )

        self.assertEqual(
            response.status_code,
            200
        )

        self.assertFalse(
            response.data["removed"]
        )


    # ==========================================
    # TEST 11 — ACCOUNT-SPECIFIC DATA PROTECTION
    # ==========================================

    def test_saved_business_account_isolation(self):

        SavedBusiness.objects.create(
            user=self.other_user,
            business=self.business
        )

        # First user cannot see another user's records.

        response = self.client.get(
            self.list_url
        )

        self.assertEqual(
            response.status_code,
            200
        )

        self.assertEqual(
            response.data["count"],
            0
        )

        response = self.client.get(
            self.ids_url
        )

        self.assertEqual(
            response.data["business_ids"],
            []
        )

        # First user cannot remove another user's record.

        response = self.client.delete(
            self.delete_url
        )

        self.assertEqual(
            response.status_code,
            200
        )

        self.assertFalse(
            response.data["removed"]
        )

        self.assertTrue(
            SavedBusiness.objects.filter(
                user=self.other_user,
                business=self.business
            ).exists()
        )

        # Both users can save the same business independently.

        response = self.save_business()

        self.assertEqual(
            response.status_code,
            201
        )

        self.assertEqual(
            SavedBusiness.objects.filter(
                business=self.business
            ).count(),
            2
        )


    # ==========================================
    # TEST 12 — UNAVAILABLE BUSINESSES HIDDEN
    # ==========================================

    def test_unavailable_saved_business_hidden(self):

        SavedBusiness.objects.create(
            user=self.user,
            business=self.business
        )

        # Pending and rejected businesses must be hidden.

        for business_status in [
            "pending",
            "rejected"
        ]:

            with self.subTest(
                status=business_status
            ):

                Business.objects.filter(
                    pk=self.business.pk
                ).update(
                    status=business_status
                )

                response = self.client.get(
                    self.list_url
                )

                self.assertEqual(
                    response.status_code,
                    200
                )

                self.assertEqual(
                    response.data["count"],
                    0
                )

                response = self.client.get(
                    self.ids_url
                )

                self.assertEqual(
                    response.data["business_ids"],
                    []
                )

        # Restore approved status.

        Business.objects.filter(
            pk=self.business.pk
        ).update(
            status="approved"
        )

        response = self.client.get(
            self.list_url
        )

        self.assertEqual(
            response.data["count"],
            1
        )

        # Suspend the business owner.

        User.objects.filter(
            pk=self.owner.pk
        ).update(
            is_active=False
        )

        response = self.client.get(
            self.list_url
        )

        self.assertEqual(
            response.data["count"],
            0
        )

        response = self.client.get(
            self.ids_url
        )

        self.assertEqual(
            response.data["business_ids"],
            []
        )

        # Suspended owner's business cannot be saved.

        response = self.save_business()

        self.assertEqual(
            response.status_code,
            400
        )

        # Keep the original saved record.

        self.assertTrue(
            SavedBusiness.objects.filter(
                user=self.user,
                business=self.business
            ).exists()
        )

        # Reactivate owner and verify saved business returns.

        User.objects.filter(
            pk=self.owner.pk
        ).update(
            is_active=True
        )

        response = self.client.get(
            self.list_url
        )

        self.assertEqual(
            response.data["count"],
            1
        )