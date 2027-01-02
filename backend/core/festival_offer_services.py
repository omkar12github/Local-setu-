from django.db.models import Q
from django.utils import timezone

from .models import FestivalOffer


def offer_status(offer, now=None):

    now = now or timezone.now()

    campaign = offer.campaign
    plan = offer.plan

    if not offer.is_enabled:
        return "disabled"

    if not campaign.is_published:
        return "draft"

    if now >= campaign.ends_at:
        return "expired"

    if not plan.is_active:
        return "plan inactive"

    if not plan.allow_festival_discounts:
        return "discount disabled"

    if plan.registration_price <= 0:
        return "free registration"

    if plan.category_id and not plan.category.is_active:
        return "category inactive"

    if (
        campaign.district
        and plan.district
        and campaign.district != plan.district
    ):
        return "district mismatch"

    if now < campaign.starts_at:
        return "scheduled"

    return "live"


def active_offers(plans, district="", now=None, *, lock=False):

    now = now or timezone.now()

    plan_ids = [
        plan.pk
        for plan in plans
        if (
            plan.is_active
            and plan.allow_festival_discounts
            and plan.registration_price > 0
        )
    ]

    if not plan_ids:
        return {}

    offers = (
        FestivalOffer.objects
        .select_related(
            "plan",
            "plan__category",
            "campaign"
        )
        .filter(
            plan_id__in=plan_ids,
            is_enabled=True,
            campaign__is_published=True,
            campaign__starts_at__lte=now,
            campaign__ends_at__gt=now
        )
        .filter(
            Q(campaign__district="")
            | Q(campaign__district=district)
        )
        .filter(
            Q(plan__district="")
            | Q(plan__district=district)
        )
        .order_by(
            "-campaign__priority",
            "-discount_percentage",
            "-campaign__starts_at",
            "-pk"
        )
    )

    if lock:
        offers = list(
            offers.select_for_update(
                of=("self", "campaign")
            )
        )
        now = timezone.now()

    selected = {}

    for offer in offers:

        if offer.plan_id in selected:
            continue

        if offer_status(offer, now) != "live":
            continue

        selected[offer.plan_id] = offer

    return selected


def public_offer_data(offer):

    if offer is None:
        return None

    campaign = offer.campaign
    plan = offer.plan

    final_price = plan.calculate_discounted_price(
        offer.discount_percentage
    )

    savings = plan.registration_price - final_price

    return {
        "id": offer.pk,
        "campaign_id": campaign.pk,
        "headline": offer.headline,
        "festival": campaign.heading,
        "theme": campaign.theme,
        "district": campaign.district or plan.district,
        "percentage": offer.discount_percentage,
        "original_price": str(plan.registration_price),
        "final_price": str(final_price),
        "savings": str(savings),
        "starts_at": campaign.starts_at.isoformat(),
        "ends_at": campaign.ends_at.isoformat(),
        "show_countdown": offer.show_countdown,
        "show_registration_banner": (
            offer.show_registration_banner
        ),
        "offer_version": (
            f"{offer.pk}:"
            f"{offer.updated_at.isoformat()}:"
            f"{campaign.updated_at.isoformat()}:"
            f"{plan.updated_at.isoformat()}"
        ),
    }
