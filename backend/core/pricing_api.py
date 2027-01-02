from django.core.exceptions import (
    ValidationError as DjangoValidationError
)

from django.db import transaction, IntegrityError

from rest_framework import viewsets, mixins
from rest_framework.decorators import action
from rest_framework.exceptions import ValidationError
from rest_framework.response import Response

from .models import BusinessPlan, BusinessCategory
from .permissions import IsAdmin
from .districts import JHARKHAND_DISTRICTS

from .pricing_serializers import (
    BusinessPlanSerializer,
    BusinessPlanHistorySerializer,
    DiscountPreviewSerializer,
)

from .pricing_services import (
    plan_snapshot,
    record_plan_change,
    change_action,
)


class AdminBusinessPlanViewSet(
    mixins.ListModelMixin,
    mixins.RetrieveModelMixin,
    mixins.CreateModelMixin,
    mixins.UpdateModelMixin,
    viewsets.GenericViewSet
):

    permission_classes = [IsAdmin]

    serializer_class = BusinessPlanSerializer

    pagination_class = None

    http_method_names = [
        "get",
        "post",
        "patch",
        "head",
        "options",
    ]

    def get_queryset(self):

        plans = BusinessPlan.objects.all()

        if self.action in ("update", "partial_update"):

            return plans.select_for_update()

        return plans.select_related("category")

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

    def perform_create(self, serializer):

        try:

            with transaction.atomic():

                plan = serializer.save(
                    created_by=self.request.user,
                    updated_by=self.request.user
                )

                record_plan_change(
                    plan,
                    self.request.user,
                    "created"
                )

        except IntegrityError as exc:

            raise ValidationError({
                "detail": "Plan conflicts with existing data."
            }) from exc

    @transaction.atomic
    def update(self, request, *args, **kwargs):

        return super().update(
            request,
            *args,
            **kwargs
        )

    def perform_update(self, serializer):

        previous = plan_snapshot(serializer.instance)

        plan = serializer.save(
            updated_by=self.request.user
        )

        record_plan_change(
            plan,
            self.request.user,
            change_action(previous, plan),
            previous
        )

    @action(
        detail=False,
        methods=["get"],
        url_path="options"
    )
    def plan_options(self, request):

        categories = BusinessCategory.objects.filter(
            is_active=True
        ).order_by(
            "display_order",
            "display_name"
        ).values(
            "id",
            "code",
            "display_name"
        )

        return Response({
            "currency": "INR",
            "districts": list(JHARKHAND_DISTRICTS),
            "categories": list(categories),
            "billing_cycles": [
                {"value": value, "label": label}
                for value, label in BusinessPlan.BILLING_CHOICES
            ],
            "analytics_levels": [
                {"value": value, "label": label}
                for value, label in BusinessPlan.ANALYTICS_CHOICES
            ],
        })

    @action(
        detail=True,
        methods=["get"]
    )
    def history(self, request, pk=None):

        plan = self.get_object()

        records = plan.history.select_related(
            "changed_by"
        ).all()[:100]

        return Response(
            BusinessPlanHistorySerializer(
                records,
                many=True
            ).data
        )

    @action(
        detail=True,
        methods=["post"],
        url_path="discount-preview"
    )
    def discount_preview(self, request, pk=None):

        plan = self.get_object()

        serializer = DiscountPreviewSerializer(
            data=request.data
        )

        serializer.is_valid(raise_exception=True)

        percentage = serializer.validated_data[
            "percentage"
        ]

        renewal = serializer.validated_data[
            "renewal"
        ]

        original = (
            plan.renewal_price
            if renewal
            else plan.registration_price
        )

        try:

            final = plan.calculate_discounted_price(
                percentage,
                renewal=renewal
            )

        except DjangoValidationError as exc:

            raise ValidationError({
                "detail": exc.messages
            }) from exc

        return Response({
            "plan_id": plan.pk,
            "currency": "INR",
            "original_price": str(original),
            "percentage": percentage,
            "discount_amount": str(original - final),
            "final_price": str(final),
            "renewal": renewal,
        })
