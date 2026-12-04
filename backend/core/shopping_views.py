from django.db import transaction
from django.db.models import Q
from django.shortcuts import get_object_or_404
from django.utils.cache import patch_cache_control

from rest_framework import status
from rest_framework.exceptions import PermissionDenied, ValidationError
from rest_framework.pagination import PageNumberPagination
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView

from core.models import (
    Business,
    ShopCategory,
    ShopProfile,
)

from core.shopping_categories import SHOPPING_CATEGORY

from core.shopping_permissions import (
    IsShoppingOwner,
    public_shops,
    owner_shops,
)

from core.shopping_serializers import (
    ShopCategorySerializer,
    PublicShopSerializer,
    OwnerShopSerializer,
    ShopProfileWriteSerializer,
)


# ==========================================
# BASE SHOPPING VIEW
# ==========================================

class ShoppingBaseView(APIView):

    def finalize_response(self, request, response, *args, **kwargs):

        response = super().finalize_response(
            request,
            response,
            *args,
            **kwargs,
        )

        patch_cache_control(
            response,
            private=True,
            no_store=True,
        )

        return response


# ==========================================
# SHOPPING PAGINATION
# ==========================================

class ShoppingPagination(PageNumberPagination):

    page_size = 12

    page_size_query_param = "page_size"

    max_page_size = 50

    def shopping_response(self, data, key):

        return Response({
            "success": True,
            "count": self.page.paginator.count,
            "next": self.get_next_link(),
            "previous": self.get_previous_link(),
            key: data,
        })


# ==========================================
# PUBLIC CATEGORY LIST
# ==========================================

class PublicShopCategoriesView(ShoppingBaseView):

    permission_classes = [AllowAny]

    authentication_classes = []

    def get(self, request):

        categories = ShopCategory.objects.filter(
            is_active=True
        )

        serializer = ShopCategorySerializer(
            categories,
            many=True,
        )

        return Response({
            "success": True,
            "count": categories.count(),
            "categories": serializer.data,
        })


# ==========================================
# PUBLIC SHOP LISTINGS
# ==========================================

class PublicShopListView(ShoppingBaseView):

    permission_classes = [AllowAny]

    authentication_classes = []

    def get(self, request):

        queryset = public_shops()

        district = request.query_params.get(
            "district", ""
        ).strip()

        category = request.query_params.get(
            "category", ""
        ).strip()

        town = request.query_params.get(
            "town", ""
        ).strip()

        search = request.query_params.get(
            "search", ""
        ).strip()

        sort = request.query_params.get(
            "sort", "newest"
        ).strip()

        # District filter
        if district and district != "all":

            valid_districts = {
                value
                for value, label in Business.DISTRICT_CHOICES
            }

            if district not in valid_districts:

                raise ValidationError({
                    "district": "Invalid district."
                })

            queryset = queryset.filter(
                business__district=district
            )

        # Retail category filter
        if category and category != "all":

            if len(category) > 100:

                raise ValidationError({
                    "category": "Invalid category."
                })

            queryset = queryset.filter(
                category__slug=category
            )

        # Town filter
        if town:

            if len(town) > 100:

                raise ValidationError({
                    "town": "Town name is too long."
                })

            queryset = queryset.filter(
                business__town__icontains=town
            )

        # Search
        if search:

            if len(search) > 100:

                raise ValidationError({
                    "search": "Search cannot exceed 100 characters."
                })

            queryset = queryset.filter(
                Q(business__business_name__icontains=search)
                | Q(business__description__icontains=search)
                | Q(business__town__icontains=search)
                | Q(category__name__icontains=search)
                | Q(tagline__icontains=search)
            )

        # Sorting
        sorting = {
            "newest": ("-created_at", "-id"),
            "oldest": ("created_at", "id"),
            "name_asc": ("business__business_name", "id"),
            "name_desc": ("-business__business_name", "id"),
        }

        if sort not in sorting:

            raise ValidationError({
                "sort": "Invalid sorting option."
            })

        queryset = queryset.order_by(
            *sorting[sort]
        )

        paginator = ShoppingPagination()

        shops = paginator.paginate_queryset(
            queryset,
            request,
            view=self,
        )

        serializer = PublicShopSerializer(
            shops,
            many=True,
        )

        return paginator.shopping_response(
            serializer.data,
            "shops",
        )


# ==========================================
# PUBLIC SHOP DETAILS
# ==========================================

class PublicShopDetailView(ShoppingBaseView):

    permission_classes = [AllowAny]

    authentication_classes = []

    def get(self, request, shop_id):

        shop = get_object_or_404(
            public_shops(),
            pk=shop_id,
        )

        related_shops = public_shops().filter(
            business__district=shop.business.district,
            category_id=shop.category_id,
        ).exclude(
            pk=shop.pk,
        )[:4]

        return Response({
            "success": True,
            "shop": PublicShopSerializer(shop).data,
            "related_shops": PublicShopSerializer(
                related_shops,
                many=True,
            ).data,
        })


# ==========================================
# OWNER BUSINESS VALIDATION
# ==========================================

def validate_owned_retail_business(business):

    if (
        not business.owner.is_active
        or business.owner.role != "business"
    ):

        raise PermissionDenied(
            "An active business owner account is required."
        )

    if business.category != SHOPPING_CATEGORY:

        raise ValidationError({
            "business": (
                "The business must belong to Shopping & Retail."
            )
        })


# ==========================================
# RESET BUSINESS APPROVAL
# ==========================================

