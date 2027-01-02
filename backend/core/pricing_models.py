from decimal import Decimal, ROUND_HALF_UP

from django.conf import settings
from django.core.exceptions import ValidationError
from django.core.validators import (
    MinValueValidator,
    MaxValueValidator,
)
from django.db import models
from django.db.models import Q

from .districts import JHARKHAND_DISTRICTS


# ==========================================
# PHASE 26 - BUSINESS PRICING
# ==========================================

class BusinessPlan(models.Model):

    BILLING_CHOICES = [
        ("monthly", "Monthly"),
        ("quarterly", "Quarterly"),
        ("half_yearly", "Half Yearly"),
        ("yearly", "Yearly"),
        ("lifetime", "Lifetime"),
    ]

    ANALYTICS_CHOICES = [
        ("none", "Disabled"),
        ("basic", "Basic"),
        ("advanced", "Advanced"),
    ]

    DISTRICT_CHOICES = [
        (name, name)
        for name in JHARKHAND_DISTRICTS
    ]

    name = models.CharField(
        max_length=80
    )

    code = models.SlugField(
        max_length=80,
        unique=True
    )

    description = models.TextField(
        max_length=600,
        blank=True,
        default=""
    )

    # ======================================
    # PRICING
    # ======================================

    registration_price = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        default=Decimal("0.00"),
        validators=[
            MinValueValidator(Decimal("0.00"))
        ]
    )

    renewal_price = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        default=Decimal("0.00"),
        validators=[
            MinValueValidator(Decimal("0.00"))
        ]
    )

    billing_cycle = models.CharField(
        max_length=20,
        choices=BILLING_CHOICES,
        default="yearly"
    )

    trial_days = models.PositiveSmallIntegerField(
        default=0,
        validators=[
            MaxValueValidator(365)
        ]
    )

    # ======================================
    # TARGETING
    # ======================================

    district = models.CharField(
        max_length=100,
        choices=DISTRICT_CHOICES,
        blank=True,
        default=""
    )

    category = models.ForeignKey(
        "core.BusinessCategory",
        on_delete=models.PROTECT,
        null=True,
        blank=True,
        related_name="business_plans"
    )

    # ======================================
    # PREMIUM FEATURES
    # ======================================

    priority_listing = models.BooleanField(
        default=False
    )

    featured_listing = models.BooleanField(
        default=False
    )

    premium_badge = models.BooleanField(
        default=False
    )

    homepage_visibility = models.BooleanField(
        default=False
    )

    allow_festival_discounts = models.BooleanField(
        default=False
    )

    allow_coupon_codes = models.BooleanField(
        default=False
    )

    analytics_level = models.CharField(
        max_length=20,
        choices=ANALYTICS_CHOICES,
        default="basic"
    )

    max_images = models.PositiveSmallIntegerField(
        default=5,
        validators=[
            MaxValueValidator(100)
        ]
    )

    # ======================================
    # ADMIN DISPLAY CONTROLS
    # ======================================

    is_active = models.BooleanField(
        default=False
    )

    is_recommended = models.BooleanField(
        default=False
    )

    display_order = models.PositiveSmallIntegerField(
        default=10,
        validators=[
            MaxValueValidator(1000)
        ]
    )

    highlight_text = models.CharField(
        max_length=60,
        blank=True,
        default=""
    )

    # ======================================
    # AUDIT INFORMATION
    # ======================================

    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="created_business_plans"
    )

    updated_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="updated_business_plans"
    )

    created_at = models.DateTimeField(
        auto_now_add=True
    )

    updated_at = models.DateTimeField(
        auto_now=True
    )

    class Meta:

        db_table = "business_pricing_plans"

        ordering = [
            "display_order",
            "registration_price",
            "pk",
        ]

        indexes = [
            models.Index(
                fields=[
                    "is_active",
                    "display_order",
                ],
                name="biz_plan_active_idx"
            ),

            models.Index(
                fields=[
                    "district",
                    "category",
                    "is_active",
                ],
                name="biz_plan_target_idx"
            ),
        ]

        constraints = [
            models.CheckConstraint(
                condition=Q(
                    registration_price__gte=0
                ),
                name="biz_plan_price_valid"
            ),

            models.CheckConstraint(
                condition=Q(
                    renewal_price__gte=0
                ),
                name="biz_plan_renewal_valid"
            ),

            models.CheckConstraint(
                condition=Q(trial_days__lte=365),
                name="biz_plan_trial_valid"
            ),

            models.CheckConstraint(
                condition=Q(max_images__lte=100),
                name="biz_plan_images_valid"
            ),

            models.CheckConstraint(
                condition=Q(display_order__lte=1000),
                name="biz_plan_order_valid"
            ),

            models.CheckConstraint(
                condition=(
                    ~Q(billing_cycle="lifetime")
                    | Q(renewal_price=0)
                ),
                name="biz_lifetime_no_renewal"
            ),

            models.CheckConstraint(
                condition=Q(
                    billing_cycle__in=[
                        "monthly",
                        "quarterly",
                        "half_yearly",
                        "yearly",
                        "lifetime",
                    ]
                ),
                name="biz_plan_cycle_valid"
            ),
        ]

    def clean(self):

        super().clean()

        errors = {}

        if self.name is not None:
            self.name = self.name.strip()

            if not self.name:
                errors["name"] = (
                    "Plan name cannot be empty."
                )

        if (
            self.billing_cycle == "lifetime"
            and self.renewal_price
            and self.renewal_price != Decimal("0.00")
        ):
            errors["renewal_price"] = (
                "Lifetime plans cannot have renewal charges."
            )

        if errors:
            raise ValidationError(errors)

    @property
    def is_free(self):

        return (
            self.registration_price == Decimal("0.00")
            and self.renewal_price == Decimal("0.00")
        )

    def calculate_discounted_price(
        self,
        percentage,
        *,
        renewal=False
    ):

        try:
            percentage = Decimal(str(percentage))
        except (ValueError, ArithmeticError):
            raise ValidationError(
                "Invalid discount percentage."
            )

        if (
            not percentage.is_finite()
            or percentage < 0
            or percentage > 100
        ):
            raise ValidationError(
                "Discount must be between 0 and 100."
            )

        if percentage != percentage.to_integral_value():
            raise ValidationError(
                "Discount must be a whole percentage."
            )

        if (
            percentage > 0
            and not self.allow_festival_discounts
        ):
            raise ValidationError(
                "Festival discounts are disabled for this plan."
            )

        if renewal and self.billing_cycle == "lifetime":
            raise ValidationError(
                "Lifetime plans cannot be renewed."
            )

        price = (
            self.renewal_price
            if renewal
            else self.registration_price
        )

        amount = Decimal(str(price))

        final_price = (
            amount
            * (Decimal("100") - percentage)
            / Decimal("100")
        )

        return final_price.quantize(
            Decimal("0.01"),
            rounding=ROUND_HALF_UP
        )

    def __str__(self):

        return self.name


# ==========================================
# BUSINESS PLAN CHANGE HISTORY
# ==========================================

class BusinessPlanHistory(models.Model):

    ACTION_CHOICES = [
        ("created", "Created"),
        ("updated", "Updated"),
        ("activated", "Activated"),
        ("deactivated", "Deactivated"),
    ]

    plan = models.ForeignKey(
        BusinessPlan,
        on_delete=models.PROTECT,
        related_name="history"
    )

    action = models.CharField(
        max_length=20,
        choices=ACTION_CHOICES
    )

    previous_data = models.JSONField(
        default=dict,
        blank=True
    )

    current_data = models.JSONField(
        default=dict,
        blank=True
    )

    changed_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="business_plan_changes"
    )

    created_at = models.DateTimeField(
        auto_now_add=True
    )

    class Meta:

        db_table = "business_plan_history"

        ordering = ["-created_at", "-pk"]

        indexes = [
            models.Index(
                fields=[
                    "plan",
                    "created_at",
                ],
                name="biz_plan_history_idx"
            )
        ]

    def __str__(self):

        return f"{self.plan.name} - {self.action}"
