
from django.test import TestCase
from rest_framework.test import APIClient

from .models import User, Business, AccountAuditLog


class AccountManagementTests(TestCase):

    def setUp(self):

        self.client = APIClient()

        self.admin = User.objects.create(
            email="admin@example.test",
            name="Test Administrator",
            role="admin",
            is_staff=True,
            is_superuser=True,
            is_active=True
        )

        self.owner = User.objects.create(
            email="owner@example.test",
            name="Test Business Owner",
            phone="9000000000",
            district="Palamu",
            role="business",
            business_name="Demo Store",
            is_active=True
        )

        self.business = Business.objects.create(
            owner=self.owner,
            business_name="Demo Store",
            category="Businesses",
            district="Palamu",
            town="Demo Town",
            pincode="822101",
            phone="9000000000",
            address="Fictional test address",
            description="Automated test listing.",
            status="approved"
        )


    def perform_action(self, account, action):

        account.refresh_from_db()

        return self.client.patch(
            f"/api/admin/accounts/{account.pk}/action/",
            {
                "action": action,
                "reason": "Automated account management test",
                "expected_updated_at": (
                    account.updated_at.isoformat()
                ),
            },
            format="json"
        )


    # ==========================================
    # TEST NON-ADMIN PERMISSIONS
    # ==========================================

    def test_non_admin_is_denied(self):

        self.client.force_authenticate(
            user=self.owner
        )

        response = self.client.get(
            "/api/admin/accounts/"
        )

        self.assertEqual(response.status_code, 403)


    # ==========================================
    # TEST ACCOUNT SUSPENSION
    # ==========================================

    def test_suspend_owner(self):

        self.client.force_authenticate(
            user=self.admin
        )

        response = self.perform_action(
            self.owner,
            "suspend"
        )

        self.assertEqual(response.status_code, 200)

        self.owner.refresh_from_db()
        self.business.refresh_from_db()

        self.assertFalse(self.owner.is_active)

        self.assertEqual(
            self.business.status,
            "pending"
        )

        self.assertTrue(
            AccountAuditLog.objects.filter(
                target=self.owner,
                action="suspend"
            ).exists()
        )

        self.client.force_authenticate(user=None)

        public = self.client.get(
            "/api/businesses/public/"
        )

        self.assertEqual(public.status_code, 200)

        self.assertNotIn(
            self.business.pk,
            [item["id"] for item in public.data]
        )


    # ==========================================
    # TEST ACCOUNT REACTIVATION
    # ==========================================

    def test_reactivation(self):

        self.client.force_authenticate(
            user=self.admin
        )

        self.perform_action(
            self.owner,
            "suspend"
        )

        response = self.perform_action(
            self.owner,
            "reactivate"
        )

        self.assertEqual(response.status_code, 200)

        self.owner.refresh_from_db()
        self.business.refresh_from_db()

        self.assertTrue(self.owner.is_active)

        self.assertEqual(
            self.business.status,
            "pending"
        )


    # ==========================================
    # TEST ADMIN ACCOUNT PROTECTION
    # ==========================================

    def test_admin_account_is_protected(self):

        self.client.force_authenticate(
            user=self.admin
        )

        response = self.perform_action(
            self.admin,
            "suspend"
        )

        self.assertEqual(response.status_code, 404)


    # ==========================================
    # TEST ACCOUNT VERIFICATION
    # ==========================================

    def test_account_verification(self):

        self.client.force_authenticate(
            user=self.admin
        )

        response = self.perform_action(
            self.owner,
            "verify"
        )

        self.assertEqual(response.status_code, 200)

        self.owner.refresh_from_db()

        self.assertTrue(self.owner.is_verified)

        self.assertEqual(
            AccountAuditLog.objects.filter(
                target=self.owner,
                action="verify"
            ).count(),
            1
        )


    # ==========================================
    # TEST REMOVE VERIFICATION
    # ==========================================

    def test_remove_verification(self):

        self.client.force_authenticate(
            user=self.admin
        )

        self.perform_action(
            self.owner,
            "verify"
        )

        response = self.perform_action(
            self.owner,
            "unverify"
        )

        self.assertEqual(response.status_code, 200)

        self.owner.refresh_from_db()

        self.assertFalse(self.owner.is_verified)


    # ==========================================
    # TEST AUDIT LOG API
    # ==========================================

    def test_audit_logs(self):

        self.client.force_authenticate(
            user=self.admin
        )

        self.perform_action(
            self.owner,
            "verify"
        )

        response = self.client.get(
            "/api/admin/accounts/logs/"
        )

        self.assertEqual(response.status_code, 200)

        self.assertEqual(response.data["count"], 1)


    # ==========================================
    # TEST ACCOUNT STATISTICS
    # ==========================================

    def test_account_statistics(self):

        self.client.force_authenticate(
            user=self.admin
        )

        response = self.client.get(
            "/api/admin/accounts/stats/"
        )

        self.assertEqual(response.status_code, 200)

        self.assertEqual(response.data["total"], 1)

        self.assertEqual(response.data["active"], 1)