def reset_business_approval(business):

    business.status = "pending"

    business.review_note = ""

    business.save(
        update_fields=[
            "status",
            "review_note",
            "updated_at",
        ]
    )


# ==========================================
# OWNER RETAIL BUSINESSES
# ==========================================

class OwnerRetailBusinessesView(ShoppingBaseView):

    permission_classes = [IsShoppingOwner]

    def get(self, request):

        businesses = Business.objects.filter(
            owner=request.user,
            category=SHOPPING_CATEGORY,
        ).select_related(
            "shop_profile",
        ).order_by(
            "-created_at",
            "-id",
        )

        records = []

        for business in businesses:

            shop = getattr(
                business,
                "shop_profile",
                None,
            )

            records.append({
                "id": business.id,
                "business_name": business.business_name,
                "district": business.district,
                "town": business.town,
                "status": business.status,
                "shop_id": shop.id if shop else None,
                "has_shop_profile": shop is not None,
            })

        return Response({
            "success": True,
            "count": len(records),
            "businesses": records,
        })


# ==========================================
# OWNER SHOP LIST
# ==========================================

class OwnerShopListView(ShoppingBaseView):

    permission_classes = [IsShoppingOwner]

    def get(self, request):

        queryset = owner_shops(request.user)

        paginator = ShoppingPagination()

        shops = paginator.paginate_queryset(
            queryset,
            request,
            view=self,
        )

        serializer = OwnerShopSerializer(
            shops,
            many=True,
        )

        return paginator.shopping_response(
            serializer.data,
            "shops",
        )


# ==========================================
# CREATE SHOP PROFILE
# ==========================================

class OwnerShopCreateView(ShoppingBaseView):

    permission_classes = [IsShoppingOwner]

    @transaction.atomic
    def post(self, request, business_id):

        business = get_object_or_404(
            Business.objects.select_for_update(),
            pk=business_id,
            owner_id=request.user.pk,
        )

        self.check_object_permissions(
            request,
            business,
        )

        validate_owned_retail_business(business)

        existing_shop = ShopProfile.objects.filter(
            business=business,
        ).first()

        if existing_shop:

            return Response(
                {
                    "success": False,
                    "message": (
                        "A shop profile already exists "
                        "for this business."
                    ),
                    "shop_id": existing_shop.id,
                },
                status=status.HTTP_409_CONFLICT,
            )

        serializer = ShopProfileWriteSerializer(
            data=request.data,
            context={
                "request": request,
                "business": business,
            },
        )

        serializer.is_valid(
            raise_exception=True
        )

        # Lock and recheck the selected category.
        category = get_object_or_404(
            ShopCategory.objects.select_for_update(),
            pk=serializer.validated_data["category"].pk,
            is_active=True,
        )

        shop = serializer.save(
            business=business,
            category=category,
        )

        reset_business_approval(business)

        return Response(
            {
                "success": True,
                "message": (
                    "Shop profile created successfully. "
                    "Administrator approval is pending."
                ),
                "shop": OwnerShopSerializer(shop).data,
            },
            status=status.HTTP_201_CREATED,
        )


# ==========================================
# OWNER SHOP DETAILS AND UPDATE
# ==========================================

class OwnerShopDetailView(ShoppingBaseView):

    permission_classes = [IsShoppingOwner]

    def get(self, request, shop_id):

        shop = get_object_or_404(
            owner_shops(request.user),
            pk=shop_id,
        )

        self.check_object_permissions(
            request,
            shop,
        )

        return Response({
            "success": True,
            "shop": OwnerShopSerializer(shop).data,
        })


    @transaction.atomic
    def patch(self, request, shop_id):

        reference = get_object_or_404(
            ShopProfile.objects.filter(
                business__owner_id=request.user.pk,
            ).only(
                "id",
                "business_id",
            ),
            pk=shop_id,
        )

        # Lock business before locking its shop.
        business = get_object_or_404(
            Business.objects.select_for_update(),
            pk=reference.business_id,
            owner_id=request.user.pk,
        )

        shop = get_object_or_404(
            ShopProfile.objects.select_for_update(),
            pk=shop_id,
            business_id=business.id,
        )

        shop.business = business

        self.check_object_permissions(
            request,
            shop,
        )

        validate_owned_retail_business(business)

        serializer = ShopProfileWriteSerializer(
            shop,
            data=request.data,
            partial=True,
            context={
                "request": request,
                "business": business,
            },
        )

        serializer.is_valid(
            raise_exception=True
        )

        changed_fields = {
            field: value

            for field, value
            in serializer.validated_data.items()

            if getattr(shop, field) != value
        }

        if not changed_fields:

            return Response({
                "success": True,
                "changed": False,
                "message": "No changes were required.",
                "shop": OwnerShopSerializer(shop).data,
            })

        # Recheck category availability when changed.
        if "category" in changed_fields:

            changed_fields["category"] = get_object_or_404(
                ShopCategory.objects.select_for_update(),
                pk=changed_fields["category"].pk,
                is_active=True,
            )

        for field, value in changed_fields.items():

            setattr(shop, field, value)

        shop.save(
            update_fields=[
                *changed_fields.keys(),
                "updated_at",
            ]
        )

        reset_business_approval(business)

        return Response({
            "success": True,
            "changed": True,
            "message": (
                "Shop profile updated successfully. "
                "Administrator approval is pending."
            ),
            "shop": OwnerShopSerializer(shop).data,
        })