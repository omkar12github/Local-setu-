from django.db import models


class BusinessPlanInterest(models.Model):

    business = models.OneToOneField(
        "core.Business",
        on_delete=models.CASCADE,
        related_name="plan_interest"
    )

    plan = models.ForeignKey(
        "core.BusinessPlan",
        on_delete=models.PROTECT,
        related_name="registration_interests"
    )

    plan_code = models.CharField(
        max_length=80
    )

    plan_name = models.CharField(
        max_length=80
    )

    registration_price = models.DecimalField(
        max_digits=10,
        decimal_places=2
    )

    renewal_price = models.DecimalField(
        max_digits=10,
        decimal_places=2
    )

    billing_cycle = models.CharField(
        max_length=20
    )

    trial_days = models.PositiveSmallIntegerField(
        default=0
    )

    plan_version = models.DateTimeField()

    # Historical festival offer at registration time.
    # This snapshot does not grant benefits or confirm payment.
    offer_snapshot = models.JSONField(
        null=True,
        blank=True,
        editable=False,
        default=None,
    )

    selected_at = models.DateTimeField(
        auto_now_add=True
    )

    class Meta:

        db_table = "business_plan_interests"

        ordering = ["-selected_at"]

        indexes = [
            models.Index(
                fields=["plan", "selected_at"],
                name="biz_interest_plan_idx"
            )
        ]

        constraints = [
            models.CheckConstraint(
                condition=models.Q(
                    registration_price__gte=0
                ),
                name="biz_interest_price_valid"
            ),

            models.CheckConstraint(
                condition=models.Q(
                    renewal_price__gte=0
                ),
                name="biz_interest_renewal_valid"
            ),
        ]

    def __str__(self):

        return (
            f"{self.business_id} - {self.plan_name}"
        )
