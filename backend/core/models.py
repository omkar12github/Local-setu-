import uuid

from decimal import Decimal

from django.conf import settings
from django.db import models, transaction
from django.contrib.auth.models import AbstractUser, BaseUserManager

from django.core.validators import (
    RegexValidator,
    MinValueValidator,
    MaxValueValidator,
)

from django.core.files.storage import FileSystemStorage
from django.db.models.signals import post_delete
from django.dispatch import receiver
from django.utils import timezone


# ==========================================
# CUSTOM USER MANAGER
# ==========================================

from .districts import JHARKHAND_DISTRICTS

class UserManager(BaseUserManager):

    def create_user(self, email, password=None, **extra_fields):

        if not email:
            raise ValueError("Email address is required.")

        email = self.normalize_email(email).strip().lower()

        extra_fields.setdefault("is_staff", False)
        extra_fields.setdefault("is_superuser", False)

        user = self.model(
            email=email,
            **extra_fields
        )

        user.set_password(password)
        user.save(using=self._db)

        return user

    def create_superuser(self, email, password=None, **extra_fields):

        extra_fields.setdefault("is_staff", True)
        extra_fields.setdefault("is_superuser", True)
        extra_fields.setdefault("role", "admin")

        if extra_fields.get("is_staff") is not True:
            raise ValueError("Superuser must have is_staff=True.")

        if extra_fields.get("is_superuser") is not True:
            raise ValueError("Superuser must have is_superuser=True.")

        if extra_fields.get("role") != "admin":
            raise ValueError("Superuser must have admin role.")

        return self.create_user(
            email,
            password,
            **extra_fields
        )


# ==========================================
# CUSTOM USER MODEL
# ==========================================

class User(AbstractUser):

    ROLE_CHOICES = [
        ("user", "Individual User"),
        ("business", "Business Owner"),
        ("admin", "Administrator"),
    ]

    DISTRICT_CHOICES = [(name, name) for name in JHARKHAND_DISTRICTS]

    username = None

    email = models.EmailField(unique=True)

    name = models.CharField(max_length=150)

    phone = models.CharField(
        max_length=15,
        blank=True
    )

    district = models.CharField(
        max_length=50,
        choices=DISTRICT_CHOICES,
        blank=True
    )

    role = models.CharField(
        max_length=20,
        choices=ROLE_CHOICES,
        default="user"
    )

    business_name = models.CharField(
        max_length=200,
        blank=True
    )

    is_verified = models.BooleanField(default=False)

    created_at = models.DateTimeField(auto_now_add=True)

    updated_at = models.DateTimeField(auto_now=True)

    USERNAME_FIELD = "email"

    REQUIRED_FIELDS = ["name"]

    objects = UserManager()

    class Meta:
        db_table = "users"
        ordering = ["-created_at"]

    def __str__(self):
        return self.email


# ==========================================
# BUSINESS MODEL
# ==========================================


# ==========================================
# BUSINESS CATEGORY MANAGEMENT
# ==========================================

class BusinessCategory(models.Model):

    code = models.CharField(
        max_length=100,
        unique=True
    )

    display_name = models.CharField(
        max_length=100
    )

    description = models.TextField(
        blank=True,
        default=""
    )

    icon = models.CharField(
        max_length=100,
        blank=True,
        default=""
    )

    is_active = models.BooleanField(
        default=True,
        db_index=True
    )

    display_order = models.PositiveIntegerField(
        default=0
    )

    created_at = models.DateTimeField(
        auto_now_add=True
    )

    updated_at = models.DateTimeField(
        auto_now=True
    )

    class Meta:
        db_table = "business_categories"
        ordering = ["display_order", "display_name"]
        verbose_name_plural = "Business Categories"

    def __str__(self):
        return self.display_name


# ==========================================
# BUSINESS SUBCATEGORY MANAGEMENT
# ==========================================

