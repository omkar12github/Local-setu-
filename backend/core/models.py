import uuid

from django.conf import settings
from django.db import models, transaction
from django.contrib.auth.models import AbstractUser, BaseUserManager
from django.core.validators import RegexValidator
from django.core.files.storage import FileSystemStorage
from django.db.models.signals import post_delete
from django.dispatch import receiver


# ==========================================
# CUSTOM USER MANAGER
# ==========================================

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

    DISTRICT_CHOICES = [
        ("Palamu", "Palamu"),
        ("Garhwa", "Garhwa"),
    ]

    username = None

    email = models.EmailField(
        unique=True
    )

    name = models.CharField(
        max_length=150
    )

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

    is_verified = models.BooleanField(
        default=False
    )

    created_at = models.DateTimeField(
        auto_now_add=True
    )

    updated_at = models.DateTimeField(
        auto_now=True
    )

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

class Business(models.Model):

    CATEGORY_CHOICES = [
        ("Businesses", "Businesses"),
        ("Food", "Food"),
        ("Local Services", "Local Services"),
        ("Healthcare", "Healthcare"),
        ("Education", "Education"),
        ("Transport", "Transport"),
        ("Property", "Property"),
    ]

    DISTRICT_CHOICES = [
        ("Palamu", "Palamu"),
        ("Garhwa", "Garhwa"),
    ]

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

    business_name = models.CharField(
        max_length=200
    )

    category = models.CharField(
        max_length=100,
        choices=CATEGORY_CHOICES
    )

    district = models.CharField(
        max_length=50,
        choices=DISTRICT_CHOICES
    )

    town = models.CharField(
        max_length=100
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

    email = models.EmailField(
        blank=True
    )

    address = models.TextField(
        max_length=500
    )

    description = models.TextField(
        max_length=2000
    )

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

    created_at = models.DateTimeField(
        auto_now_add=True
    )

    updated_at = models.DateTimeField(
        auto_now=True
    )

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

    action = models.CharField(
        max_length=30
    )

    reason = models.TextField(
        max_length=500
    )

    previous_state = models.JSONField(
        default=dict
    )

    new_state = models.JSONField(
        default=dict
    )

    created_at = models.DateTimeField(
        auto_now_add=True
    )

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

    created_at = models.DateTimeField(
        auto_now_add=True
    )

    updated_at = models.DateTimeField(
        auto_now=True
    )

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
# CLEAN UP DELETED IMAGE FILES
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

    created_at = models.DateTimeField(
        auto_now_add=True
    )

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