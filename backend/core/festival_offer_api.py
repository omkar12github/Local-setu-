from django.db import transaction

from rest_framework import serializers
from rest_framework import viewsets
from rest_framework import mixins

from .models import FestivalOffer
from .permissions import IsAdmin
from .festival_offer_services import offer_status


class FestivalOfferSerializer(
    serializers.ModelSerializer
):

    campaign_name = serializers.CharField(
        source="campaign.name",
        read_only=True
    )

    plan_name = serializers.CharField(
        source="plan.name",
        read_only=True
    )

    original_price = serializers.DecimalField(
        source="plan.registration_price",
        max_digits=10,
        decimal_places=2,
        read_only=True
    )

    final_price = serializers.SerializerMethodField()

    status = serializers.SerializerMethodField()

    starts_at = serializers.DateTimeField(
        source="campaign.starts_at",
        read_only=True
    )

    ends_at = serializers.DateTimeField(
        source="campaign.ends_at",
        read_only=True
    )

    expected_updated_at = serializers.DateTimeField(
        write_only=True,
        required=False
    )

    class Meta:

        model = FestivalOffer

        fields = [
            "id",
            "campaign",
            "campaign_name",
            "plan",
            "plan_name",
            "headline",
            "discount_percentage",
            "original_price",
            "final_price",
            "is_enabled",
            "show_countdown",
            "show_registration_banner",
            "status",
            "starts_at",
            "ends_at",
            "created_at",
            "updated_at",
            "expected_updated_at",
        ]

        read_only_fields = [
            "id",
            "created_at",
            "updated_at",
        ]

    def get_status(self, obj):

        return offer_status(obj)

    def get_final_price(self, obj):

        if not obj.plan.allow_festival_discounts:
            return None

        return str(
            obj.plan.calculate_discounted_price(
                obj.discount_percentage
            )
        )

    def validate(self, attrs):

        expected = attrs.pop(
            "expected_updated_at",
            None
        )

        if (
            self.instance
            and expected != self.instance.updated_at
        ):

            raise serializers.ValidationError({
                "detail": (
                    "Offer changed. Refresh before editing."
                )
            })

        plan = attrs.get(
            "plan",
            getattr(self.instance, "plan", None)
        )

        campaign = attrs.get(
            "campaign",
            getattr(self.instance, "campaign", None)
        )

        enabled = attrs.get(
            "is_enabled",
            getattr(self.instance, "is_enabled", False)
        )

        if not plan or not campaign:

            raise serializers.ValidationError({
                "detail": "Select a campaign and plan."
            })

        if enabled:

            if not plan.is_active:

                raise serializers.ValidationError({
                    "plan": "Activate this pricing plan first."
                })

            if not plan.allow_festival_discounts:

                raise serializers.ValidationError({
                    "plan": (
                        "Enable festival discounts "
                        "in the selected plan."
                    )
                })

            if plan.registration_price <= 0:

                raise serializers.ValidationError({
                    "plan": (
                        "Free registration cannot "
                        "receive another discount."
                    )
                })

            if (
                plan.category_id
                and not plan.category.is_active
            ):

                raise serializers.ValidationError({
                    "plan": "The business category is inactive."
                })

            if (
                campaign.district
                and plan.district
                and campaign.district != plan.district
            ):

                raise serializers.ValidationError({
                    "campaign": (
                        "Campaign and plan districts "
                        "do not match."
                    )
                })

        return attrs


class AdminFestivalOfferViewSet(
    mixins.ListModelMixin,
    mixins.RetrieveModelMixin,
    mixins.CreateModelMixin,
    mixins.UpdateModelMixin,
    viewsets.GenericViewSet
):

    permission_classes = [IsAdmin]

    serializer_class = FestivalOfferSerializer

    pagination_class = None

    http_method_names = [
        "get",
        "post",
        "patch",
        "head",
        "options",
    ]

    def get_queryset(self):

        queryset = (
            FestivalOffer.objects
            .select_related(
                "campaign",
                "plan",
                "plan__category"
            )
        )

        if self.action in ("update", "partial_update"):

            return queryset.select_for_update(
                of=("self",)
            )

        return queryset

    @transaction.atomic
    def update(self, request, *args, **kwargs):

        return super().update(
            request,
            *args,
            **kwargs
        )

    def perform_create(self, serializer):

        serializer.save(
            created_by=self.request.user,
            updated_by=self.request.user
        )

    def perform_update(self, serializer):

        serializer.save(
            updated_by=self.request.user
        )

    def finalize_response(
        self,
        request,
        response,
        *args,
        **kwargs
    ):

        response = super().finalize_response(
            request,
            response,
            *args,
            **kwargs
        )

        response["Cache-Control"] = "private, no-store"

        return response