class BusinessSubcategory(models.Model):

    category = models.ForeignKey(
        BusinessCategory,
        on_delete=models.PROTECT,
        related_name="subcategories"
    )

    name = models.CharField(
        max_length=120
    )

    description = models.TextField(
        blank=True,
        default=""
    )

    is_active = models.BooleanField(
        default=True,
        db_index=True
    )

    display_order = models.PositiveIntegerField(
        default=0
    )

    created_at = models.DateTimeField(
        auto_now_add=True
    )

    updated_at = models.DateTimeField(
        auto_now=True
    )

    class Meta:

        db_table = "business_subcategories"

        ordering = ["display_order", "name"]

        verbose_name_plural = "Business Subcategories"

        constraints = [
            models.UniqueConstraint(
                fields=["category", "name"],
                name="unique_business_subcategory"
            )
        ]

        indexes = [
            models.Index(
                fields=["category", "is_active"],
                name="biz_subcat_active_idx"
            )
        ]

    def __str__(self):
        return f"{self.category.display_name} - {self.name}"


class Business(models.Model):

    CATEGORY_CHOICES = [
        ("Businesses", "Businesses"),
        ("Shopping & Retail", "Shopping & Retail"),
        ("Food", "Food"),
        ("Local Services", "Local Services"),
        ("Healthcare", "Healthcare"),
        ("Education", "Education"),
        ("Transport", "Transport"),
        ("Property", "Property"),
    ]

    DISTRICT_CHOICES = [(name, name) for name in JHARKHAND_DISTRICTS]

    STATUS_CHOICES = [
        ("pending", "Pending"),
        ("approved", "Approved"),
        ("rejected", "Rejected"),
    ]

    owner = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="businesses"
    )

    subcategories = models.ManyToManyField(
        BusinessSubcategory,
        related_name="businesses",
        blank=True,
        db_table="business_selected_subcategories"
    )

    business_name = models.CharField(max_length=200)

    category = models.CharField(
        max_length=100,
        choices=CATEGORY_CHOICES
    )

    district = models.CharField(
        max_length=50,
        choices=DISTRICT_CHOICES
    )

    town = models.CharField(max_length=100)

    locality = models.CharField(
        max_length=150,
        blank=True,
        default=""
    )

    street = models.CharField(
        max_length=150,
        blank=True,
        default=""
    )

    landmark = models.CharField(
        max_length=150,
        blank=True,
        default=""
    )

    pincode = models.CharField(
        max_length=6,
        validators=[
            RegexValidator(
                regex=r"^[1-9][0-9]{5}$",
                message="Enter a valid 6-digit pincode."
            )
        ]
    )

    phone = models.CharField(
        max_length=10,
        validators=[
            RegexValidator(
                regex=r"^[6-9][0-9]{9}$",
                message="Enter a valid 10-digit mobile number."
            )
        ]
    )

    show_public_phone = models.BooleanField(
        default=False
    )

    whatsapp_number = models.CharField(
        max_length=10,
        blank=True,
        default="",
        validators=[
            RegexValidator(
                regex=r"^[6-9][0-9]{9}$",
                message="Enter a valid WhatsApp number."
            )
        ]
    )

    show_public_whatsapp = models.BooleanField(
        default=False
    )

    show_public_address = models.BooleanField(
        default=False
    )

    email = models.EmailField(blank=True)

    address = models.TextField(max_length=500)

    description = models.TextField(max_length=2000)

    opening_time = models.TimeField(
        null=True,
        blank=True
    )

    closing_time = models.TimeField(
        null=True,
        blank=True
    )

    status = models.CharField(
        max_length=20,
        choices=STATUS_CHOICES,
        default="pending"
    )

    review_note = models.TextField(
        blank=True,
        default=""
    )

    created_at = models.DateTimeField(auto_now_add=True)

    updated_at = models.DateTimeField(auto_now=True)

    class Meta:

        db_table = "businesses"

        ordering = ["-created_at"]

        indexes = [
            models.Index(
                fields=["district", "status", "category"]
            ),
        ]

    def __str__(self):
        return self.business_name


# ==========================================
# ACCOUNT AUDIT LOG MODEL
# ==========================================

