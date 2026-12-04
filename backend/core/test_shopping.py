from datetime import timedelta
from decimal import Decimal
from io import BytesIO
from tempfile import TemporaryDirectory
from unittest.mock import patch

from PIL import Image

from django.contrib.auth import get_user_model
from django.core.files.storage import FileSystemStorage
from django.core.files.uploadedfile import SimpleUploadedFile
from django.core.management import call_command
from django.urls import reverse
from django.utils import timezone

from rest_framework.test import APITestCase
from rest_framework_simplejwt.tokens import RefreshToken

from core.models import (
    Business,
    ShopCategory,
    ShopProfile,
    ShopProduct,
    ShopProductImage,
    ShopOffer,
    ShopEnquiry,
    SavedProduct,
)

from core.shopping_categories import (
    SHOPPING_CATEGORY,
    SHOP_CATEGORIES,
)


User = get_user_model()


class ShoppingAPITests(APITestCase):

    # ==========================================
    # TEST DATABASE FIXTURES
    # ==========================================

    @classmethod
    def setUpTestData(cls):

        cls.owner = User.objects.create_user(
            email="owner@example.test",
            password="TestPassword123!",
            name="Test Business Owner",
            role="business",
        )

        cls.other_owner = User.objects.create_user(
            email="other-owner@example.test",
            password="TestPassword123!",
            name="Other Business Owner",
            role="business",
        )

        cls.customer = User.objects.create_user(
            email="customer@example.test",
            password="TestPassword123!",
            name="Test Customer",
            role="user",
        )

        cls.other_customer = User.objects.create_user(
            email="other-customer@example.test",
            password="TestPassword123!",
            name="Other Customer",
            role="user",
        )

        cls.admin = User.objects.create_user(
            email="admin@example.test",
            password="TestPassword123!",
            name="Test Administrator",
            role="admin",
            is_staff=True,
        )

        cls.category = ShopCategory.objects.create(
            name="Test Fashion",
            slug="test-fashion",
            icon="shirt",
            description="Test retail category",
            is_active=True,
        )

        cls.business = cls.create_business(
            cls.owner,
            "Test Fashion Store",
        )

        cls.shop = ShopProfile.objects.create(
            business=cls.business,
            category=cls.category,
            tagline="Test retail shop",
            is_active=True,
        )

        cls.other_business = cls.create_business(
            cls.other_owner,
            "Other Test Store",
        )

        cls.other_shop = ShopProfile.objects.create(
            business=cls.other_business,
            category=cls.category,
            is_active=True,
        )

        cls.product = ShopProduct.objects.create(
            shop=cls.shop,
            name="Cotton Shirt",
            sku="TEST-SHIRT-001",
            brand="Test Brand",
            description="Test cotton shirt",
            price=Decimal("1000.00"),
            discounted_price=Decimal("750.00"),
            stock_status="in_stock",
            status="approved",
            is_active=True,
        )

        cls.other_product = ShopProduct.objects.create(
            shop=cls.other_shop,
            name="Test Shoes",
            sku="TEST-SHOES-001",
            price=Decimal("1500.00"),
            status="approved",
            is_active=True,
        )

        cls.offer = ShopOffer.objects.create(
            shop=cls.shop,
            title="Test Winter Sale",
            description="Discount on selected products",
            starts_at=timezone.now() - timedelta(days=1),
            ends_at=timezone.now() + timedelta(days=10),
            status="approved",
            is_active=True,
        )

    # ==========================================
    # TEMPORARY IMAGE STORAGE
    # ==========================================

    def setUp(self):

        super().setUp()

        temporary_directory = TemporaryDirectory()

        self.addCleanup(
            temporary_directory.cleanup
        )

        storage = FileSystemStorage(
            location=temporary_directory.name
        )

        storage_patch = patch.object(
            ShopProductImage._meta.get_field("image"),
            "storage",
            storage,
        )

        storage_patch.start()

        self.addCleanup(storage_patch.stop)

        self.test_storage = storage

    # ==========================================
    # TEST HELPERS
    # ==========================================

    @staticmethod
    def create_business(owner, name):

        return Business.objects.create(
            owner=owner,
            business_name=name,
            category=SHOPPING_CATEGORY,
            district="Palamu",
            town="Medininagar",
            pincode="822101",
            phone="9999999999",
            address="Test shop address",
            description="Test business description",
            status="approved",
        )

    def authenticate(self, user=None):

        self.client.force_authenticate(
            user=user
        )

    def url(self, name, **kwargs):

        return reverse(
            name,
            kwargs=kwargs or None,
        )

    def create_test_image(self):

        buffer = BytesIO()

        Image.new(
            "RGB",
            (1600, 1600),
            "blue",
        ).save(
            buffer,
            format="PNG",
        )

        return SimpleUploadedFile(
            "test-product.png",
            buffer.getvalue(),
            content_type="image/png",
        )

    def create_test_enquiry(self):

        return ShopEnquiry.objects.create(
            user=self.customer,
            shop=self.shop,
            product=self.product,
            subject="Size availability",
            message="Is size XL available?",
            status="pending",
        )

    def moderate_product(
        self,
        product,
        next_status="approved",
        note="",
    ):

        product.refresh_from_db()

        return self.client.patch(
            self.url(
                "admin-shop-product-moderate",
                product_id=product.pk,
            ),
            {
                "status": next_status,
                "moderation_note": note,
                "expected_updated_at": (
                    product.updated_at.isoformat()
                ),
            },
            format="json",
        )

    # ==========================================
    # CATEGORY TESTS
    # ==========================================

    def test_01_category_seed_is_idempotent(self):

        output = BytesIO()

        # Management commands expect a text stream.
        from io import StringIO

        output = StringIO()

        call_command(
            "seed_shop_categories",
            stdout=output,
        )

        count_after_first_seed = (
            ShopCategory.objects.count()
        )

        call_command(
            "seed_shop_categories",
            stdout=output,
        )

        self.assertEqual(
            ShopCategory.objects.count(),
            count_after_first_seed,
        )

        for category in SHOP_CATEGORIES:

            self.assertTrue(
                ShopCategory.objects.filter(
                    slug=category["slug"]
                ).exists()
            )

    def test_02_public_categories(self):

        response = self.client.get(
            self.url("public-shop-categories")
        )

        self.assertEqual(
            response.status_code,
            200,
        )

        self.assertTrue(
            response.data["success"]
        )

        category_ids = [
            item["id"]
            for item in response.data["categories"]
        ]

        self.assertIn(
            self.category.pk,
            category_ids,
        )

    def test_03_inactive_category_hidden(self):

        self.category.is_active = False

        self.category.save()

        response = self.client.get(
            self.url("public-shop-categories")
        )

        category_ids = [
            item["id"]
            for item in response.data["categories"]
        ]

        self.assertNotIn(
            self.category.pk,
            category_ids,
        )

        response = self.client.get(
            self.url(
                "public-product-detail",
                product_id=self.product.pk,
            )
        )

        self.assertEqual(response.status_code, 404)

    # ==========================================
    # SHOP REGISTRATION TESTS
    # ==========================================

    def test_04_public_shop_list(self):

        response = self.client.get(
            self.url("public-shop-list"),
            {"district": "Palamu"},
        )

        self.assertEqual(response.status_code, 200)

        self.assertEqual(response.data["count"], 2)

    def test_05_create_shop_profile(self):

        business = self.create_business(
            self.owner,
            "New Retail Shop",
        )

        self.authenticate(self.owner)

        response = self.client.post(
            self.url(
                "owner-shop-create",
                business_id=business.pk,
            ),
            {
                "category": self.category.pk,
                "tagline": "New test store",
                "is_active": True,
            },
            format="json",
        )

        self.assertEqual(response.status_code, 201)

        self.assertTrue(
            ShopProfile.objects.filter(
                business=business
            ).exists()
        )

        business.refresh_from_db()

        self.assertEqual(
            business.status,
            "pending",
        )

    def test_06_duplicate_shop_profile(self):

        self.authenticate(self.owner)

        response = self.client.post(
            self.url(
                "owner-shop-create",
                business_id=self.business.pk,
            ),
            {
                "category": self.category.pk,
            },
            format="json",
        )

        self.assertEqual(response.status_code, 409)

    def test_07_other_owner_shop_access_denied(self):

        self.authenticate(self.other_owner)

        response = self.client.get(
            self.url(
                "owner-shop-detail",
                shop_id=self.shop.pk,
            )
        )

        self.assertEqual(response.status_code, 404)

    def test_08_pending_shop_hidden(self):

        self.business.status = "pending"

        self.business.save()

        response = self.client.get(
            self.url(
                "public-shop-detail",
                shop_id=self.shop.pk,
            )
        )

        self.assertEqual(response.status_code, 404)

        response = self.client.get(
            self.url(
                "public-product-detail",
                product_id=self.product.pk,
            )
        )

        self.assertEqual(response.status_code, 404)

    # ==========================================
    # PRODUCT CATALOGUE TESTS
    # ==========================================

    def test_09_public_products(self):

        response = self.client.get(
            self.url("public-product-list")
        )

        self.assertEqual(response.status_code, 200)

        self.assertEqual(response.data["count"], 2)

    def test_10_product_search_and_discount_price(self):

        response = self.client.get(
            self.url("public-product-list"),
            {
                "search": "Cotton",
                "min_price": "700",
                "max_price": "800",
                "sort": "price_low",
            },
        )

        self.assertEqual(response.status_code, 200)

        self.assertEqual(response.data["count"], 1)

        product = response.data["products"][0]

        self.assertEqual(
            product["id"],
            self.product.pk,
        )

        self.assertEqual(
            Decimal(product["selling_price"]),
            Decimal("750.00"),
        )

        self.assertEqual(
            product["discount_percentage"],
            25,
        )

    def test_11_invalid_price_filter(self):

        response = self.client.get(
            self.url("public-product-list"),
            {
                "min_price": "2000",
                "max_price": "100",
            },
        )

        self.assertEqual(response.status_code, 400)

    def test_12_owner_create_product(self):

        self.authenticate(self.owner)

        response = self.client.post(
            self.url("owner-product-list-create"),
            {
                "shop_id": self.shop.pk,
                "name": "New Test Product",
                "sku": "TEST-NEW-001",
                "price": "1200.00",
                "discounted_price": "900.00",
                "stock_status": "in_stock",
                "is_active": True,

                # Owner must not be able to self-approve.
                "status": "approved",
            },
            format="json",
        )

        self.assertEqual(response.status_code, 201)

        product = ShopProduct.objects.get(
            pk=response.data["product"]["id"]
        )

        self.assertEqual(product.status, "pending")

        self.assertEqual(
            product.shop_id,
            self.shop.pk,
        )

    def test_13_invalid_discount_price(self):

        self.authenticate(self.owner)

        response = self.client.post(
            self.url("owner-product-list-create"),
            {
                "shop_id": self.shop.pk,
                "name": "Invalid Price Product",
                "price": "100",
                "discounted_price": "200",
            },
            format="json",
        )

        self.assertEqual(response.status_code, 400)

    def test_14_duplicate_product_sku(self):

        self.authenticate(self.owner)

        response = self.client.post(
            self.url("owner-product-list-create"),
            {
                "shop_id": self.shop.pk,
                "name": "Duplicate SKU Product",
                "sku": self.product.sku,
                "price": "500",
            },
            format="json",
        )

        self.assertEqual(response.status_code, 400)

    def test_15_product_update_resets_approval(self):

        self.authenticate(self.owner)

        response = self.client.patch(
            self.url(
                "owner-product-detail",
                product_id=self.product.pk,
            ),
            {
                "name": "Updated Cotton Shirt",
            },
            format="json",
        )

        self.assertEqual(response.status_code, 200)

        self.product.refresh_from_db()

        self.assertEqual(
            self.product.name,
            "Updated Cotton Shirt",
        )

        self.assertEqual(
            self.product.status,
            "pending",
        )

        self.authenticate()

        response = self.client.get(
            self.url(
                "public-product-detail",
                product_id=self.product.pk,
            )
        )

        self.assertEqual(response.status_code, 404)

    def test_16_unchanged_product_keeps_approval(self):

        self.authenticate(self.owner)

        response = self.client.patch(
            self.url(
                "owner-product-detail",
                product_id=self.product.pk,
            ),
            {
                "name": self.product.name,
            },
            format="json",
        )

        self.assertEqual(response.status_code, 200)

        self.assertFalse(
            response.data["changed"]
        )

        self.product.refresh_from_db()

        self.assertEqual(
            self.product.status,
            "approved",
        )

    def test_17_other_owner_product_access_denied(self):

        self.authenticate(self.other_owner)

        url = self.url(
            "owner-product-detail",
            product_id=self.product.pk,
        )

        self.assertEqual(
            self.client.get(url).status_code,
            404,
        )

        self.assertEqual(
            self.client.patch(
                url,
                {"name": "Unauthorized update"},
                format="json",
            ).status_code,
            404,
        )

        self.assertEqual(
            self.client.delete(url).status_code,
            404,
        )

    def test_18_product_deletion(self):

        self.authenticate(self.owner)

        response = self.client.delete(
            self.url(
                "owner-product-detail",
                product_id=self.product.pk,
            )
        )

        self.assertEqual(response.status_code, 200)

        self.assertFalse(
            ShopProduct.objects.filter(
                pk=self.product.pk
            ).exists()
        )

    # ==========================================
    # PRODUCT IMAGE TESTS
    # ==========================================

    def test_19_product_image_upload_and_optimization(self):

        self.authenticate(self.owner)

        response = self.client.put(
            self.url(
                "owner-product-image-detail",
                product_id=self.product.pk,
                slot=1,
            ),
            {
                "image": self.create_test_image(),
                "alt_text": "Cotton shirt",
            },
            format="multipart",
        )

        self.assertEqual(response.status_code, 201)

        image_record = ShopProductImage.objects.get(
            product=self.product,
            slot=1,
        )

        with image_record.image.open("rb") as file:

            with Image.open(file) as image:

                self.assertEqual(
                    image.format,
                    "JPEG",
                )

                self.assertLessEqual(
                    max(image.size),
                    1200,
                )

        self.assertLessEqual(
            image_record.image.size,
            1024 * 1024,
        )

        self.product.refresh_from_db()

        self.assertEqual(
            self.product.status,
            "pending",
        )

    def test_20_invalid_image_rejected(self):

        self.authenticate(self.owner)

        invalid_file = SimpleUploadedFile(
            "invalid.jpg",
            b"This is not an image",
            content_type="image/jpeg",
        )

        response = self.client.put(
            self.url(
                "owner-product-image-detail",
                product_id=self.product.pk,
                slot=1,
            ),
            {"image": invalid_file},
            format="multipart",
        )

        self.assertEqual(response.status_code, 400)

        self.assertFalse(
            ShopProductImage.objects.filter(
                product=self.product
            ).exists()
        )

    def test_21_invalid_image_slot(self):

        self.authenticate(self.owner)

        response = self.client.put(
            self.url(
                "owner-product-image-detail",
                product_id=self.product.pk,
                slot=6,
            ),
            {
                "image": self.create_test_image(),
            },
            format="multipart",
        )

        self.assertEqual(response.status_code, 400)

    def test_22_private_and_public_image_access(self):
        self.authenticate(self.owner)

        owner_url = self.url(
            "owner-product-image-detail",
            product_id=self.product.pk,
            slot=1,
        )

        response = self.client.put(
            owner_url,
            {"image": self.create_test_image()},
            format="multipart",
        )

        self.assertEqual(response.status_code, 201)

        public_url = self.url(
            "public-product-image",
            product_id=self.product.pk,
            slot=1,
        )

        # Pending product image must remain private.
        self.authenticate()

        self.assertEqual(
            self.client.get(public_url).status_code,
            404,
        )

        # Other owners cannot access the image.
        self.authenticate(self.other_owner)

        self.assertEqual(
            self.client.get(owner_url).status_code,
            404,
        )

        # Administrator private image preview.
        self.authenticate(self.admin)

        response = self.client.get(
            self.url(
                "admin-shop-product-image",
                product_id=self.product.pk,
                slot=1,
            )
        )

        self.assertEqual(response.status_code, 200)

        # Consume image stream safely.
        image_data = b"".join(response.streaming_content)

        self.assertGreater(len(image_data), 0)

        with Image.open(BytesIO(image_data)) as image:
            self.assertEqual(image.format, "JPEG")

        # Administrator approves product.
        response = self.moderate_product(self.product)

        self.assertEqual(response.status_code, 200)

        # Approved product image becomes public.
        self.authenticate()

        response = self.client.get(public_url)

        self.assertEqual(response.status_code, 200)

        self.assertEqual(
            response["Content-Type"],
            "image/jpeg",
        )

        self.assertIn(
            "no-store",
            response["Cache-Control"],
        )

        # Consume public image stream safely.
        image_data = b"".join(response.streaming_content)

        self.assertGreater(len(image_data), 0)

        with Image.open(BytesIO(image_data)) as image:
            self.assertEqual(image.format, "JPEG")


    def test_23_image_replacement_and_deletion(self):

        self.authenticate(self.owner)

        url = self.url(
            "owner-product-image-detail",
            product_id=self.product.pk,
            slot=1,
        )

        response = self.client.put(
            url,
            {"image": self.create_test_image()},
            format="multipart",
        )

        self.assertEqual(response.status_code, 201)

        old_filename = ShopProductImage.objects.get(
            product=self.product,
            slot=1,
        ).image.name

        with self.captureOnCommitCallbacks(
            execute=True
        ):

            response = self.client.put(
                url,
                {"image": self.create_test_image()},
                format="multipart",
            )

        self.assertEqual(response.status_code, 200)

        image = ShopProductImage.objects.get(
            product=self.product,
            slot=1,
        )

        new_filename = image.image.name

        self.assertNotEqual(
            old_filename,
            new_filename,
        )

        self.assertFalse(
            self.test_storage.exists(old_filename)
        )

        with self.captureOnCommitCallbacks(
            execute=True
        ):

            response = self.client.delete(url)

        self.assertEqual(response.status_code, 200)

        self.assertFalse(
            self.test_storage.exists(new_filename)
        )

        self.assertFalse(
            ShopProductImage.objects.filter(
                product=self.product,
                slot=1,
            ).exists()
        )

    # ==========================================
    # OFFER TESTS
    # ==========================================

    def test_24_public_current_offers(self):

        response = self.client.get(
            self.url("public-offer-list")
        )

        self.assertEqual(response.status_code, 200)

        self.assertEqual(response.data["count"], 1)

    def test_25_expired_offer_hidden(self):

        self.offer.starts_at = (
            timezone.now() - timedelta(days=10)
        )

        self.offer.ends_at = (
            timezone.now() - timedelta(days=1)
        )

        self.offer.save()

        response = self.client.get(
            self.url("public-offer-list")
        )

        self.assertEqual(response.status_code, 200)

        self.assertEqual(response.data["count"], 0)

    def test_26_owner_create_offer(self):

        self.authenticate(self.owner)

        response = self.client.post(
            self.url("owner-offer-list-create"),
            {
                "shop_id": self.shop.pk,
                "title": "New Offer",
                "description": "Test discount offer",
                "ends_at": (
                    timezone.now() + timedelta(days=7)
                ).isoformat(),
            },
            format="json",
        )

        self.assertEqual(response.status_code, 201)

        self.assertEqual(
            response.data["offer"]["status"],
            "pending",
        )

    def test_27_invalid_offer_dates(self):

        self.authenticate(self.owner)

        now = timezone.now()

        response = self.client.post(
            self.url("owner-offer-list-create"),
            {
                "shop_id": self.shop.pk,
                "title": "Invalid Offer",
                "description": "Invalid date test",
                "starts_at": now.isoformat(),
                "ends_at": (
                    now - timedelta(days=1)
                ).isoformat(),
            },
            format="json",
        )

        self.assertEqual(response.status_code, 400)

    def test_28_other_owner_offer_access_denied(self):

        self.authenticate(self.other_owner)

        response = self.client.patch(
            self.url(
                "owner-offer-detail",
                offer_id=self.offer.pk,
            ),
            {"title": "Unauthorized update"},
            format="json",
        )

        self.assertEqual(response.status_code, 404)

    # ==========================================
    # CUSTOMER ENQUIRY TESTS
    # ==========================================

    def test_29_create_customer_enquiry(self):

        self.authenticate(self.customer)

        response = self.client.post(
            self.url("customer-enquiry-create"),
            {
                "shop_id": self.shop.pk,
                "product_id": self.product.pk,
                "subject": "Size availability",
                "message": "Is size XL available?",
            },
            format="json",
        )

        self.assertEqual(response.status_code, 201)

        self.assertEqual(
            response.data["enquiry"]["status"],
            "pending",
        )

        self.assertNotIn(
            "email",
            response.data["enquiry"],
        )

        self.assertNotIn(
            "phone",
            response.data["enquiry"],
        )

    def test_30_mismatched_shop_product_rejected(self):

        self.authenticate(self.customer)

        response = self.client.post(
            self.url("customer-enquiry-create"),
            {
                "shop_id": self.shop.pk,
                "product_id": self.other_product.pk,
                "subject": "Product availability",
                "message": "Is this product available?",
            },
            format="json",
        )

        self.assertEqual(response.status_code, 400)

    def test_31_duplicate_enquiry_rejected(self):

        self.authenticate(self.customer)

        payload = {
            "shop_id": self.shop.pk,
            "product_id": self.product.pk,
            "subject": "Size availability",
            "message": "Is size XL available?",
        }

        url = self.url("customer-enquiry-create")

        first = self.client.post(
            url,
            payload,
            format="json",
        )

        second = self.client.post(
            url,
            payload,
            format="json",
        )

        self.assertEqual(first.status_code, 201)

        self.assertEqual(second.status_code, 409)

    def test_32_contact_information_filter(self):

        self.authenticate(self.customer)

        response = self.client.post(
            self.url("customer-enquiry-create"),
            {
                "shop_id": self.shop.pk,
                "subject": "Product availability",
                "message": (
                    "Contact customer@example.test"
                ),
            },
            format="json",
        )

        self.assertEqual(response.status_code, 400)

    def test_33_private_enquiry_access(self):

        enquiry = self.create_test_enquiry()

        self.authenticate(self.other_customer)

        response = self.client.get(
            self.url(
                "customer-enquiry-detail",
                enquiry_id=enquiry.pk,
            )
        )

        self.assertEqual(response.status_code, 404)

        self.authenticate(self.other_owner)

        response = self.client.get(
            self.url(
                "owner-enquiry-detail",
                enquiry_id=enquiry.pk,
            )
        )

        self.assertEqual(response.status_code, 404)

    def test_34_owner_reply_and_customer_close(self):

        enquiry = self.create_test_enquiry()

        self.authenticate(self.owner)

        reply_url = self.url(
            "owner-enquiry-reply",
            enquiry_id=enquiry.pk,
        )

        response = self.client.post(
            reply_url,
            {
                "owner_reply": (
                    "Yes, size XL is available."
                )
            },
            format="json",
        )

        self.assertEqual(response.status_code, 200)

        enquiry.refresh_from_db()

        self.assertEqual(
            enquiry.status,
            "responded",
        )

        self.assertIsNotNone(
            enquiry.responded_at
        )

        self.authenticate(self.customer)

        response = self.client.post(
            self.url(
                "customer-enquiry-close",
                enquiry_id=enquiry.pk,
            ),
            {},
            format="json",
        )

        self.assertEqual(response.status_code, 200)

        enquiry.refresh_from_db()

        self.assertEqual(enquiry.status, "closed")

        self.authenticate(self.owner)

        response = self.client.post(
            reply_url,
            {"owner_reply": "Another response"},
            format="json",
        )

        self.assertEqual(response.status_code, 409)

    def test_35_enquiry_rate_limit(self):

        for index in range(10):

            ShopEnquiry.objects.create(
                user=self.customer,
                shop=self.shop,
                subject=f"Test enquiry {index}",
                message="Test enquiry message",
            )

        self.authenticate(self.customer)

        response = self.client.post(
            self.url("customer-enquiry-create"),
            {
                "shop_id": self.shop.pk,
                "subject": "Another enquiry",
                "message": "Is this item available?",
            },
            format="json",
        )

        self.assertEqual(response.status_code, 429)

    # ==========================================
    # SAVED PRODUCT TESTS
    # ==========================================

    def test_36_save_product_without_duplicates(self):

        self.authenticate(self.customer)

        url = self.url(
            "saved-product-list-create"
        )

        payload = {
            "product_id": self.product.pk,
        }

        first = self.client.post(
            url,
            payload,
            format="json",
        )

        second = self.client.post(
            url,
            payload,
            format="json",
        )

        self.assertEqual(first.status_code, 201)

        self.assertEqual(second.status_code, 200)

        self.assertEqual(
            SavedProduct.objects.filter(
                user=self.customer,
                product=self.product,
            ).count(),
            1,
        )

    def test_37_saved_products_are_private(self):

        SavedProduct.objects.create(
            user=self.customer,
            product=self.product,
        )

        self.authenticate(self.other_customer)

        response = self.client.get(
            self.url("saved-product-ids")
        )

        self.assertEqual(response.status_code, 200)

        self.assertEqual(
            response.data["product_ids"],
            [],
        )

    def test_38_remove_saved_product(self):

        SavedProduct.objects.create(
            user=self.customer,
            product=self.product,
        )

        self.authenticate(self.customer)

        response = self.client.delete(
            self.url(
                "saved-product-delete",
                product_id=self.product.pk,
            )
        )

        self.assertEqual(response.status_code, 200)

        self.assertTrue(
            response.data["removed"]
        )

        self.assertFalse(
            SavedProduct.objects.filter(
                user=self.customer,
                product=self.product,
            ).exists()
        )

    def test_39_hidden_saved_product(self):

        SavedProduct.objects.create(
            user=self.customer,
            product=self.product,
        )

        self.product.status = "pending"

        self.product.save()

        self.authenticate(self.customer)

        response = self.client.get(
            self.url("saved-product-ids")
        )

        self.assertEqual(
            response.data["product_ids"],
            [],
        )

        self.assertTrue(
            SavedProduct.objects.filter(
                user=self.customer,
                product=self.product,
            ).exists()
        )

    # ==========================================
    # ADMINISTRATOR TESTS
    # ==========================================

    def test_40_admin_statistics(self):

        self.authenticate(self.admin)

        response = self.client.get(
            self.url("admin-shopping-statistics")
        )

        self.assertEqual(response.status_code, 200)

        self.assertEqual(
            response.data["statistics"]["products"]["total"],
            2,
        )

    def test_41_non_admin_access_denied(self):

        for user in (
            self.customer,
            self.owner,
        ):

            self.authenticate(user)

            response = self.client.get(
                self.url("admin-shopping-statistics")
            )

            self.assertEqual(
                response.status_code,
                403,
            )

    def test_42_admin_approve_product(self):

        self.product.status = "pending"

        self.product.save()

        self.authenticate(self.admin)

        response = self.moderate_product(
            self.product,
            "approved",
        )

        self.assertEqual(response.status_code, 200)

        self.product.refresh_from_db()

        self.assertEqual(
            self.product.status,
            "approved",
        )

    def test_43_rejection_reason_required(self):

        self.authenticate(self.admin)

        response = self.moderate_product(
            self.product,
            "rejected",
            "",
        )

        self.assertEqual(response.status_code, 400)

    def test_44_admin_reject_product(self):

        self.authenticate(self.admin)

        response = self.moderate_product(
            self.product,
            "rejected",
            "Description requires correction.",
        )

        self.assertEqual(response.status_code, 200)

        self.product.refresh_from_db()

        self.assertEqual(
            self.product.status,
            "rejected",
        )

        self.assertEqual(
            self.product.moderation_note,
            "Description requires correction.",
        )

    def test_45_stale_moderation_rejected(self):

        old_timestamp = (
            self.product.updated_at
            - timedelta(days=1)
        )

        self.authenticate(self.admin)

        response = self.client.patch(
            self.url(
                "admin-shop-product-moderate",
                product_id=self.product.pk,
            ),
            {
                "status": "approved",
                "expected_updated_at": (
                    old_timestamp.isoformat()
                ),
            },
            format="json",
        )

        self.assertEqual(response.status_code, 409)

    def test_46_unapproved_shop_product_moderation(self):

        self.business.status = "pending"

        self.business.save()

        self.authenticate(self.admin)

        response = self.moderate_product(
            self.product
        )

        self.assertEqual(response.status_code, 400)

    def test_47_admin_deactivate_category(self):

        self.authenticate(self.admin)

        response = self.client.patch(
            self.url(
                "admin-shop-category-detail",
                category_id=self.category.pk,
            ),
            {
                "is_active": False,
                "expected_updated_at": (
                    self.category.updated_at.isoformat()
                ),
            },
            format="json",
        )

        self.assertEqual(response.status_code, 200)

        self.category.refresh_from_db()

        self.assertFalse(self.category.is_active)

        self.authenticate()

        response = self.client.get(
            self.url(
                "public-product-detail",
                product_id=self.product.pk,
            )
        )

        self.assertEqual(response.status_code, 404)

    def test_48_admin_cannot_approve_expired_offer(self):

        self.offer.starts_at = (
            timezone.now() - timedelta(days=10)
        )

        self.offer.ends_at = (
            timezone.now() - timedelta(days=1)
        )

        self.offer.status = "pending"

        self.offer.save()

        self.authenticate(self.admin)

        response = self.client.patch(
            self.url(
                "admin-shop-offer-moderate",
                offer_id=self.offer.pk,
            ),
            {
                "status": "approved",
                "expected_updated_at": (
                    self.offer.updated_at.isoformat()
                ),
            },
            format="json",
        )

        self.assertEqual(response.status_code, 400)

    # ==========================================
    # AUTHENTICATION AND ACCOUNT SECURITY
    # ==========================================

    def test_49_anonymous_private_endpoints(self):

        endpoints = [
            "owner-shop-list",
            "owner-product-list-create",
            "owner-offer-list-create",
            "owner-enquiry-list",
            "customer-enquiry-list",
            "saved-product-list-create",
            "admin-shopping-statistics",
        ]

        for endpoint in endpoints:

            with self.subTest(endpoint=endpoint):

                response = self.client.get(
                    self.url(endpoint)
                )

                self.assertIn(
                    response.status_code,
                    [401, 403],
                )

    def test_50_customer_cannot_manage_products(self):

        self.authenticate(self.customer)

        response = self.client.post(
            self.url("owner-product-list-create"),
            {
                "shop_id": self.shop.pk,
                "name": "Unauthorized Product",
                "price": "100",
            },
            format="json",
        )

        self.assertEqual(response.status_code, 403)

    def test_51_inactive_owner_products_hidden(self):

        self.owner.is_active = False

        self.owner.save()

        response = self.client.get(
            self.url(
                "public-product-detail",
                product_id=self.product.pk,
            )
        )

        self.assertEqual(response.status_code, 404)

    def test_52_real_jwt_authentication(self):

        token = RefreshToken.for_user(
            self.owner
        ).access_token

        self.client.credentials(
            HTTP_AUTHORIZATION=f"Bearer {token}"
        )

        response = self.client.get(
            self.url("owner-product-list-create")
        )

        self.assertEqual(response.status_code, 200)

        self.assertEqual(response.data["count"], 1)

    def test_53_inactive_account_jwt_rejected(self):

        token = RefreshToken.for_user(
            self.owner
        ).access_token

        self.owner.is_active = False

        self.owner.save()

        self.client.credentials(
            HTTP_AUTHORIZATION=f"Bearer {token}"
        )

        response = self.client.get(
            self.url("owner-product-list-create")
        )

        self.assertIn(
            response.status_code,
            [401, 403],
        )