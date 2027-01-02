from copy import copy

from rest_framework import serializers

from .models import (
    BusinessPlan,
    BusinessPlanHistory,
    BusinessCategory,
)


class BusinessPlanSerializer(serializers.ModelSerializer):

    is_free = serializers.BooleanField(
        read_only=True
    )

    category_name = serializers.CharField(
        source="category.display_name",
        read_only=True,
        allow_null=True
    )

    category = serializers.PrimaryKeyRelatedField(
        queryset=BusinessCategory.objects.all(),
        required=False,
        allow_null=True
    )

    expected_updated_at = serializers.DateTimeField(
        write_only=True,
        required=False
    )

    class Meta:

        model = BusinessPlan

        fields = [
            "id",
            "name",
            "code",
            "description",
            "registration_price",
            "renewal_price",
            "billing_cycle",
            "trial_days",
            "district",
            "category",
            "category_name",
            "priority_listing",
            "featured_listing",
            "premium_badge",
            "homepage_visibility",
            "allow_festival_discounts",
            "allow_coupon_codes",
            "analytics_level",
            "max_images",
            "is_active",
            "is_recommended",
            "display_order",
            "highlight_text",
            "is_free",
            "created_at",
            "updated_at",
            "expected_updated_at",
        ]

        read_only_fields = [
            "id",
            "created_at",
            "updated_at",
        ]

    def validate_name(self, value):

        value = value.strip()

        if not value:
            raise serializers.ValidationError(
                "Plan name is required."
            )

        return value

    def validate_code(self, value):

        value = value.strip().lower()

        if self.instance and value != self.instance.code:
            raise serializers.ValidationError(
                "Plan code cannot be changed."
            )

        existing = BusinessPlan.objects.filter(
            code__iexact=value
        )

        if self.instance:
            existing = existing.exclude(pk=self.instance.pk)

        if existing.exists():
            raise serializers.ValidationError(
                "Plan code already exists."
            )

        return value

    def validate(self, attrs):

        expected = attrs.pop(
            "expected_updated_at",
            None
        )

        if self.instance:

            if expected is None:
                raise serializers.ValidationError({
                    "expected_updated_at":
                        "Refresh the plan before editing."
                })

            if expected != self.instance.updated_at:
                raise serializers.ValidationError({
                    "expected_updated_at":
                        "Another administrator changed this plan. Refresh and retry."
                })

        candidate = (
            copy(self.instance)
            if self.instance
            else BusinessPlan()
        )

        for field, value in attrs.items():
            setattr(candidate, field, value)

        candidate.clean()

        if (
            candidate.category_id
            and not candidate.category.is_active
            and candidate.is_active
        ):
            raise serializers.ValidationError({
                "category": "Selected category is inactive."
            })

        return attrs


class BusinessPlanHistorySerializer(
    serializers.ModelSerializer
):

    changed_by_name = serializers.CharField(
        source="changed_by.name",
        read_only=True,
        allow_null=True
    )

    class Meta:

        model = BusinessPlanHistory

        fields = [
            "id",
            "plan",
            "action",
            "previous_data",
            "current_data",
            "changed_by_name",
            "created_at",
        ]


class DiscountPreviewSerializer(serializers.Serializer):

    percentage = serializers.IntegerField(
        min_value=0,
        max_value=100
    )

    renewal = serializers.BooleanField(
        default=False
    )