class AccountAuditLog(models.Model):

    actor = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        related_name="account_actions_performed"
    )

    target = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        related_name="account_actions_received"
    )

    action = models.CharField(max_length=30)

    reason = models.TextField(max_length=500)

    previous_state = models.JSONField(default=dict)

    new_state = models.JSONField(default=dict)

    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:

        db_table = "account_audit_logs"

        ordering = ["-created_at", "-id"]

    def __str__(self):
        return f"{self.action} - {self.created_at}"


# ==========================================
# PRIVATE BUSINESS IMAGE STORAGE
# ==========================================

def private_business_storage():

    return FileSystemStorage(
        location=settings.BASE_DIR / "private_business_images"
    )


def business_image_path(instance, filename):

    return (
        f"business_{instance.business_id}/"
        f"{uuid.uuid4().hex}.jpg"
    )


# ==========================================
# BUSINESS IMAGE MODEL
# ==========================================

class BusinessImage(models.Model):

    SLOT_CHOICES = [
        ("logo", "Business Logo"),
        ("cover", "Cover Image"),
        ("gallery1", "Gallery Image 1"),
        ("gallery2", "Gallery Image 2"),
        ("gallery3", "Gallery Image 3"),
        ("gallery4", "Gallery Image 4"),
    ]

    business = models.ForeignKey(
        Business,
        on_delete=models.CASCADE,
        related_name="images"
    )

    slot = models.CharField(
        max_length=20,
        choices=SLOT_CHOICES
    )

    file = models.FileField(
        storage=private_business_storage,
        upload_to=business_image_path,
        max_length=300
    )

    created_at = models.DateTimeField(auto_now_add=True)

    updated_at = models.DateTimeField(auto_now=True)

    class Meta:

        db_table = "business_images"

        ordering = ["slot"]

        constraints = [
            models.UniqueConstraint(
                fields=["business", "slot"],
                name="unique_business_image_slot"
            )
        ]

    def __str__(self):

        return (
            f"{self.business.business_name} - "
            f"{self.slot}"
        )


# ==========================================
# CLEAN UP DELETED BUSINESS IMAGE FILES
# ==========================================

@receiver(post_delete, sender=BusinessImage)
def delete_business_image_file(sender, instance, **kwargs):

    storage = instance.file.storage

    filename = instance.file.name

    if filename:

        transaction.on_commit(
            lambda: storage.delete(filename),
            robust=True
        )


# ==========================================
# SAVED BUSINESS MODEL
# STEP 20 - DATABASE BACKED FAVOURITES
# ==========================================

class SavedBusiness(models.Model):

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="saved_businesses"
    )

    business = models.ForeignKey(
        Business,
        on_delete=models.CASCADE,
        related_name="saved_by_users"
    )

    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:

        db_table = "saved_businesses"

        ordering = ["-created_at", "-id"]

        verbose_name = "Saved Business"

        verbose_name_plural = "Saved Businesses"

        constraints = [
            models.UniqueConstraint(
                fields=["user", "business"],
                name="unique_user_saved_business"
            ),
        ]

        indexes = [
            models.Index(
                fields=["user", "-created_at"],
                name="saved_user_created_idx"
            ),
        ]

    def __str__(self):

        return (
            f"{self.user.email} - "
            f"{self.business.business_name}"
        )


# ==========================================
# BUSINESS REVIEW MODEL
# STEP 21 - RATINGS AND REVIEWS
# ==========================================

