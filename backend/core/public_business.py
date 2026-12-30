from django.urls import reverse
from django.db.models import (
    Avg, Count, Q, Case, When,
    Value, IntegerField, F
)

from rest_framework import serializers, generics
from rest_framework.permissions import AllowAny
from rest_framework.response import Response

from django.db.models import Prefetch
from .models import Business, BusinessSubcategory
from .smart_search import parse_search, apply_search, rank_results


# ==========================================
# PUBLIC BUSINESS SERIALIZER
# ==========================================

class PublicBusinessSerializer(serializers.ModelSerializer):

    images = serializers.SerializerMethodField()

    subcategories = serializers.SerializerMethodField()

    contact_phone = serializers.SerializerMethodField()
    contact_whatsapp = serializers.SerializerMethodField()
    contact_address = serializers.SerializerMethodField()
    locality = serializers.SerializerMethodField()

    average_rating = serializers.FloatField(
        read_only=True,
        allow_null=True
    )

    review_count = serializers.IntegerField(
        read_only=True
    )

    class Meta:

        model = Business

        fields = [
            "id",
            "business_name",
            "category",
            "subcategories",
            "district",
            "town",
            "locality",
            "description",
            "opening_time",
            "closing_time",
            "images",
            "contact_phone",
            "contact_whatsapp",
            "contact_address",
            "average_rating",
            "review_count",
        ]

        read_only_fields = fields

    def get_subcategories(self, business):
        return [
            {
                "id": item.pk,
                "name": item.name,
            }
            for item in getattr(
                business, "public_subcategories", ()
            )
            if item.category.code == business.category
        ]

    def get_contact_phone(self, business):
        if business.show_public_phone:
            return business.phone
        return None

    def get_contact_whatsapp(self, business):
        if (
            business.show_public_whatsapp
            and business.whatsapp_number
        ):
            return business.whatsapp_number
        return None

    def get_locality(self, business):
        if business.show_public_address:
            return business.locality
        return None

    def get_contact_address(self, business):
        if business.show_public_address:
            return business.address
        return None

    def get_images(self, business):

        return {
            image.slot: reverse(
                "public-business-image",
                kwargs={
                    "pk": business.pk,
                    "slot": image.slot,
                }
            )
            for image in business.images.all()
        }


# ==========================================
# APPROVED PUBLIC BUSINESSES
# ==========================================

def visible_businesses():

    return Business.objects.filter(
        status="approved",
        owner__is_active=True
    )


def public_businesses():
    return visible_businesses().annotate(
        average_rating=Avg(
            "reviews__rating",
            filter=Q(
                reviews__status="approved",
                reviews__user__is_active=True,
                reviews__user__role="user",
            ),
        ),
        review_count=Count(
            "reviews",
            filter=Q(
                reviews__status="approved",
                reviews__user__is_active=True,
                reviews__user__role="user",
            ),
            distinct=True,
        ),
    ).prefetch_related(
        "images",
        Prefetch(
            "subcategories",
            queryset=BusinessSubcategory.objects.filter(
                is_active=True,
                category__is_active=True,
            ).select_related("category").order_by(
                "name", "pk"
            ),
            to_attr="public_subcategories",
        ),
    )


# ==========================================
# PUBLIC BUSINESS LIST
# ==========================================

# ==========================================
# PHASE 05 - BUSINESS DIRECTORY PAGINATION
# ==========================================

from rest_framework.pagination import PageNumberPagination


class PublicBusinessPagination(PageNumberPagination):

    page_size = 12

    page_size_query_param = "page_size"

    max_page_size = 48

    page_query_param = "page"


