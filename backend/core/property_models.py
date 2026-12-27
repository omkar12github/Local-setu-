from decimal import Decimal

from django.conf import settings
from django.core.exceptions import ValidationError
from django.core.validators import MinValueValidator, RegexValidator
from django.db import models
from django.db.models import Q

from .districts import JHARKHAND_DISTRICTS


DISTRICT_CHOICES = [
    (name, name)
    for name in JHARKHAND_DISTRICTS
]


# ==========================================
# PROPERTY CATEGORY
# ==========================================

class PropertyCategory(models.Model):

    name = models.CharField(
        max_length=100,
        unique=True,
    )

    slug = models.SlugField(
        max_length=120,
        unique=True,
    )

    description = models.TextField(
        max_length=1000,
        blank=True,
    )

    icon = models.CharField(
        max_length=80,
        blank=True,
    )

    is_active = models.BooleanField(default=True)

    display_order = models.PositiveIntegerField(default=0)

    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = "property_categories"
        ordering = ["display_order", "name"]

    def __str__(self):
        return self.name


# ==========================================
# PROPERTY AMENITIES
# ==========================================

class PropertyAmenity(models.Model):

    name = models.CharField(
        max_length=100,
        unique=True,
    )

    slug = models.SlugField(
        max_length=120,
        unique=True,
    )

    icon = models.CharField(
        max_length=80,
        blank=True,
    )

    is_active = models.BooleanField(default=True)

    class Meta:
        db_table = "property_amenities"
        ordering = ["name"]

    def __str__(self):
        return self.name


# ==========================================
# PROPERTY LISTING
# ==========================================