class BusinessReview(models.Model):

    class Status(models.TextChoices):

        PENDING = "pending", "Pending"

        APPROVED = "approved", "Approved"

        REJECTED = "rejected", "Rejected"

    business = models.ForeignKey(
        Business,
        on_delete=models.CASCADE,
        related_name="reviews",
    )

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="business_reviews",
    )

    rating = models.PositiveSmallIntegerField(
        validators=[
            MinValueValidator(1),
            MaxValueValidator(5),
        ]
    )

    comment = models.TextField(
        max_length=2000,
        blank=True,
        default="",
    )

    status = models.CharField(
        max_length=20,
        choices=Status.choices,
        default=Status.PENDING,
    )

    moderation_note = models.TextField(
        max_length=1000,
        blank=True,
        default="",
    )

    created_at = models.DateTimeField(auto_now_add=True)

    updated_at = models.DateTimeField(auto_now=True)

    class Meta:

        db_table = "business_reviews"

        ordering = ["-created_at", "-id"]

        verbose_name = "Business Review"

        verbose_name_plural = "Business Reviews"

        constraints = [

            models.UniqueConstraint(
                fields=["business", "user"],
                name="unique_business_user_review",
            ),

            models.CheckConstraint(
                condition=models.Q(
                    rating__gte=1,
                    rating__lte=5,
                ),
                name="valid_business_review_rating",
            ),

            models.CheckConstraint(
                condition=models.Q(
                    status__in=[
                        "pending",
                        "approved",
                        "rejected",
                    ]
                ),
                name="valid_business_review_status",
            ),
        ]

        indexes = [

            models.Index(
                fields=[
                    "business",
                    "status",
                    "-created_at",
                ],
                name="review_business_status_idx",
            ),

            models.Index(
                fields=["user", "-created_at"],
                name="review_user_created_idx",
            ),

            models.Index(
                fields=["status", "-created_at"],
                name="review_status_created_idx",
            ),
        ]

    def __str__(self):

        return (
            f"{self.business.business_name} - "
            f"{self.rating}/5 - "
            f"{self.user.email}"
        )


# ==========================================
# BUSINESS OWNER REVIEW REPLY MODEL
# ==========================================

class ReviewReply(models.Model):

    class Status(models.TextChoices):

        PENDING = "pending", "Pending"

        APPROVED = "approved", "Approved"

        REJECTED = "rejected", "Rejected"

    review = models.OneToOneField(
        BusinessReview,
        on_delete=models.CASCADE,
        related_name="owner_reply",
    )

    owner = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="business_review_replies",
    )

    reply = models.TextField(max_length=2000)

    status = models.CharField(
        max_length=20,
        choices=Status.choices,
        default=Status.PENDING,
    )

    moderation_note = models.TextField(
        max_length=1000,
        blank=True,
        default="",
    )

    created_at = models.DateTimeField(auto_now_add=True)

    updated_at = models.DateTimeField(auto_now=True)

    class Meta:

        db_table = "review_replies"

        ordering = ["-created_at", "-id"]

        verbose_name = "Review Reply"

        verbose_name_plural = "Review Replies"

        constraints = [

            models.CheckConstraint(
                condition=models.Q(
                    status__in=[
                        "pending",
                        "approved",
                        "rejected",
                    ]
                ),
                name="valid_review_reply_status",
            ),
        ]

        indexes = [

            models.Index(
                fields=["owner", "-created_at"],
                name="reply_owner_created_idx",
            ),

            models.Index(
                fields=["status", "-created_at"],
                name="reply_status_created_idx",
            ),
        ]

    def __str__(self):

        return (
            f"Owner reply to review "
            f"#{self.review_id}"
        )


# ==========================================
# REVIEW REPORT MODEL
# ==========================================