class PublicBusinessListView(generics.ListAPIView):

    # PHASE 05 FILTER METADATA

    def get_paginated_response(self, data):

        response = super().get_paginated_response(data)

        response.data["search_context"] = getattr(
            self, "search_context", {}
        )

        if self.request.query_params.get("include_filters") != "1":
            return response

        district = getattr(
            self, "search_context", {}
        ).get("district")

        queryset = visible_businesses()

        if district:
            queryset = queryset.filter(district=district)

        towns = list(
            queryset
            .exclude(town="")
            .exclude(town__isnull=True)
            .order_by("town")
            .values_list("town", flat=True)
            .distinct()
        )

        categories = list(
            queryset
            .exclude(category="")
            .exclude(category__isnull=True)
            .order_by("category")
            .values_list("category", flat=True)
            .distinct()
        )

        response.data["filters"] = {
            "towns": towns,
            "categories": categories
        }

        return response

    serializer_class = PublicBusinessSerializer

    permission_classes = [AllowAny]

    authentication_classes = []

    pagination_class = PublicBusinessPagination

    def paginate_queryset(self, queryset):

        params = self.request.query_params

        # Preserve existing API behaviour.

        if "page" not in params and "page_size" not in params:
            return None

        return super().paginate_queryset(queryset)

    def get_queryset(self):

        queryset = public_businesses()

        district = self.request.query_params.get(
            "district"
        )

        category = self.request.query_params.get(
            "category"
        )

        if category:

            queryset = queryset.filter(
                category=category
            )

        # PHASE 05 ADVANCED SEARCH

        from django.db.models import Q
        from rest_framework.exceptions import ValidationError

        params = self.request.query_params

        # PHASE 23 PUBLIC SUBCATEGORY FILTER

        subcategory = params.get("subcategory", "").strip()

        if subcategory:
            if (
                not subcategory.isascii()
                or not subcategory.isdigit()
                or len(subcategory) > 18
                or int(subcategory) < 1
            ):
                raise ValidationError({
                    "subcategory": "Invalid subcategory ID."
                })

            queryset = queryset.filter(
                subcategories__pk=int(subcategory),
                subcategories__is_active=True,
                subcategories__category__is_active=True,
                subcategories__category__code=F("category"),
            )

        search = (
            params.get("search")
            or params.get("q")
            or ""
        ).strip()

        town = params.get("town", "").strip()

        if len(search) > 150:
            raise ValidationError({
                "search": "Maximum 150 characters allowed."
            })

        if len(town) > 100:
            raise ValidationError({
                "town": "Maximum 100 characters allowed."
            })

        if len(search.split()) > 10:
            raise ValidationError({
                "search": "Maximum 10 keywords allowed."
            })

        intent = parse_search(search, district)

        self.search_context = {
            key: intent[key]
            for key in ("district", "city", "place", "ranked", "statewide")
        }

        self.search_context["keywords"] = intent["terms"]

        if town:
            queryset = queryset.filter(town__iexact=town)

        queryset = apply_search(queryset, intent)

        sort = params.get("sort", "newest")

        if sort == "rating" or (
            sort == "newest" and intent["ranked"]
        ):
            return rank_results(queryset)

        if sort == "name":
            return queryset.order_by(
                "business_name", "id"
            )

        if sort == "oldest":
            return queryset.order_by(
                "created_at", "id"
            )

        return queryset.order_by("-created_at", "-id")


# ==========================================
# INDIVIDUAL BUSINESS DETAILS
# ==========================================

class PublicBusinessDetailView(
    generics.RetrieveAPIView
):

    serializer_class = PublicBusinessSerializer

    permission_classes = [AllowAny]

    authentication_classes = []

    def get_queryset(self):

        return public_businesses()

    def retrieve(self, request, *args, **kwargs):

        business = self.get_object()

        related_businesses = (
            public_businesses()
            .filter(
                district=business.district,
                category=business.category,
            )
            .exclude(pk=business.pk)
            .annotate(
                recommendation_priority=Case(
                    When(
                        town__iexact=business.town,
                        then=Value(0),
                    ),
                    default=Value(1),
                    output_field=IntegerField(),
                )
            )
            .order_by(
                "recommendation_priority",
                F("average_rating").desc(nulls_last=True),
                "-review_count",
                "-created_at",
                "-id",
            )[:4]
        )

        return Response({
            "success": True,

            "business": self.get_serializer(
                business
            ).data,

            "related": self.get_serializer(
                related_businesses,
                many=True
            ).data,
        })