class PropertyListing(models.Model):

    class Purpose(models.TextChoices):
        RENT = "rent", "For Rent"
        SALE = "sale", "For Sale"

    class Status(models.TextChoices):
        DRAFT = "draft", "Draft"
        PENDING = "pending", "Pending Approval"
        APPROVED = "approved", "Approved"
        REJECTED = "rejected", "Rejected"
        RENTED = "rented", "Rented"
        SOLD = "sold", "Sold"
        SUSPENDED = "suspended", "Suspended"
        ARCHIVED = "archived", "Archived"

    class Furnishing(models.TextChoices):
        FURNISHED = "furnished", "Fully Furnished"
        SEMI = "semi_furnished", "Semi Furnished"
        UNFURNISHED = "unfurnished", "Unfurnished"
        NA = "na", "Not Applicable"

    class AreaUnit(models.TextChoices):
        SQFT = "sqft", "Square Feet"
        SQM = "sqm", "Square Metres"
        ACRE = "acre", "Acre"
        DECIMAL = "decimal", "Decimal"

    class RentPeriod(models.TextChoices):
        MONTH = "monthly", "Monthly"
        YEAR = "yearly", "Yearly"
        DAY = "daily", "Daily"

    business = models.ForeignKey(
        "core.Business",
        on_delete=models.PROTECT,
        related_name="property_listings",
    )

    category = models.ForeignKey(
        PropertyCategory,
        on_delete=models.PROTECT,
        related_name="listings",
    )

    title = models.CharField(max_length=200)

    description = models.TextField(max_length=5000)

    purpose = models.CharField(
        max_length=15,
        choices=Purpose.choices,
    )

    district = models.CharField(
        max_length=50,
        choices=DISTRICT_CHOICES,
    )

    town = models.CharField(max_length=100)

    locality = models.CharField(max_length=150)

    address = models.TextField(
        max_length=500,
        blank=True,
    )

    pincode = models.CharField(
        max_length=6,
        validators=[
            RegexValidator(
                r"^[1-9][0-9]{5}$",
                "Enter a valid six-digit pincode.",
            )
        ],
    )

    show_public_address = models.BooleanField(
        default=False,
    )

    price = models.DecimalField(
        max_digits=15,
        decimal_places=2,
        validators=[
            MinValueValidator(Decimal("1.00"))
        ],
    )

    rent_period = models.CharField(
        max_length=15,
        choices=RentPeriod.choices,
        blank=True,
        default="",
    )

    security_deposit = models.DecimalField(
        max_digits=15,
        decimal_places=2,
        default=Decimal("0.00"),
        validators=[
            MinValueValidator(Decimal("0.00"))
        ],
    )

    maintenance_charge = models.DecimalField(
        max_digits=12,
        decimal_places=2,
        default=Decimal("0.00"),
        validators=[
            MinValueValidator(Decimal("0.00"))
        ],
    )

    negotiable = models.BooleanField(default=False)

    area = models.DecimalField(
        max_digits=12,
        decimal_places=2,
        null=True,
        blank=True,
        validators=[
            MinValueValidator(Decimal("0.01"))
        ],
    )

    area_unit = models.CharField(
        max_length=15,
        choices=AreaUnit.choices,
        default=AreaUnit.SQFT,
    )

    bedrooms = models.PositiveSmallIntegerField(
        null=True,
        blank=True,
    )

    bathrooms = models.PositiveSmallIntegerField(
        null=True,
        blank=True,
    )

    balconies = models.PositiveSmallIntegerField(
        null=True,
        blank=True,
    )

    floor_number = models.SmallIntegerField(
        null=True,
        blank=True,
    )

    total_floors = models.PositiveSmallIntegerField(
        null=True,
        blank=True,
    )

    furnishing = models.CharField(
        max_length=25,
        choices=Furnishing.choices,
        default=Furnishing.NA,
    )

    amenities = models.ManyToManyField(
        PropertyAmenity,
        related_name="properties",
        blank=True,
    )

    available_from = models.DateField(
        null=True,
        blank=True,
    )

    status = models.CharField(
        max_length=20,
        choices=Status.choices,
        default=Status.DRAFT,
    )

    rejection_reason = models.TextField(
        max_length=1000,
        blank=True,
    )

    reviewed_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        related_name="reviewed_properties",
        null=True,
        blank=True,
    )

    reviewed_at = models.DateTimeField(
        null=True,
        blank=True,
    )

    published_at = models.DateTimeField(
        null=True,
        blank=True,
    )

    is_featured = models.BooleanField(default=False)

    view_count = models.PositiveBigIntegerField(default=0)

    created_at = models.DateTimeField(auto_now_add=True)

    updated_at = models.DateTimeField(auto_now=True)

    class Meta:

        db_table = "property_listings"

        ordering = ["-created_at", "-id"]

        indexes = [
            models.Index(
                fields=["district", "status", "purpose"],
                name="prop_district_status_idx",
            ),
            models.Index(
                fields=["category", "status", "price"],
                name="prop_category_price_idx",
            ),
            models.Index(
                fields=["business", "status"],
                name="prop_business_status_idx",
            ),
            models.Index(
                fields=["status", "-published_at"],
                name="prop_published_idx",
            ),
        ]

        constraints = [
            models.CheckConstraint(
                condition=Q(price__gt=0),
                name="prop_price_positive",
            ),
            models.CheckConstraint(
                condition=Q(security_deposit__gte=0),
                name="prop_deposit_positive",
            ),
            models.CheckConstraint(
                condition=Q(maintenance_charge__gte=0),
                name="prop_maintenance_positive",
            ),
            models.CheckConstraint(
                condition=Q(area__isnull=True) | Q(area__gt=0),
                name="prop_area_positive",
            ),
            models.CheckConstraint(
                condition=(
                    Q(
                        purpose="rent",
                        rent_period__in=[
                            "monthly", "yearly", "daily"
                        ],
                    )
                    |
                    Q(
                        purpose="sale",
                        rent_period="",
                        security_deposit=0,
                    )
                ),
                name="prop_valid_rent_terms",
            ),
            models.CheckConstraint(
                condition=(
                    ~Q(status="sold") | Q(purpose="sale")
                ) & (
                    ~Q(status="rented") | Q(purpose="rent")
                ),
                name="prop_valid_final_status",
            ),
        ]

    def clean(self):

        super().clean()

        errors = {}

        if self.purpose == self.Purpose.RENT:
            if not self.rent_period:
                errors["rent_period"] = (
                    "Rental period is required."
                )

        if self.purpose == self.Purpose.SALE:
            if self.rent_period:
                errors["rent_period"] = (
                    "Sale properties cannot have a rental period."
                )

            if self.security_deposit:
                errors["security_deposit"] = (
                    "Sale properties cannot have a rental deposit."
                )

        if (
            self.floor_number is not None
            and self.total_floors is not None
            and self.floor_number > self.total_floors
        ):
            errors["floor_number"] = (
                "Floor number exceeds total floors."
            )

        if (
            self.status == self.Status.REJECTED
            and not self.rejection_reason.strip()
        ):
            errors["rejection_reason"] = (
                "A rejection reason is required."
            )

        if errors:
            raise ValidationError(errors)

    def __str__(self):
        return self.title