class ReviewReport(models.Model):

    class Reason(models.TextChoices):

        SPAM = "spam", "Spam or Fake Review"

        ABUSIVE = "abusive", "Abusive Language"

        HARASSMENT = "harassment", "Harassment"

        MISLEADING = "misleading", "Misleading Information"

        PRIVATE_INFORMATION = (
            "private_information",
            "Personal or Private Information",
        )

        IRRELEVANT = "irrelevant", "Irrelevant Content"

        OTHER = "other", "Other"

    class Status(models.TextChoices):

        PENDING = "pending", "Pending"

        RESOLVED = "resolved", "Resolved"

        DISMISSED = "dismissed", "Dismissed"

    review = models.ForeignKey(
        BusinessReview,
        on_delete=models.CASCADE,
        related_name="reports",
    )

    reporter = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="submitted_review_reports",
    )

    reason = models.CharField(
        max_length=30,
        choices=Reason.choices,
    )

    description = models.TextField(
        max_length=1000,
        blank=True,
        default="",
    )

    status = models.CharField(
        max_length=20,
        choices=Status.choices,
        default=Status.PENDING,
    )

    resolution_note = models.TextField(
        max_length=1000,
        blank=True,
        default="",
    )

    resolved_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="resolved_review_reports",
    )

    resolved_at = models.DateTimeField(
        null=True,
        blank=True,
    )

    created_at = models.DateTimeField(auto_now_add=True)

    updated_at = models.DateTimeField(auto_now=True)

    class Meta:

        db_table = "review_reports"

        ordering = ["-created_at", "-id"]

        verbose_name = "Review Report"

        verbose_name_plural = "Review Reports"

        constraints = [

            models.UniqueConstraint(
                fields=["review", "reporter"],
                name="unique_user_review_report",
            ),

            models.CheckConstraint(
                condition=models.Q(
                    status__in=[
                        "pending",
                        "resolved",
                        "dismissed",
                    ]
                ),
                name="valid_review_report_status",
            ),

            models.CheckConstraint(
                condition=models.Q(
                    reason__in=[
                        "spam",
                        "abusive",
                        "harassment",
                        "misleading",
                        "private_information",
                        "irrelevant",
                        "other",
                    ]
                ),
                name="valid_review_report_reason",
            ),
        ]

        indexes = [

            models.Index(
                fields=["status", "-created_at"],
                name="report_status_created_idx",
            ),

            models.Index(
                fields=["reporter", "-created_at"],
                name="report_user_created_idx",
            ),
        ]

    def __str__(self):

        return (
            f"Report #{self.pk} - "
            f"Review #{self.review_id} - "
            f"{self.reason}"
        )


# ==========================================
# STEP 22 - SHOPPING & RETAIL MODULE
# ==========================================


# ==========================================
# COMMON SHOPPING MODERATION STATUS
# ==========================================

class ShopModerationStatus(models.TextChoices):

    PENDING = "pending", "Pending"

    APPROVED = "approved", "Approved"

    REJECTED = "rejected", "Rejected"


# ==========================================
# 1. SHOP CATEGORY MODEL
# ==========================================

class ShopCategory(models.Model):

    name = models.CharField(
        max_length=100,
        unique=True,
    )

    slug = models.SlugField(
        max_length=100,
        unique=True,
    )

    icon = models.CharField(
        max_length=50,
        blank=True,
        default="store",
    )

    description = models.TextField(
        max_length=500,
        blank=True,
        default="",
    )

    sort_order = models.PositiveSmallIntegerField(
        default=0,
    )

    is_active = models.BooleanField(
        default=True,
    )

    created_at = models.DateTimeField(auto_now_add=True)

    updated_at = models.DateTimeField(auto_now=True)

    class Meta:

        db_table = "shop_categories"

        ordering = ["sort_order", "name"]

        verbose_name_plural = "Shop categories"

    def __str__(self):
        return self.name


# ==========================================
# 2. SHOP PROFILE MODEL
# ==========================================

class ShopProfile(models.Model):

    business = models.OneToOneField(
        Business,
        on_delete=models.CASCADE,
        related_name="shop_profile",
    )

    category = models.ForeignKey(
        ShopCategory,
        on_delete=models.PROTECT,
        related_name="shops",
    )

    tagline = models.CharField(
        max_length=200,
        blank=True,
        default="",
    )

    established_year = models.PositiveSmallIntegerField(
        null=True,
        blank=True,
    )

    home_delivery_available = models.BooleanField(
        default=False,
    )

    store_pickup_available = models.BooleanField(
        default=True,
    )

    is_active = models.BooleanField(
        default=True,
    )

    created_at = models.DateTimeField(auto_now_add=True)

    updated_at = models.DateTimeField(auto_now=True)

    class Meta:

        db_table = "shop_profiles"

        ordering = ["-created_at", "-id"]

        indexes = [

            models.Index(
                fields=["category", "is_active"],
                name="shop_cat_active_idx",
            ),
        ]

    def __str__(self):
        return self.business.business_name


# ==========================================
# 3. SHOP PRODUCT MODEL
# ==========================================

