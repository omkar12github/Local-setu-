from django.contrib.auth import get_user_model
from django.test import TestCase
from django.urls import reverse

from rest_framework.test import APIClient

from .models import (
    Business,
    BusinessReview,
    ReviewReply,
    ReviewReport,
)


User = get_user_model()


class ReviewAPITests(TestCase):

    # ======================================
    # CREATE TEST DATABASE RECORDS
    # ======================================

    @classmethod
    def setUpTestData(cls):

        cls.user = User.objects.create_user(
            email="reviewer@example.com",
            name="Test Reviewer",
            role="user",
        )

        cls.other_user = User.objects.create_user(
            email="other@example.com",
            name="Other Reviewer",
            role="user",
        )

        cls.owner = User.objects.create_user(
            email="owner@example.com",
            name="Business Owner",
            role="business",
        )

        cls.other_owner = User.objects.create_user(
            email="otherowner@example.com",
            name="Other Owner",
            role="business",
        )

        cls.admin = User.objects.create_superuser(
            email="admin@example.com",
            name="Test Administrator",
        )

        cls.inactive_user = User.objects.create_user(
            email="inactive@example.com",
            name="Inactive User",
            role="user",
            is_active=False,
        )

        cls.business = Business.objects.create(
            owner=cls.owner,
            business_name="Test Restaurant",
            category="Food",
            district="Palamu",
            town="Medininagar",
            pincode="822101",
            phone="9876543210",
            address="Test Address",
            description="Test Business",
            status="approved",
        )

        cls.pending_business = Business.objects.create(
            owner=cls.owner,
            business_name="Pending Restaurant",
            category="Food",
            district="Palamu",
            town="Medininagar",
            pincode="822101",
            phone="9876543211",
            address="Test Address",
            description="Pending Business",
            status="pending",
        )

    def setUp(self):

        self.client = APIClient()

    # ======================================
    # HELPER FUNCTIONS
    # ======================================

    def login_as(self, user):

        self.client.force_authenticate(
            user=user
        )

    def create_review(
        self,
        user=None,
        rating=5,
        review_status="approved",
    ):

        return BusinessReview.objects.create(
            business=self.business,
            user=user or self.user,
            rating=rating,
            comment="Excellent service",
            status=review_status,
        )

    def create_reply(
        self,
        review,
        reply_status="approved",
    ):

        return ReviewReply.objects.create(
            review=review,
            owner=self.owner,
            reply="Thank you for your feedback.",
            status=reply_status,
        )

    def create_report(self, review):

        return ReviewReport.objects.create(
            review=review,
            reporter=self.other_user,
            reason=ReviewReport.Reason.SPAM,
            description="Possible promotional content.",
        )

    # ======================================
    # TEST 01 - GUEST CANNOT CREATE REVIEW
    # ======================================

    def test_guest_cannot_create_review(self):

        url = reverse(
            "business-review-create",
            args=[self.business.pk],
        )

        response = self.client.post(
            url,
            {"rating": 5},
            format="json",
        )

        self.assertEqual(response.status_code, 401)

    # ======================================
    # TEST 02 - CREATE VALID REVIEW
    # ======================================

    def test_user_can_create_review(self):

        self.login_as(self.user)

        url = reverse(
            "business-review-create",
            args=[self.business.pk],
        )

        response = self.client.post(
            url,
            {
                "rating": 5,
                "comment": "Excellent service",
            },
            format="json",
        )

        self.assertEqual(response.status_code, 201)

        review = BusinessReview.objects.get(
            business=self.business,
            user=self.user,
        )

        self.assertEqual(review.rating, 5)
        self.assertEqual(review.status, "pending")

    # ======================================
    # TEST 03 - INVALID RATINGS
    # ======================================

    def test_invalid_ratings_are_rejected(self):

        self.login_as(self.user)

        url = reverse(
            "business-review-create",
            args=[self.business.pk],
        )

        for rating in [0, 6, -1, 2.5, "invalid"]:

            with self.subTest(rating=rating):

                response = self.client.post(
                    url,
                    {"rating": rating},
                    format="json",
                )

                self.assertEqual(
                    response.status_code,
                    400,
                )

        self.assertEqual(
            BusinessReview.objects.count(),
            0,
        )

    # ======================================
    # TEST 04 - DUPLICATE REVIEW PREVENTION
    # ======================================

    def test_duplicate_review_is_rejected(self):

        self.create_review()

        self.login_as(self.user)

        url = reverse(
            "business-review-create",
            args=[self.business.pk],
        )

        response = self.client.post(
            url,
            {"rating": 4},
            format="json",
        )

        self.assertEqual(response.status_code, 409)

        self.assertEqual(
            BusinessReview.objects.count(),
            1,
        )

    # ======================================
    # TEST 05 - BUSINESS OWNER CANNOT REVIEW
    # ======================================

    def test_business_owner_cannot_create_review(self):

        self.login_as(self.owner)

        url = reverse(
            "business-review-create",
            args=[self.business.pk],
        )

        response = self.client.post(
            url,
            {"rating": 5},
            format="json",
        )

        self.assertEqual(response.status_code, 403)

    # ======================================
    # TEST 06 - INACTIVE ACCOUNT PROTECTION
    # ======================================

    def test_inactive_user_cannot_create_review(self):

        self.login_as(self.inactive_user)

        url = reverse(
            "business-review-create",
            args=[self.business.pk],
        )

        response = self.client.post(
            url,
            {"rating": 5},
            format="json",
        )

        self.assertEqual(response.status_code, 403)

    # ======================================
    # TEST 07 - PENDING BUSINESS PROTECTION
    # ======================================

    def test_pending_business_cannot_receive_review(self):

        self.login_as(self.user)

        url = reverse(
            "business-review-create",
            args=[self.pending_business.pk],
        )

        response = self.client.post(
            url,
            {"rating": 5},
            format="json",
        )

        self.assertEqual(response.status_code, 404)

    # ======================================
    # TEST 08 - PUBLIC REVIEW VISIBILITY
    # ======================================

    def test_only_approved_reviews_are_public(self):

        approved = self.create_review()

        self.create_review(
            user=self.other_user,
            review_status="pending",
        )

        self.create_review(
            user=self.inactive_user,
        )

        url = reverse(
            "public-business-reviews",
            args=[self.business.pk],
        )

        response = self.client.get(url)

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["count"], 1)

        public_review = response.data["reviews"][0]

        self.assertEqual(
            public_review["id"],
            approved.pk,
        )

        self.assertEqual(
            public_review["reviewer_name"],
            "LocalSetu Member",
        )

        self.assertNotIn("email", public_review)
        self.assertNotIn("phone", public_review)
        self.assertNotIn("user_id", public_review)
        self.assertNotIn(
            "moderation_note",
            public_review,
        )

    # ======================================
    # TEST 09 - RATING SUMMARY
    # ======================================

    def test_rating_summary_calculation(self):

        self.create_review(rating=5)

        self.create_review(
            user=self.other_user,
            rating=3,
        )

        url = reverse(
            "business-rating-summary",
            args=[self.business.pk],
        )

        response = self.client.get(url)

        self.assertEqual(response.status_code, 200)

        summary = response.data["summary"]

        self.assertEqual(
            summary["average_rating"],
            4.0,
        )

        self.assertEqual(
            summary["total_reviews"],
            2,
        )

        distribution = {
            item["rating"]: item
            for item in summary["distribution"]
        }

        self.assertEqual(
            distribution[5]["percentage"],
            50.0,
        )

        self.assertEqual(
            distribution[3]["count"],
            1,
        )

    # ======================================
    # TEST 10 - PRIVATE REVIEW LIST
    # ======================================

    def test_my_reviews_account_isolation(self):

        own_review = self.create_review()

        self.create_review(
            user=self.other_user,
        )

        self.login_as(self.user)

        response = self.client.get(
            reverse("my-reviews")
        )

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["count"], 1)

        self.assertEqual(
            response.data["reviews"][0]["id"],
            own_review.pk,
        )

        self.assertIn(
            "no-store",
            response["Cache-Control"],
        )

    # ======================================
    # TEST 11 - UPDATE OWN REVIEW
    # ======================================

    def test_user_can_update_own_review(self):

        review = self.create_review()

        reply = self.create_reply(review)

        self.login_as(self.user)

        url = reverse(
            "my-review-detail",
            args=[review.pk],
        )

        response = self.client.patch(
            url,
            {
                "rating": 3,
                "comment": "Updated review",
            },
            format="json",
        )

        self.assertEqual(response.status_code, 200)

        review.refresh_from_db()
        reply.refresh_from_db()

        self.assertEqual(review.rating, 3)
        self.assertEqual(review.status, "pending")
        self.assertEqual(reply.status, "pending")

    # ======================================
    # TEST 12 - OTHER USER CANNOT EDIT
    # ======================================

    def test_cannot_update_another_users_review(self):

        review = self.create_review()

        self.login_as(self.other_user)

        url = reverse(
            "my-review-detail",
            args=[review.pk],
        )

        response = self.client.patch(
            url,
            {"rating": 1},
            format="json",
        )

        self.assertEqual(response.status_code, 404)

        review.refresh_from_db()

        self.assertEqual(review.rating, 5)

    # ======================================
    # TEST 13 - DELETE OWN REVIEW
    # ======================================

    def test_delete_review_and_related_records(self):

        review = self.create_review()

        reply = self.create_reply(review)

        report = self.create_report(review)

        review_id = review.pk
        reply_id = reply.pk
        report_id = report.pk

        self.login_as(self.user)

        response = self.client.delete(
            reverse(
                "my-review-detail",
                args=[review_id],
            )
        )

        self.assertEqual(response.status_code, 200)

        self.assertFalse(
            BusinessReview.objects.filter(
                pk=review_id
            ).exists()
        )

        self.assertFalse(
            ReviewReply.objects.filter(
                pk=reply_id
            ).exists()
        )

        self.assertFalse(
            ReviewReport.objects.filter(
                pk=report_id
            ).exists()
        )

    # ======================================
    # TEST 14 - OTHER USER CANNOT DELETE
    # ======================================

    def test_cannot_delete_another_users_review(self):

        review = self.create_review()

        self.login_as(self.other_user)

        response = self.client.delete(
            reverse(
                "my-review-detail",
                args=[review.pk],
            )
        )

        self.assertEqual(response.status_code, 404)

        self.assertTrue(
            BusinessReview.objects.filter(
                pk=review.pk
            ).exists()
        )

    # ======================================
    # TEST 15 - BUSINESS OWNER REVIEW LIST
    # ======================================

    def test_owner_can_view_received_reviews(self):

        review = self.create_review()

        self.login_as(self.owner)

        response = self.client.get(
            reverse("owner-reviews")
        )

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["count"], 1)

        self.assertEqual(
            response.data["reviews"][0]["id"],
            review.pk,
        )

    # ======================================
    # TEST 16 - OWNER CAN CREATE REPLY
    # ======================================

    def test_owner_can_create_reply(self):

        review = self.create_review()

        self.login_as(self.owner)

        url = reverse(
            "owner-review-reply",
            args=[review.pk],
        )

        response = self.client.post(
            url,
            {"reply": "Thank you for your feedback."},
            format="json",
        )

        self.assertEqual(response.status_code, 201)

        reply = ReviewReply.objects.get(
            review=review
        )

        self.assertEqual(reply.owner_id, self.owner.pk)
        self.assertEqual(reply.status, "pending")

    # ======================================
    # TEST 17 - OWNER ISOLATION
    # ======================================

    def test_other_owner_cannot_reply(self):

        review = self.create_review()

        self.login_as(self.other_owner)

        url = reverse(
            "owner-review-reply",
            args=[review.pk],
        )

        response = self.client.post(
            url,
            {"reply": "Unauthorized reply"},
            format="json",
        )

        self.assertEqual(response.status_code, 404)

        self.assertEqual(
            ReviewReply.objects.count(),
            0,
        )

    # ======================================
    # TEST 18 - DUPLICATE OWNER REPLY
    # ======================================

    def test_duplicate_owner_reply_is_rejected(self):

        review = self.create_review()

        self.create_reply(review)

        self.login_as(self.owner)

        response = self.client.post(

            reverse(
                "owner-review-reply",
                args=[review.pk],
            ),

            {"reply": "Second reply"},

            format="json",

        )

        self.assertEqual(response.status_code, 409)

        self.assertEqual(
            ReviewReply.objects.count(),
            1,
        )

    # ======================================
    # TEST 19 - OWNER REPLY MODERATION RESET
    # ======================================

    def test_edit_owner_reply_resets_moderation(self):

        review = self.create_review()

        reply = self.create_reply(review)

        self.login_as(self.owner)

        response = self.client.patch(

            reverse(
                "owner-review-reply",
                args=[review.pk],
            ),

            {"reply": "Updated business response"},

            format="json",

        )

        self.assertEqual(response.status_code, 200)

        reply.refresh_from_db()

        self.assertEqual(reply.status, "pending")

        self.assertEqual(
            reply.reply,
            "Updated business response",
        )

    # ======================================
    # TEST 20 - REPORT REVIEW
    # ======================================

    def test_user_can_report_review(self):

        review = self.create_review()

        self.login_as(self.other_user)

        response = self.client.post(

            reverse(
                "review-report-create",
                args=[review.pk],
            ),

            {
                "reason": "spam",
                "description": "Possible spam",
            },

            format="json",

        )

        self.assertEqual(response.status_code, 201)

        report = ReviewReport.objects.get(
            review=review
        )

        self.assertEqual(report.status, "pending")

        review.refresh_from_db()

        self.assertEqual(review.status, "approved")

    # ======================================
    # TEST 21 - DUPLICATE REPORT
    # ======================================

    def test_duplicate_report_is_rejected(self):

        review = self.create_review()

        self.create_report(review)

        self.login_as(self.other_user)

        response = self.client.post(

            reverse(
                "review-report-create",
                args=[review.pk],
            ),

            {"reason": "spam"},

            format="json",

        )

        self.assertEqual(response.status_code, 409)

        self.assertEqual(
            ReviewReport.objects.count(),
            1,
        )

    # ======================================
    # TEST 22 - PRIVATE REPORT ISOLATION
    # ======================================

    def test_report_account_isolation(self):

        review = self.create_review()

        report = self.create_report(review)

        self.login_as(self.user)

        response = self.client.get(
            reverse(
                "my-review-report-detail",
                args=[report.pk],
            )
        )

        self.assertEqual(response.status_code, 404)

        self.login_as(self.other_user)

        response = self.client.get(
            reverse("my-review-reports")
        )

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["count"], 1)

    # ======================================
    # TEST 23 - NON ADMIN ACCESS PROTECTION
    # ======================================

    def test_non_admin_cannot_access_moderation(self):

        self.login_as(self.user)

        response = self.client.get(
            reverse("admin-review-statistics")
        )

        self.assertEqual(response.status_code, 403)

    # ======================================
    # TEST 24 - ADMIN REVIEW APPROVAL
    # ======================================

    def test_admin_can_approve_review(self):

        review = self.create_review(
            review_status="pending",
        )

        self.login_as(self.admin)

        response = self.client.patch(

            reverse(
                "admin-review-moderation",
                args=[review.pk],
            ),

            {
                "status": "approved",
                "moderation_note": "",
                "expected_updated_at": (
                    review.updated_at.isoformat()
                ),
            },

            format="json",

        )

        self.assertEqual(response.status_code, 200)

        review.refresh_from_db()

        self.assertEqual(review.status, "approved")

    # ======================================
    # TEST 25 - ADMIN REJECTION REQUIRES REASON
    # ======================================

    def test_admin_rejection_requires_reason(self):

        review = self.create_review()

        self.login_as(self.admin)

        response = self.client.patch(

            reverse(
                "admin-review-moderation",
                args=[review.pk],
            ),

            {
                "status": "rejected",
                "moderation_note": "",
                "expected_updated_at": (
                    review.updated_at.isoformat()
                ),
            },

            format="json",

        )

        self.assertEqual(response.status_code, 400)

        review.refresh_from_db()

        self.assertEqual(review.status, "approved")

    # ======================================
    # TEST 26 - STALE MODERATION REQUEST
    # ======================================

    def test_outdated_moderation_is_rejected(self):

        review = self.create_review(
            review_status="pending",
        )

        previous_timestamp = (
            review.updated_at.isoformat()
        )

        review.comment = "Recently edited content"

        review.save(
            update_fields=[
                "comment",
                "updated_at",
            ]
        )

        self.login_as(self.admin)

        response = self.client.patch(

            reverse(
                "admin-review-moderation",
                args=[review.pk],
            ),

            {
                "status": "approved",
                "expected_updated_at": previous_timestamp,
            },

            format="json",

        )

        self.assertEqual(response.status_code, 409)

        review.refresh_from_db()

        self.assertEqual(review.status, "pending")

    # ======================================
    # TEST 27 - ADMIN OWNER REPLY APPROVAL
    # ======================================

    def test_admin_can_approve_owner_reply(self):

        review = self.create_review()

        reply = self.create_reply(
            review,
            reply_status="pending",
        )

        self.login_as(self.admin)

        response = self.client.patch(

            reverse(
                "admin-review-reply-moderation",
                args=[reply.pk],
            ),

            {
                "status": "approved",
                "expected_updated_at": (
                    reply.updated_at.isoformat()
                ),
            },

            format="json",

        )

        self.assertEqual(response.status_code, 200)

        reply.refresh_from_db()

        self.assertEqual(reply.status, "approved")

    # ======================================
    # TEST 28 - ADMIN REPORT RESOLUTION
    # ======================================

    def test_admin_can_resolve_report(self):

        review = self.create_review()

        report = self.create_report(review)

        self.login_as(self.admin)

        response = self.client.patch(

            reverse(
                "admin-review-report-resolve",
                args=[report.pk],
            ),

            {
                "status": "resolved",
                "resolution_note": "Confirmed spam.",
                "reject_review": True,
                "expected_updated_at": (
                    report.updated_at.isoformat()
                ),
                "review_updated_at": (
                    review.updated_at.isoformat()
                ),
            },

            format="json",

        )

        self.assertEqual(response.status_code, 200)

        report.refresh_from_db()
        review.refresh_from_db()

        self.assertEqual(report.status, "resolved")
        self.assertEqual(review.status, "rejected")
        self.assertEqual(
            report.resolved_by_id,
            self.admin.pk,
        )

        self.assertIsNotNone(report.resolved_at)

    # ======================================
    # TEST 29 - ADMIN REPORT DISMISSAL
    # ======================================

    def test_admin_can_dismiss_report(self):

        review = self.create_review()

        report = self.create_report(review)

        self.login_as(self.admin)

        response = self.client.patch(

            reverse(
                "admin-review-report-resolve",
                args=[report.pk],
            ),

            {
                "status": "dismissed",
                "resolution_note": "Legitimate feedback.",
                "reject_review": False,
                "expected_updated_at": (
                    report.updated_at.isoformat()
                ),
                "review_updated_at": (
                    review.updated_at.isoformat()
                ),
            },

            format="json",

        )

        self.assertEqual(response.status_code, 200)

        report.refresh_from_db()
        review.refresh_from_db()

        self.assertEqual(report.status, "dismissed")
        self.assertEqual(review.status, "approved")

    # ======================================
    # TEST 30 - PUBLIC OWNER REPLY VISIBILITY
    # ======================================

    def test_only_approved_owner_reply_is_public(self):

        review = self.create_review()

        reply = self.create_reply(
            review,
            reply_status="pending",
        )

        url = reverse(
            "public-business-reviews",
            args=[self.business.pk],
        )

        response = self.client.get(url)

        self.assertEqual(response.status_code, 200)

        self.assertIsNone(
            response.data["reviews"][0]["owner_reply"]
        )

        reply.status = "approved"

        reply.save(
            update_fields=[
                "status",
                "updated_at",
            ]
        )

        response = self.client.get(url)

        public_reply = (
            response.data["reviews"][0]["owner_reply"]
        )

        self.assertIsNotNone(public_reply)

        self.assertEqual(
            public_reply["reply"],
            reply.reply,
        )

        self.assertNotIn("owner_id", public_reply)
        self.assertNotIn(
            "moderation_note",
            public_reply,
        )