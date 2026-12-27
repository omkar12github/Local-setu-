from django.db.models import (
    Q,
    Count,
    Case,
    When,
    Value,
    IntegerField,
)

from django.shortcuts import get_object_or_404

from rest_framework import serializers
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import AllowAny
from rest_framework.pagination import PageNumberPagination

from .districts import JHARKHAND_DISTRICTS

from .models import (
    PropertyCategory,
    PropertyAmenity,
    PropertyListing,
)

from .property_permissions import public_properties

from .property_filters import (
    AdvancedPropertyFilterSerializer,
    apply_advanced_property_filters,
)

from .property_serializers import (
    PropertyCategorySerializer,
    PropertyAmenitySerializer,
    PublicPropertySerializer,
    PropertyDetailSerializer,
)


# ==========================================
# PUBLIC API BASE
# ==========================================

class PublicPropertyBaseView(APIView):

    permission_classes = [AllowAny]

    authentication_classes = []


# ==========================================
# PROPERTY PAGINATION
# ==========================================

class PropertyPagination(PageNumberPagination):

    page_size = 12

    page_size_query_param = "page_size"

    max_page_size = 48

    def property_response(self, data):

        return Response({
            "success": True,
            "count": self.page.paginator.count,
            "total_pages": self.page.paginator.num_pages,
            "current_page": self.page.number,
            "next": self.get_next_link(),
            "previous": self.get_previous_link(),
            "properties": data,
        })


# ==========================================
# PUBLIC PROPERTY FILTER VALIDATION
# ==========================================

class PublicPropertyFilterSerializer(
    AdvancedPropertyFilterSerializer
):

    search = serializers.CharField(
        required=False,
        allow_blank=True,
        max_length=120,
        default="",
    )

    district = serializers.ChoiceField(
        choices=["all", *JHARKHAND_DISTRICTS],
        required=False,
        default="all",
    )

    category = serializers.SlugField(
        required=False,
        allow_blank=True,
        max_length=120,
        default="",
    )

    purpose = serializers.ChoiceField(
        choices=["all", "rent", "sale"],
        required=False,
        default="all",
    )

    sort = serializers.ChoiceField(
        choices=[
            "newest",
            "oldest",
            "price_low",
            "price_high",
            "featured",
        ],
        required=False,
        default="newest",
    )


# ==========================================
# PROPERTY FILTERING SERVICE
# ==========================================

def filter_public_properties(queryset, filters):

    queryset = apply_advanced_property_filters(
        queryset,
        filters,
    )

    search = filters.get("search", "").strip()

    district = filters.get("district", "all")

    category = filters.get("category", "")

    purpose = filters.get("purpose", "all")

    sort = filters.get("sort", "newest")

    if search:

        queryset = queryset.filter(
            Q(title__icontains=search)
            | Q(description__icontains=search)
            | Q(town__icontains=search)
            | Q(locality__icontains=search)
            | Q(district__icontains=search)
            | Q(category__name__icontains=search)
            | Q(business__business_name__icontains=search)
        )

    if district != "all":
        queryset = queryset.filter(
            district=district
        )

    if category and category != "all":
        queryset = queryset.filter(
            category__slug=category
        )

    if purpose != "all":
        queryset = queryset.filter(
            purpose=purpose
        )

    ordering = {
        "newest": ["-published_at", "-id"],
        "oldest": ["published_at", "id"],
        "price_low": ["price", "id"],
        "price_high": ["-price", "-id"],
        "featured": [
            "-is_featured",
            "-published_at",
            "-id",
        ],
    }

    return queryset.order_by(
        *ordering[sort]
    )


# ==========================================
# 1. PROPERTY CATEGORIES API
# ==========================================

class PublicPropertyCategoriesView(
    PublicPropertyBaseView
):

    def get(self, request):

        categories = PropertyCategory.objects.filter(
            is_active=True
        ).order_by(
            "display_order",
            "name",
        )

        data = PropertyCategorySerializer(
            categories,
            many=True,
        ).data

        return Response({
            "success": True,
            "count": len(data),
            "categories": data,
        })


# ==========================================
# 2. PROPERTY AMENITIES API
# ==========================================