class ShopProduct(models.Model):

    class StockStatus(models.TextChoices):

        IN_STOCK = "in_stock", "In Stock"

        OUT_OF_STOCK = "out_of_stock", "Out of Stock"

        ON_REQUEST = "on_request", "Available on Request"

    shop = models.ForeignKey(
        ShopProfile,
        on_delete=models.CASCADE,
        related_name="products",
    )

    name = models.CharField(max_length=200)

    product_type = models.CharField(
        max_length=100,
        blank=True,
        default="",
    )

    brand = models.CharField(
        max_length=100,
        blank=True,
        default="",
    )

    sku = models.CharField(
        max_length=100,
        blank=True,
        default="",
    )

    description = models.TextField(
        max_length=3000,
        blank=True,
        default="",
    )

    price = models.DecimalField(
        max_digits=12,
        decimal_places=2,
        validators=[
            MinValueValidator(Decimal("0.00")),
        ],
    )

    discounted_price = models.DecimalField(
        max_digits=12,
        decimal_places=2,
        null=True,
        blank=True,
        validators=[
            MinValueValidator(Decimal("0.00")),
        ],
    )

    stock_status = models.CharField(
        max_length=20,
        choices=StockStatus.choices,
        default=StockStatus.IN_STOCK,
    )

    is_active = models.BooleanField(default=True)

    status = models.CharField(
        max_length=20,
        choices=ShopModerationStatus.choices,
        default=ShopModerationStatus.PENDING,
    )

    moderation_note = models.TextField(
        max_length=1000,
        blank=True,
        default="",
    )

    created_at = models.DateTimeField(auto_now_add=True)

    updated_at = models.DateTimeField(auto_now=True)

    class Meta:

        db_table = "shop_products"

        ordering = ["-created_at", "-id"]

        indexes = [

            models.Index(
                fields=["shop", "status", "is_active"],
                name="shop_prod_visibility_idx",
            ),

            models.Index(
                fields=["status", "-created_at"],
                name="shop_prod_status_idx",
            ),

            models.Index(
                fields=["shop", "stock_status"],
                name="shop_prod_stock_idx",
            ),
        ]

        constraints = [

            models.CheckConstraint(
                condition=models.Q(price__gte=0),
                name="shop_product_price_valid",
            ),

            models.CheckConstraint(
                condition=(
                    models.Q(discounted_price__isnull=True)
                    |
                    (
                        models.Q(discounted_price__gte=0)
                        &
                        models.Q(
                            discounted_price__lte=models.F("price")
                        )
                    )
                ),
                name="shop_product_discount_valid",
            ),

            models.CheckConstraint(
                condition=models.Q(
                    status__in=[
                        "pending",
                        "approved",
                        "rejected",
                    ]
                ),
                name="shop_product_status_valid",
            ),

            models.CheckConstraint(
                condition=models.Q(
                    stock_status__in=[
                        "in_stock",
                        "out_of_stock",
                        "on_request",
                    ]
                ),
                name="shop_product_stock_valid",
            ),

            models.UniqueConstraint(
                fields=["shop", "sku"],
                condition=~models.Q(sku=""),
                name="unique_shop_product_sku",
            ),
        ]

    @property
    def selling_price(self):

        if self.discounted_price is not None:
            return self.discounted_price

        return self.price

    @property
    def discount_percentage(self):

        if self.discounted_price is None or self.price <= 0:
            return 0

        discount = (
            (self.price - self.discounted_price)
            / self.price
        ) * Decimal("100")

        return int(round(discount))

    def __str__(self):
        return self.name


# ==========================================
# PRIVATE SHOP PRODUCT IMAGE STORAGE
# ==========================================

def shop_product_image_storage():

    return FileSystemStorage(
        location=(
            settings.BASE_DIR
            / "private_shop_product_images"
        ),
    )


def shop_product_image_upload_path(instance, filename):

    return (
        f"product_{instance.product_id}/"
        f"{uuid.uuid4().hex}.jpg"
    )


# ==========================================
# 4. SHOP PRODUCT IMAGE MODEL
# ==========================================

