from io import BytesIO
from tempfile import TemporaryDirectory
from unittest.mock import patch

from PIL import Image

from django.test import TestCase
from django.core.files.uploadedfile import SimpleUploadedFile
from django.core.files.storage import FileSystemStorage
from django.contrib.auth import get_user_model

from rest_framework.test import APIClient

from .models import Business, BusinessImage


User = get_user_model()


# ==========================================
# BUSINESS IMAGE AUTOMATED TESTS
# ==========================================

class BusinessImageTests(TestCase):

    def setUp(self):

        self.client = APIClient()

        # Separate temporary image storage.

        temporary = TemporaryDirectory()

        self.addCleanup(temporary.cleanup)

        self.storage = FileSystemStorage(
            location=temporary.name
        )

        storage_patch = patch.object(
            BusinessImage._meta.get_field("file"),
            "storage",
            self.storage
        )

        storage_patch.start()

        self.addCleanup(storage_patch.stop)


        # ======================================
        # TEST ADMINISTRATOR
        # ======================================

        self.admin = User.objects.create(
            email="image-admin@example.test",
            name="Test Administrator",
            phone="9000000001",
            role="admin",
            is_staff=True,
            is_superuser=True,
            is_active=True
        )


        # ======================================
        # TEST BUSINESS OWNER
        # ======================================

        self.owner = User.objects.create(
            email="image-owner@example.test",
            name="Test Business Owner",
            phone="9000000002",
            district="Palamu",
            role="business",
            business_name="Demo Store",
            is_active=True
        )


        # ======================================
        # ANOTHER BUSINESS OWNER
        # ======================================

        self.other_owner = User.objects.create(
            email="other-owner@example.test",
            name="Another Business Owner",
            phone="9000000003",
            district="Garhwa",
            role="business",
            business_name="Another Store",
            is_active=True
        )


        # ======================================
        # CREATE FICTIONAL TEST BUSINESS
        # ======================================

        self.business = Business.objects.create(
            owner=self.owner,
            business_name="Demo Store",
            category="Businesses",
            district="Palamu",
            town="Demo Town",
            pincode="822101",
            phone="9000000002",
            address="Fictional test address",
            description="Automated image test listing.",
            status="approved"
        )


        self.private_url = (
            f"/api/businesses/{self.business.pk}/images/"
        )

        self.public_url = (
            f"/api/businesses/public/{self.business.pk}/"
        )


    # ==========================================
    # GENERATE TEST IMAGE
    # ==========================================

    def make_image(self, color="green"):

        buffer = BytesIO()

        with Image.new(
            "RGB",
            (800, 600),
            color=color
        ) as image:

            image.save(
                buffer,
                format="PNG"
            )

        return SimpleUploadedFile(
            "test-image.png",
            buffer.getvalue(),
            content_type="image/png"
        )


    # ==========================================
    # IMAGE UPLOAD HELPER
    # ==========================================

    def upload_image(self, slot="logo", color="green"):

        self.client.force_authenticate(
            user=self.owner
        )

        return self.client.put(
            f"{self.private_url}{slot}/",
            {
                "image": self.make_image(color)
            },
            format="multipart"
        )


    # ==========================================
    # TEST 1 — LOGO UPLOAD
    # ==========================================

    def test_logo_upload(self):

        response = self.upload_image("logo")

        self.assertEqual(
            response.status_code,
            200
        )

        image = BusinessImage.objects.get(
            business=self.business,
            slot="logo"
        )

        self.assertTrue(
            self.storage.exists(image.file.name)
        )

        with image.file.open("rb") as uploaded:

            with Image.open(uploaded) as result:

                self.assertEqual(
                    result.format,
                    "JPEG"
                )

                self.assertLessEqual(
                    max(result.size),
                    600
                )


    # ==========================================
    # TEST 2 — APPROVAL RESET
    # ==========================================

    def test_upload_resets_approval(self):

        response = self.upload_image("cover")

        self.assertEqual(
            response.status_code,
            200
        )

        self.business.refresh_from_db()

        self.assertEqual(
            self.business.status,
            "pending"
        )


    # ==========================================
    # TEST 3 — INVALID IMAGE
    # ==========================================

    def test_invalid_image_rejected(self):

        self.client.force_authenticate(
            user=self.owner
        )

        invalid_file = SimpleUploadedFile(
            "fake.png",
            b"This is not a valid photograph.",
            content_type="image/png"
        )

        response = self.client.put(
            f"{self.private_url}logo/",
            {
                "image": invalid_file
            },
            format="multipart"
        )

        self.assertEqual(
            response.status_code,
            400
        )

        self.assertFalse(
            BusinessImage.objects.exists()
        )


    # ==========================================
    # TEST 4 — FILE SIZE VALIDATION
    # ==========================================

    def test_oversized_image_rejected(self):

        self.client.force_authenticate(
            user=self.owner
        )

        oversized_file = SimpleUploadedFile(
            "large.png",
            b"x" * (5 * 1024 * 1024 + 1),
            content_type="image/png"
        )

        response = self.client.put(
            f"{self.private_url}logo/",
            {
                "image": oversized_file
            },
            format="multipart"
        )

        self.assertEqual(
            response.status_code,
            400
        )

        self.assertFalse(
            BusinessImage.objects.exists()
        )


    # ==========================================
    # TEST 5 — OTHER OWNER ACCESS DENIED
    # ==========================================

    def test_other_owner_cannot_manage_images(self):

        response = self.upload_image()

        self.assertEqual(
            response.status_code,
            200
        )

        self.client.force_authenticate(
            user=self.other_owner
        )


        # Other owner cannot view private images.

        response = self.client.get(
            self.private_url
        )

        self.assertEqual(
            response.status_code,
            404
        )


        # Other owner cannot upload images.

        response = self.client.put(
            f"{self.private_url}logo/",
            {
                "image": self.make_image()
            },
            format="multipart"
        )

        self.assertEqual(
            response.status_code,
            404
        )


        # Other owner cannot delete images.

        response = self.client.delete(
            f"{self.private_url}logo/"
        )

        self.assertEqual(
            response.status_code,
            404
        )


    # ==========================================
    # TEST 6 — ADMIN IMAGE REVIEW
    # ==========================================

    def test_admin_can_review_images(self):

        response = self.upload_image("cover")

        self.assertEqual(
            response.status_code,
            200
        )

        self.client.force_authenticate(
            user=self.admin
        )

        response = self.client.get(
            self.private_url
        )

        self.assertEqual(
            response.status_code,
            200
        )

        self.assertEqual(
            len(response.data["images"]),
            1
        )

        self.assertEqual(
            response.data["images"][0]["slot"],
            "cover"
        )

        self.assertTrue(
            response.data["images"][0]["preview"]
            .startswith("data:image/jpeg;base64,")
        )


    # ==========================================
    # TEST 7 — PENDING IMAGES ARE PRIVATE
    # ==========================================

    def test_pending_images_are_not_public(self):

        response = self.upload_image("logo")

        self.assertEqual(
            response.status_code,
            200
        )

        self.client.force_authenticate(
            user=None
        )


        # Pending photograph must not be public.

        response = self.client.get(
            f"{self.public_url}images/logo/"
        )

        self.assertEqual(
            response.status_code,
            404
        )


        # Pending business must not be public.

        response = self.client.get(
            self.public_url
        )

        self.assertEqual(
            response.status_code,
            404
        )


    # ==========================================
    # TEST 8 — APPROVED IMAGES ARE PUBLIC
    # CORRECTED STREAMING RESPONSE HANDLING
    # ==========================================

    def test_approved_images_are_public(self):

        response = self.upload_image("logo")

        self.assertEqual(
            response.status_code,
            200
        )

        self.business.refresh_from_db()


        # Authenticate administrator.

        self.client.force_authenticate(
            user=self.admin
        )


        # Approve the business.

        response = self.client.patch(
            f"/api/admin/businesses/{self.business.pk}/review/",
            {
                "status": "approved",
                "review_note": "",
                "expected_updated_at":
                    self.business.updated_at.isoformat()
            },
            format="json"
        )

        self.assertEqual(
            response.status_code,
            200
        )


        # Switch to public visitor.

        self.client.force_authenticate(
            user=None
        )


        # Request approved public image.

        response = self.client.get(
            f"{self.public_url}images/logo/"
        )


        # Verify successful response.

        self.assertEqual(
            response.status_code,
            200
        )

        self.assertEqual(
            response["Content-Type"],
            "image/jpeg"
        )

        self.assertTrue(
            response.streaming
        )


        # Safely consume Django's streaming response.
        # Let the test client handle response cleanup.
        # Do not manually close the response.

        image_content = b"".join(
            response.streaming_content
        )


        # Verify that image content exists.

        self.assertTrue(
            len(image_content) > 0
        )


        # Verify that the returned image is valid JPEG.

        with Image.open(
            BytesIO(image_content)
        ) as image:

            self.assertEqual(
                image.format,
                "JPEG"
            )

            image.verify()


        # Verify public business details.

        response = self.client.get(
            self.public_url
        )

        self.assertEqual(
            response.status_code,
            200
        )

        self.assertIn(
            "logo",
            response.data["business"]["images"]
        )


    # ==========================================
    # TEST 9 — REPLACE AND DELETE IMAGE
    # ==========================================

    def test_replace_and_delete_image(self):

        response = self.upload_image(
            "logo",
            "green"
        )

        self.assertEqual(
            response.status_code,
            200
        )


        # Find original image.

        original = BusinessImage.objects.get(
            business=self.business,
            slot="logo"
        )

        old_filename = original.file.name


        # Replace original image.

        with self.captureOnCommitCallbacks(
            execute=True
        ):

            response = self.upload_image(
                "logo",
                "blue"
            )

        self.assertEqual(
            response.status_code,
            200
        )


        # Only one image should exist in the logo slot.

        self.assertEqual(
            BusinessImage.objects.filter(
                business=self.business,
                slot="logo"
            ).count(),
            1
        )


        # Old image must be deleted from storage.

        self.assertFalse(
            self.storage.exists(old_filename)
        )


        # Find replacement image.

        replacement = BusinessImage.objects.get(
            business=self.business,
            slot="logo"
        )

        new_filename = replacement.file.name

        self.assertTrue(
            self.storage.exists(new_filename)
        )


        # Delete replacement image.

        with self.captureOnCommitCallbacks(
            execute=True
        ):

            response = self.client.delete(
                f"{self.private_url}logo/"
            )

        self.assertEqual(
            response.status_code,
            200
        )


        # Verify database record removed.

        self.assertFalse(
            BusinessImage.objects.filter(
                business=self.business,
                slot="logo"
            ).exists()
        )


        # Verify physical file removed.

        self.assertFalse(
            self.storage.exists(new_filename)
        )


    # ==========================================
    # TEST 10 — SUSPENDED OWNER IMAGES
    # ==========================================

    def test_suspended_owner_images_hidden(self):

        response = self.upload_image("logo")

        self.assertEqual(
            response.status_code,
            200
        )


        # Approve test business.

        Business.objects.filter(
            pk=self.business.pk
        ).update(
            status="approved"
        )


        # Suspend business owner.

        User.objects.filter(
            pk=self.owner.pk
        ).update(
            is_active=False
        )


        # Switch to public visitor.

        self.client.force_authenticate(
            user=None
        )


        # Suspended owner's images must not be public.

        response = self.client.get(
            f"{self.public_url}images/logo/"
        )

        self.assertEqual(
            response.status_code,
            404
        )