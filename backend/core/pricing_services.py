import json

from django.core.serializers.json import DjangoJSONEncoder

from .models import BusinessPlanHistory
from .pricing_serializers import BusinessPlanSerializer


def plan_snapshot(plan):

    return json.loads(
        json.dumps(
            BusinessPlanSerializer(plan).data,
            cls=DjangoJSONEncoder
        )
    )


def record_plan_change(
    plan,
    user,
    action,
    previous=None
):

    return BusinessPlanHistory.objects.create(
        plan=plan,
        changed_by=user,
        action=action,
        previous_data=previous or {},
        current_data=plan_snapshot(plan)
    )


def change_action(previous, plan):

    if previous["is_active"] != plan.is_active:

        return (
            "activated"
            if plan.is_active
            else "deactivated"
        )

    return "updated"