class ShopProductImage(models.Model):

    class Slot(models.IntegerChoices):

        IMAGE_1 = 1, "Main Image"

        IMAGE_2 = 2, "Gallery Image 1"

        IMAGE_3 = 3, "Gallery Image 2"

        IMAGE_4 = 4, "Gallery Image 3"

        IMAGE_5 = 5, "Gallery Image 4"

    product = models.ForeignKey(
        ShopProduct,
        on_delete=models.CASCADE,
        related_name="images",
    )

    slot = models.PositiveSmallIntegerField(
        choices=Slot.choices,
    )

    image = models.FileField(
        storage=shop_product_image_storage,
        upload_to=shop_product_image_upload_path,
        max_length=255,
    )

    alt_text = models.CharField(
        max_length=200,
        blank=True,
        default="",
    )

    created_at = models.DateTimeField(auto_now_add=True)

    updated_at = models.DateTimeField(auto_now=True)

    class Meta:

        db_table = "shop_product_images"

        ordering = ["slot", "id"]

        constraints = [

            models.UniqueConstraint(
                fields=["product", "slot"],
                name="unique_shop_product_img_slot",
            ),

            models.CheckConstraint(
                condition=models.Q(
                    slot__gte=1,
                    slot__lte=5,
                ),
                name="shop_product_img_slot_valid",
            ),
        ]

    def __str__(self):

        return (
            f"{self.product.name} - "
            f"Image {self.slot}"
        )


# ==========================================
# CLEAN UP DELETED PRODUCT IMAGE FILES
# ==========================================

@receiver(post_delete, sender=ShopProductImage)
def delete_shop_product_image(sender, instance, using, **kwargs):

    if instance.image and instance.image.name:

        storage = instance.image.storage

        name = instance.image.name

        transaction.on_commit(
            lambda: storage.delete(name),
            using=using,
            robust=True,
        )


# ==========================================
# 5. SHOP OFFER MODEL
# ==========================================

class ShopOffer(models.Model):

    shop = models.ForeignKey(
        ShopProfile,
        on_delete=models.CASCADE,
        related_name="offers",
    )

    title = models.CharField(max_length=200)

    description = models.TextField(max_length=2000)

    terms_and_conditions = models.TextField(
        max_length=2000,
        blank=True,
        default="",
    )

    starts_at = models.DateTimeField(
        default=timezone.now,
    )

    ends_at = models.DateTimeField()

    is_active = models.BooleanField(default=True)

    status = models.CharField(
        max_length=20,
        choices=ShopModerationStatus.choices,
        default=ShopModerationStatus.PENDING,
    )

    moderation_note = models.TextField(
        max_length=1000,
        blank=True,
        default="",
    )

    created_at = models.DateTimeField(auto_now_add=True)

    updated_at = models.DateTimeField(auto_now=True)

    class Meta:

        db_table = "shop_offers"

        ordering = ["-created_at", "-id"]

        indexes = [

            models.Index(
                fields=["shop", "status", "ends_at"],
                name="shop_offer_visibility_idx",
            ),
        ]

        constraints = [

            models.CheckConstraint(
                condition=models.Q(
                    ends_at__gt=models.F("starts_at")
                ),
                name="shop_offer_dates_valid",
            ),

            models.CheckConstraint(
                condition=models.Q(
                    status__in=[
                        "pending",
                        "approved",
                        "rejected",
                    ]
                ),
                name="shop_offer_status_valid",
            ),
        ]

    @property
    def is_current(self):

        now = timezone.now()

        return (
            self.is_active
            and self.status == ShopModerationStatus.APPROVED
            and self.starts_at <= now < self.ends_at
        )

    def __str__(self):
        return self.title


# ==========================================
# 6. SHOP ENQUIRY MODEL
# ==========================================

