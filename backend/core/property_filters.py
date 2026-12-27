from datetime import timedelta
from decimal import Decimal

from django.utils import timezone

from rest_framework import serializers

from .models import (
    PropertyListing,
    PropertyAmenity,
)


# ==========================================
# ADVANCED PROPERTY FILTER VALIDATION
# ==========================================

class AdvancedPropertyFilterSerializer(
    serializers.Serializer
):

    locality = serializers.CharField(
        required=False,
        allow_blank=True,
        max_length=150,
    )

    town = serializers.CharField(
        required=False,
        allow_blank=True,
        max_length=100,
    )

    min_price = serializers.DecimalField(
        max_digits=15,
        decimal_places=2,
        min_value=Decimal("0.00"),
        required=False,
    )

    max_price = serializers.DecimalField(
        max_digits=15,
        decimal_places=2,
        min_value=Decimal("0.00"),
        required=False,
    )

    bedrooms = serializers.IntegerField(
        min_value=0,
        max_value=100,
        required=False,
    )

    min_bedrooms = serializers.IntegerField(
        min_value=0,
        max_value=100,
        required=False,
    )

    bathrooms = serializers.IntegerField(
        min_value=0,
        max_value=100,
        required=False,
    )

    balconies = serializers.IntegerField(
        min_value=0,
        max_value=100,
        required=False,
    )

    furnishing = serializers.ChoiceField(
        choices=[
            ("all", "All"),
            *PropertyListing.Furnishing.choices,
        ],
        required=False,
        default="all",
    )

    rent_period = serializers.ChoiceField(
        choices=[
            ("all", "All"),
            *PropertyListing.RentPeriod.choices,
        ],
        required=False,
        default="all",
    )

    min_area = serializers.DecimalField(
        max_digits=12,
        decimal_places=2,
        min_value=Decimal("0.01"),
        required=False,
    )

    max_area = serializers.DecimalField(
        max_digits=12,
        decimal_places=2,
        min_value=Decimal("0.01"),
        required=False,
    )

    area_unit = serializers.ChoiceField(
        choices=[
            ("all", "All"),
            *PropertyListing.AreaUnit.choices,
        ],
        required=False,
        default="all",
    )

    negotiable = serializers.CharField(
        required=False,
        allow_blank=True,
        max_length=5,
    )

    available_by = serializers.DateField(
        required=False,
    )

    posted_within = serializers.ChoiceField(
        choices=[1, 3, 7, 15, 30, 60, 90],
        required=False,
    )

    amenities = serializers.CharField(
        required=False,
        allow_blank=True,
        max_length=500,
    )

    def validate_negotiable(self, value):

        normalized = value.strip().lower()

        if normalized in ["true", "1"]:
            return True

        if normalized in ["false", "0"]:
            return False

        if normalized == "":
            return None

        raise serializers.ValidationError(
            "Use true or false."
        )

    def validate_amenities(self, value):

        if not value:
            return []

        slugs = list(dict.fromkeys(
            item.strip()
            for item in value.split(",")
            if item.strip()
        ))

        if len(slugs) > 15:
            raise serializers.ValidationError(
                "Select a maximum of 15 amenities."
            )

        if not slugs:
            return []

        valid_slugs = set(
            PropertyAmenity.objects.filter(
                slug__in=slugs,
                is_active=True,
            ).values_list("slug", flat=True)
        )

        invalid = [
            slug for slug in slugs
            if slug not in valid_slugs
        ]

        if invalid:
            raise serializers.ValidationError(
                "One or more amenities are invalid."
            )

        return slugs

    def validate(self, attrs):

        attrs = super().validate(attrs)

        errors = {}

        min_price = attrs.get("min_price")
        max_price = attrs.get("max_price")

        min_area = attrs.get("min_area")
        max_area = attrs.get("max_area")

        if (
            min_price is not None
            and max_price is not None
            and min_price > max_price
        ):
            errors["max_price"] = (
                "Maximum price must be greater than "
                "or equal to minimum price."
            )

        if (
            min_area is not None
            and max_area is not None
            and min_area > max_area
        ):
            errors["max_area"] = (
                "Maximum area must be greater than "
                "or equal to minimum area."
            )

        if (
            min_area is not None
            or max_area is not None
        ) and attrs.get("area_unit") == "all":

            attrs["area_unit"] = "sqft"

        if (
            attrs.get("purpose") == "sale"
            and attrs.get("rent_period", "all") != "all"
        ):
            errors["rent_period"] = (
                "Rental period cannot be used "
                "with sale properties."
            )

        if (
            "bedrooms" in attrs
            and "min_bedrooms" in attrs
        ):
            errors["bedrooms"] = (
                "Choose either exact bedrooms "
                "or minimum bedrooms."
            )

        if errors:
            raise serializers.ValidationError(errors)

        return attrs


# ==========================================
# ADVANCED PROPERTY QUERYSET FILTERING
# ==========================================

def apply_advanced_property_filters(
    queryset,
    filters,
):

    locality = filters.get("locality", "").strip()

    town = filters.get("town", "").strip()

    if locality:
        queryset = queryset.filter(
            locality__icontains=locality
        )

    if town:
        queryset = queryset.filter(
            town__icontains=town
        )

    if filters.get("min_price") is not None:
        queryset = queryset.filter(
            price__gte=filters["min_price"]
        )

    if filters.get("max_price") is not None:
        queryset = queryset.filter(
            price__lte=filters["max_price"]
        )

    if filters.get("bedrooms") is not None:
        queryset = queryset.filter(
            bedrooms=filters["bedrooms"]
        )

    if filters.get("min_bedrooms") is not None:
        queryset = queryset.filter(
            bedrooms__gte=filters["min_bedrooms"]
        )

    if filters.get("bathrooms") is not None:
        queryset = queryset.filter(
            bathrooms__gte=filters["bathrooms"]
        )

    if filters.get("balconies") is not None:
        queryset = queryset.filter(
            balconies__gte=filters["balconies"]
        )

    furnishing = filters.get("furnishing", "all")

    if furnishing != "all":
        queryset = queryset.filter(
            furnishing=furnishing
        )

    rent_period = filters.get("rent_period", "all")

    if rent_period != "all":
        queryset = queryset.filter(
            purpose=PropertyListing.Purpose.RENT,
            rent_period=rent_period,
        )

    area_unit = filters.get("area_unit", "all")

    if area_unit != "all":
        queryset = queryset.filter(
            area_unit=area_unit
        )

    if filters.get("min_area") is not None:
        queryset = queryset.filter(
            area__gte=filters["min_area"]
        )

    if filters.get("max_area") is not None:
        queryset = queryset.filter(
            area__lte=filters["max_area"]
        )

    if filters.get("negotiable") is not None:
        queryset = queryset.filter(
            negotiable=filters["negotiable"]
        )

    if filters.get("available_by"):

        queryset = queryset.filter(
            available_from__lte=filters["available_by"]
        )

    if filters.get("posted_within"):

        cutoff = timezone.now() - timedelta(
            days=filters["posted_within"]
        )

        queryset = queryset.filter(
            published_at__gte=cutoff
        )

    amenities = filters.get("amenities", [])

    for slug in amenities:

        queryset = queryset.filter(
            amenities__slug=slug,
            amenities__is_active=True,
        )

    if amenities:
        queryset = queryset.distinct()

    return queryset