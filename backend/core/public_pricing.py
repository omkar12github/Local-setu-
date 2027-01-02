from django.utils import timezone
from .festival_offer_services import (
    active_offers,
    public_offer_data,
)

from django.db import transaction
from django.db.models import Q

from rest_framework import serializers
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework.exceptions import ValidationError

from .models import (
    BusinessPlan,
    BusinessCategory,
    BusinessPlanInterest,
)

from .districts import JHARKHAND_DISTRICTS

from .business_serializers import BusinessSerializer


# ==========================================
# PLAN ELIGIBILITY
# ==========================================

def eligible_plans(district="", category=""):

    plans = BusinessPlan.objects.filter(
        is_active=True
    )

    if district:

        plans = plans.filter(
            Q(district="")
            | Q(district=district)
        )

    else:

        plans = plans.filter(district="")

    if category:

        plans = plans.filter(
            Q(category__isnull=True)
            | Q(
                category__code=category,
                category__is_active=True
            )
        )

    else:

        plans = plans.filter(
            category__isnull=True
        )

    return plans


# ==========================================
# PUBLIC PLAN SERIALIZER
# ==========================================

class PublicBusinessPlanSerializer(
    serializers.ModelSerializer
):

    is_free = serializers.BooleanField(
        read_only=True
    )

    category_name = serializers.CharField(
        source="category.display_name",
        read_only=True,
        allow_null=True
    )

    category_code = serializers.CharField(
        source="category.code",
        read_only=True,
        allow_null=True
    )

    plan_version = serializers.DateTimeField(
        source="updated_at",
        read_only=True
    )

    class Meta:

        model = BusinessPlan

        fields = [
            "name",
            "code",
            "description",
            "registration_price",
            "renewal_price",
            "billing_cycle",
            "trial_days",
            "district",
            "category_name",
            "category_code",
            "priority_listing",
            "featured_listing",
            "premium_badge",
            "homepage_visibility",
            "allow_festival_discounts",
            "allow_coupon_codes",
            "analytics_level",
            "max_images",
            "is_recommended",
            "highlight_text",
            "is_free",
            "plan_version",
        ]


# ==========================================
# PUBLIC PLAN LIST
# ==========================================

class PublicBusinessPlansView(APIView):

    permission_classes = [AllowAny]

    authentication_classes = []

    def get(self, request):

        district = request.query_params.get(
            "district", ""
        ).strip()

        category = request.query_params.get(
            "category", ""
        ).strip()

        if (
            district
            and district not in JHARKHAND_DISTRICTS
        ):

            raise ValidationError({
                "district": "Invalid district."
            })

        if category:

            if (
                len(category) > 100
                or not BusinessCategory.objects.filter(
                    code=category,
                    is_active=True
                ).exists()
            ):

                raise ValidationError({
                    "category": "Invalid business category."
                })

        plans = (
            eligible_plans(district, category)
            .select_related("category")
            .order_by(
                "display_order",
                "registration_price",
                "pk"
            )
        )

        plans = list(plans)

        now = timezone.now()

        offers = active_offers(
            plans,
            district,
            now
        )

        data = PublicBusinessPlanSerializer(
            plans,
            many=True
        ).data

        for plan, item in zip(plans, data):

            item["offer"] = public_offer_data(
                offers.get(plan.pk)
            )

        response = Response({
            "success": True,
            "currency": "INR",
            "district": district,
            "category": category,
            "count": len(data),
            "plans": data,
            "payment_enabled": False,
            "server_time": now.isoformat(),
        })

        response["Cache-Control"] = "no-store"

        return response


# ==========================================
# BUSINESS REGISTRATION PLAN SELECTION
# ==========================================

class BusinessRegistrationSerializer(
    BusinessSerializer
):

    plan_code = serializers.SlugField(
        required=False,
        max_length=80,
        write_only=True
    )

    plan_version = serializers.DateTimeField(
        required=False,
        write_only=True
    )

    offer_version = serializers.CharField(
        required=False,
        max_length=256,
        write_only=True,
        trim_whitespace=False,
    )

    class Meta(BusinessSerializer.Meta):

        fields = [
            *BusinessSerializer.Meta.fields,
            "plan_code",
            "plan_version",
            "offer_version",
        ]

    def validate(self, attrs):

        attrs = super().validate(attrs)

        code = attrs.get("plan_code")

        version = attrs.get("plan_version")

        if bool(code) != bool(version):

            raise serializers.ValidationError({
                "plan_code": (
                    "Select a valid pricing plan again."
                )
            })

        return attrs

    @transaction.atomic
    def create(self, validated_data):

        code = validated_data.pop(
            "plan_code",
            None
        )

        version = validated_data.pop(
            "plan_version",
            None
        )

        requested_offer = validated_data.pop(
            "offer_version",
            None
        )

        snapshot = None

        if requested_offer is not None and not code:
            raise serializers.ValidationError({
                "offer_version": (
                    "Select a plan before claiming an offer."
                )
            })

        plan = None

        if code:

            plan = (
                eligible_plans(
                    validated_data["district"],
                    validated_data["category"]
                )
                .select_for_update(of=("self",))
                .filter(code=code)
                .first()
            )

            if plan is None:

                raise serializers.ValidationError({
                    "plan_code": (
                        "This plan is unavailable for "
                        "the selected district or category."
                    )
                })

            if plan.updated_at != version:

                raise serializers.ValidationError({
                    "plan_version": (
                        "Plan pricing has changed. "
                        "Refresh the plans and select again."
                    )
                })

            offer = active_offers(
                [plan],
                validated_data["district"],
                lock=True
            ).get(plan.pk)

            snapshot = public_offer_data(offer)

            current_version = (
                snapshot["offer_version"]
                if snapshot else None
            )

            if requested_offer != current_version:

                raise serializers.ValidationError({
                    "offer_version": (
                        "The offer has changed or expired. "
                        "Refresh the plans and confirm "
                        "the price again."
                    )
                })

        business = super().create(validated_data)

        if plan is not None:

            BusinessPlanInterest.objects.create(
                business=business,
                plan=plan,
                plan_code=plan.code,
                plan_name=plan.name,
                offer_snapshot=snapshot,
                registration_price=plan.registration_price,
                renewal_price=plan.renewal_price,
                billing_cycle=plan.billing_cycle,
                trial_days=plan.trial_days,
                plan_version=plan.updated_at
            )

        return business