class ShopEnquiry(models.Model):

    class Status(models.TextChoices):

        PENDING = "pending", "Pending"

        RESPONDED = "responded", "Responded"

        CLOSED = "closed", "Closed"

    shop = models.ForeignKey(
        ShopProfile,
        on_delete=models.CASCADE,
        related_name="enquiries",
    )

    product = models.ForeignKey(
        ShopProduct,
        on_delete=models.SET_NULL,
        related_name="enquiries",
        null=True,
        blank=True,
    )

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="shop_enquiries",
    )

    subject = models.CharField(max_length=200)

    message = models.TextField(max_length=1000)

    owner_reply = models.TextField(
        max_length=1000,
        blank=True,
        default="",
    )

    status = models.CharField(
        max_length=20,
        choices=Status.choices,
        default=Status.PENDING,
    )

    responded_at = models.DateTimeField(
        null=True,
        blank=True,
    )

    created_at = models.DateTimeField(auto_now_add=True)

    updated_at = models.DateTimeField(auto_now=True)

    class Meta:

        db_table = "shop_enquiries"

        ordering = ["-created_at", "-id"]

        verbose_name_plural = "Shop enquiries"

        indexes = [

            models.Index(
                fields=["shop", "status", "-created_at"],
                name="shop_enquiry_status_idx",
            ),

            models.Index(
                fields=["user", "-created_at"],
                name="shop_enquiry_user_idx",
            ),
        ]

        constraints = [

            models.CheckConstraint(
                condition=models.Q(
                    status__in=[
                        "pending",
                        "responded",
                        "closed",
                    ]
                ),
                name="shop_enquiry_status_valid",
            ),
        ]

    def __str__(self):

        return f"{self.subject} - {self.status}"


# ==========================================
# 7. SAVED PRODUCT MODEL
# ==========================================

class SavedProduct(models.Model):

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="saved_shop_products",
    )

    product = models.ForeignKey(
        ShopProduct,
        on_delete=models.CASCADE,
        related_name="saved_by_users",
    )

    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:

        db_table = "saved_products"

        ordering = ["-created_at", "-id"]

        constraints = [

            models.UniqueConstraint(
                fields=["user", "product"],
                name="unique_user_saved_product",
            ),
        ]

        indexes = [

            models.Index(
                fields=["user", "-created_at"],
                name="saved_product_user_idx",
            ),
        ]

    def __str__(self):

        return f"Saved product #{self.product_id}"
    # ==========================================
# JOBS & EMPLOYMENT MODULE
# ==========================================

from .job_models import (
    JobCategory,
    EmployerProfile,
    JobPosting,
    JobSeekerProfile,
    JobSeekerResume,
    JobApplication,
    JobApplicationHistory,
    SavedJob,
    JobReport,
)


# ==========================================
# PHASE 06 - DISTRICT MANAGEMENT
# ==========================================

class DistrictProfile(models.Model):

    DISTRICT_CHOICES = [
        (name, name)
        for name in JHARKHAND_DISTRICTS
    ]

    district = models.CharField(
        max_length=50,
        choices=DISTRICT_CHOICES,
        unique=True
    )

    description = models.TextField(
        max_length=1500,
        blank=True,
        default=""
    )

    image_data = models.BinaryField(
        null=True,
        blank=True,
        editable=False
    )

    image_alt = models.CharField(
        max_length=200,
        blank=True,
        default=""
    )

    image_version = models.PositiveIntegerField(
        default=0
    )

    updated_by = models.ForeignKey(
        User,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="district_updates"
    )

    created_at = models.DateTimeField(
        auto_now_add=True
    )

    updated_at = models.DateTimeField(
        auto_now=True
    )

    class Meta:
        db_table = "district_profiles"
        ordering = ["district"]

    def __str__(self):
        return self.district


# ==========================================
# PHASE 11 - PROPERTY MARKETPLACE
# ==========================================

from .property_models import (
    PropertyCategory,
    PropertyAmenity,
    PropertyListing,
    PropertyImage,
    PropertyEnquiry,
    SavedProperty,
    PropertyReport,
    PropertyModerationLog,
)

from .support_models import SupportContact, SupportTicket, SupportMessage

# ==========================================
# PHASE 25 FESTIVAL CAMPAIGNS
# ==========================================

from .campaign_models import FestivalCampaign


# ==========================================
# PHASE 26 - BUSINESS PRICING
# ==========================================

from .pricing_models import (
    BusinessPlan,
    BusinessPlanHistory,
)

from .plan_interest import BusinessPlanInterest

from .festival_offer_models import FestivalOffer
