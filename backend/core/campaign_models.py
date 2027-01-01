from django.conf import settings
from django.core.exceptions import ValidationError
from django.db import models
from django.utils import timezone

from .districts import JHARKHAND_DISTRICTS


class FestivalCampaign(models.Model):

    THEME_CHOICES = [
        ("classic", "Classic LocalSetu"),
        ("new_year", "New Year"),
        ("diwali", "Diwali"),
        ("holi", "Holi"),
        ("chhath", "Chhath Puja"),
        ("sarhul", "Sarhul"),
        ("karma", "Karma Puja"),
        ("eid", "Eid"),
        ("christmas", "Christmas"),
        ("independence", "Independence Day"),
        ("durga_puja", "Durga Puja"),
        ("republic_day", "Republic Day"),
        ("jharkhand", "Jharkhand Foundation Day"),
        ("announcement", "General Announcement"),
    ]

    DISTRICT_CHOICES = [
        (name, name) for name in JHARKHAND_DISTRICTS
    ]

    name = models.CharField(max_length=120)

    heading = models.CharField(max_length=160)

    message = models.TextField(max_length=600)

    theme = models.CharField(
        max_length=30,
        choices=THEME_CHOICES,
        default="classic",
    )

    district = models.CharField(
        max_length=100,
        choices=DISTRICT_CHOICES,
        blank=True,
        default="",
    )

    starts_at = models.DateTimeField()

    ends_at = models.DateTimeField()

    is_published = models.BooleanField(default=False)

    show_banner = models.BooleanField(default=True)

    show_popup = models.BooleanField(default=False)

    show_theme = models.BooleanField(default=False)

    show_notification = models.BooleanField(default=False)

    show_registration_button = models.BooleanField(
        default=False
    )

    priority = models.PositiveSmallIntegerField(
        default=10
    )

    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="created_festival_campaigns",
    )

    created_at = models.DateTimeField(
        auto_now_add=True
    )

    updated_at = models.DateTimeField(
        auto_now=True
    )

    class Meta:
        db_table = "festival_campaigns"

        ordering = ["-priority", "-starts_at", "-pk"]

        indexes = [
            models.Index(
                fields=[
                    "is_published",
                    "starts_at",
                    "ends_at",
                ],
                name="festival_active_idx",
            ),
            models.Index(
                fields=["district", "is_published"],
                name="festival_district_idx",
            ),
        ]

        constraints = [
            models.CheckConstraint(
                condition=models.Q(
                    ends_at__gt=models.F("starts_at")
                ),
                name="festival_valid_period",
            ),
        ]

    def clean(self):
        super().clean()

        if (
            self.starts_at
            and self.ends_at
            and self.ends_at <= self.starts_at
        ):
            raise ValidationError({
                "ends_at": "End time must be after start time."
            })

    @property
    def campaign_status(self):
        now = timezone.now()

        if not self.is_published:
            return "draft"

        if now < self.starts_at:
            return "scheduled"

        if now >= self.ends_at:
            return "expired"

        return "live"

    def __str__(self):
        return self.name
