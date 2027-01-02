from django.conf import settings
from django.core.validators import (
    MinValueValidator,
    MaxValueValidator,
)
from django.db import models


class FestivalOffer(models.Model):

    campaign = models.ForeignKey(
        "core.FestivalCampaign",
        on_delete=models.CASCADE,
        related_name="business_offers"
    )

    plan = models.ForeignKey(
        "core.BusinessPlan",
        on_delete=models.PROTECT,
        related_name="festival_offers"
    )

    headline = models.CharField(
        max_length=150
    )

    discount_percentage = models.PositiveSmallIntegerField(
        validators=[
            MinValueValidator(1),
            MaxValueValidator(100)
        ]
    )

    is_enabled = models.BooleanField(
        default=False
    )

    show_countdown = models.BooleanField(
        default=True
    )

    show_registration_banner = models.BooleanField(
        default=True
    )

    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="created_festival_offers"
    )

    updated_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="updated_festival_offers"
    )

    created_at = models.DateTimeField(
        auto_now_add=True
    )

    updated_at = models.DateTimeField(
        auto_now=True
    )

    class Meta:

        db_table = "business_festival_offers"

        ordering = [
            "-created_at",
            "-pk"
        ]

        constraints = [
            models.UniqueConstraint(
                fields=["campaign", "plan"],
                name="unique_festival_plan_offer"
            ),

            models.CheckConstraint(
                condition=(
                    models.Q(discount_percentage__gte=1)
                    & models.Q(discount_percentage__lte=100)
                ),
                name="festival_offer_percent_valid"
            ),
        ]

        indexes = [
            models.Index(
                fields=["plan", "is_enabled"],
                name="festival_offer_plan_idx"
            ),

            models.Index(
                fields=["campaign", "is_enabled"],
                name="festival_offer_campaign_idx"
            ),
        ]

    def __str__(self):

        return (
            f"{self.headline} - "
            f"{self.discount_percentage}%"
        )