class PublicPropertyAmenitiesView(
    PublicPropertyBaseView
):

    def get(self, request):

        amenities = PropertyAmenity.objects.filter(
            is_active=True
        ).order_by("name")

        data = PropertyAmenitySerializer(
            amenities,
            many=True,
        ).data

        return Response({
            "success": True,
            "count": len(data),
            "amenities": data,
        })


# ==========================================
# 3. PUBLIC PROPERTY LISTINGS API
# ==========================================

class PublicPropertiesView(
    PublicPropertyBaseView
):

    featured_only = False

    def get(self, request):

        serializer = PublicPropertyFilterSerializer(
            data=request.query_params
        )

        serializer.is_valid(
            raise_exception=True
        )

        queryset = public_properties()

        if self.featured_only:
            queryset = queryset.filter(
                is_featured=True
            )

        queryset = filter_public_properties(
            queryset,
            serializer.validated_data,
        )

        paginator = PropertyPagination()

        page = paginator.paginate_queryset(
            queryset,
            request,
            view=self,
        )

        data = PublicPropertySerializer(
            page,
            many=True,
            context={"request": request},
        ).data

        return paginator.property_response(data)


# ==========================================
# 4. PROPERTY DETAILS API
# ==========================================

class PublicPropertyDetailView(
    PublicPropertyBaseView
):

    def get(self, request, property_id):

        listing = get_object_or_404(
            public_properties(),
            pk=property_id,
        )

        data = PropertyDetailSerializer(
            listing,
            context={"request": request},
        ).data

        return Response({
            "success": True,
            "property": data,
        })


# ==========================================
# 5. FEATURED PROPERTIES API
# ==========================================

class FeaturedPropertiesView(
    PublicPropertiesView
):

    featured_only = True


# ==========================================
# 6. PROPERTY STATISTICS API
# ==========================================

class PropertyStatisticsView(
    PublicPropertyBaseView
):

    def get(self, request):

        queryset = public_properties()

        summary = queryset.aggregate(
            total=Count("id"),

            rent=Count(
                "id",
                filter=Q(
                    purpose=PropertyListing.Purpose.RENT
                ),
            ),

            sale=Count(
                "id",
                filter=Q(
                    purpose=PropertyListing.Purpose.SALE
                ),
            ),

            featured=Count(
                "id",
                filter=Q(is_featured=True),
            ),

            districts=Count(
                "district",
                distinct=True,
            ),

            owners=Count(
                "business__owner_id",
                distinct=True,
            ),
        )

        district_rows = list(
            queryset.values("district")
            .annotate(total=Count("id"))
            .order_by("-total", "district")
        )

        category_rows = list(
            queryset.values(
                "category__name",
                "category__slug",
            )
            .annotate(total=Count("id"))
            .order_by("-total", "category__name")
        )

        return Response({
            "success": True,
            "statistics": summary,
            "districts": district_rows,
            "categories": category_rows,
        })


# ==========================================
# 7. SIMILAR PROPERTIES API
# ==========================================

class SimilarPropertiesView(
    PublicPropertyBaseView
):

    def get(self, request, property_id):

        listing = get_object_or_404(
            public_properties(),
            pk=property_id,
        )

        queryset = (
            public_properties()

            .exclude(pk=listing.pk)

            .filter(
                purpose=listing.purpose
            )

            .filter(
                Q(category_id=listing.category_id)
                | Q(district=listing.district)
            )

            .annotate(
                relevance=Case(

                    When(
                        category_id=listing.category_id,
                        district=listing.district,
                        town=listing.town,
                        then=Value(0),
                    ),

                    When(
                        category_id=listing.category_id,
                        district=listing.district,
                        then=Value(1),
                    ),

                    When(
                        category_id=listing.category_id,
                        then=Value(2),
                    ),

                    default=Value(3),

                    output_field=IntegerField(),
                )
            )

            .order_by(
                "relevance",
                "-published_at",
                "-id",
            )[:6]
        )

        data = PublicPropertySerializer(
            queryset,
            many=True,
            context={"request": request},
        ).data

        return Response({
            "success": True,
            "count": len(data),
            "properties": data,
        })