# ==========================================
# PROPERTY IMAGES
# ==========================================

class PropertyImage(models.Model):

    listing = models.ForeignKey(
        PropertyListing,
        on_delete=models.CASCADE,
        related_name="images",
    )

    storage_key = models.CharField(
        max_length=500,
        unique=True,
    )

    alt_text = models.CharField(
        max_length=200,
        blank=True,
    )

    display_order = models.PositiveIntegerField(default=0)

    is_cover = models.BooleanField(default=False)

    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:

        db_table = "property_images"

        ordering = ["display_order", "id"]

        constraints = [
            models.UniqueConstraint(
                fields=["listing"],
                condition=Q(is_cover=True),
                name="prop_one_cover_image",
            ),
        ]

    def __str__(self):
        return f"Image for property {self.listing_id}"


# ==========================================
# PROPERTY ENQUIRIES
# ==========================================

class PropertyEnquiry(models.Model):

    class Status(models.TextChoices):
        NEW = "new", "New"
        CONTACTED = "contacted", "Contacted"
        VISIT = "visit_scheduled", "Visit Scheduled"
        CLOSED = "closed", "Closed"

    listing = models.ForeignKey(
        PropertyListing,
        on_delete=models.CASCADE,
        related_name="enquiries",
    )

    customer = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="property_enquiries",
    )

    message = models.TextField(max_length=1500)

    status = models.CharField(
        max_length=25,
        choices=Status.choices,
        default=Status.NEW,
    )

    preferred_visit_date = models.DateField(
        null=True,
        blank=True,
    )

    created_at = models.DateTimeField(auto_now_add=True)

    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "property_enquiries"
        ordering = ["-created_at"]

    def __str__(self):
        return f"Property enquiry #{self.pk}"


# ==========================================
# SAVED PROPERTIES
# ==========================================

class SavedProperty(models.Model):

    customer = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="saved_properties",
    )

    listing = models.ForeignKey(
        PropertyListing,
        on_delete=models.CASCADE,
        related_name="saved_by",
    )

    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:

        db_table = "saved_properties"

        ordering = ["-created_at"]

        constraints = [
            models.UniqueConstraint(
                fields=["customer", "listing"],
                name="unique_saved_property",
            ),
        ]

    def __str__(self):
        return f"Saved property {self.listing_id}"


# ==========================================
# PROPERTY REPORTS
# ==========================================

class PropertyReport(models.Model):

    class Reason(models.TextChoices):
        FAKE = "fake", "Fake Listing"
        FRAUD = "fraud", "Suspected Fraud"
        PRICE = "price", "Incorrect Price"
        UNAVAILABLE = "unavailable", "Unavailable Property"
        DUPLICATE = "duplicate", "Duplicate Listing"
        OTHER = "other", "Other"

    class Status(models.TextChoices):
        PENDING = "pending", "Pending"
        RESOLVED = "resolved", "Resolved"
        DISMISSED = "dismissed", "Dismissed"

    listing = models.ForeignKey(
        PropertyListing,
        on_delete=models.CASCADE,
        related_name="reports",
    )

    reporter = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="property_reports",
    )

    reason = models.CharField(
        max_length=25,
        choices=Reason.choices,
    )

    description = models.TextField(
        max_length=1500,
        blank=True,
    )

    status = models.CharField(
        max_length=20,
        choices=Status.choices,
        default=Status.PENDING,
    )

    reviewed_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        related_name="reviewed_property_reports",
        null=True,
        blank=True,
    )

    reviewed_at = models.DateTimeField(
        null=True,
        blank=True,
    )

    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = "property_reports"
        ordering = ["-created_at"]

    def __str__(self):
        return f"Property report #{self.pk}"


# ==========================================
# PROPERTY MODERATION HISTORY
# ==========================================

class PropertyModerationLog(models.Model):

    listing = models.ForeignKey(
        PropertyListing,
        on_delete=models.PROTECT,
        related_name="moderation_logs",
    )

    moderator = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        related_name="property_moderation_logs",
        null=True,
        blank=True,
    )

    previous_status = models.CharField(
        max_length=20,
        choices=PropertyListing.Status.choices,
    )

    new_status = models.CharField(
        max_length=20,
        choices=PropertyListing.Status.choices,
    )

    reason = models.TextField(
        max_length=1500,
        blank=True,
    )

    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = "property_moderation_logs"
        ordering = ["-created_at"]

    def __str__(self):
        return f"Property moderation #{self.pk}"