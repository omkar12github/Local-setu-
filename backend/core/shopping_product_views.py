from django.db.models import F
from decimal import Decimal

from django.db import transaction
from django.db.models import Q, DecimalField
from django.db.models.functions import Coalesce
from django.shortcuts import get_object_or_404

from rest_framework import serializers, status
from rest_framework.exceptions import PermissionDenied, ValidationError
from rest_framework.permissions import AllowAny
from rest_framework.response import Response

from core.models import (
    Business,
    ShopCategory,
    ShopProfile,
    ShopProduct,
    ShopModerationStatus,
)

from core.shopping_permissions import (
    IsShoppingOwner,
    is_shopping_owner,
    public_shops,
    public_products,
    owner_products,
)

from core.shopping_serializers import (
    PublicShopProductSerializer,
    OwnerShopProductSerializer,
    ShopProductWriteSerializer,
)

from core.shopping_views import (
    ShoppingBaseView,
    ShoppingPagination,
    validate_owned_retail_business,
)


# ==========================================
# PUBLIC PRODUCT FILTER VALIDATION
# ==========================================

class PublicProductFilterSerializer(serializers.Serializer):

    discount_only = serializers.BooleanField(
        required=False,
        default=False,
    )

    district = serializers.ChoiceField(
        choices=[
            ("all", "All Districts"),
            *Business.DISTRICT_CHOICES,
        ],
        required=False,
    )

    category = serializers.CharField(
        max_length=100,
        required=False,
        allow_blank=True,
    )

    town = serializers.CharField(
        max_length=100,
        required=False,
        allow_blank=True,
    )

    search = serializers.CharField(
        max_length=100,
        required=False,
        allow_blank=True,
    )

    stock_status = serializers.ChoiceField(
        choices=[
            ("all", "All"),
            *ShopProduct.StockStatus.choices,
        ],
        required=False,
    )

    min_price = serializers.DecimalField(
        max_digits=12,
        decimal_places=2,
        min_value=Decimal("0.00"),
        required=False,
    )

    max_price = serializers.DecimalField(
        max_digits=12,
        decimal_places=2,
        min_value=Decimal("0.00"),
        required=False,
    )

    sort = serializers.ChoiceField(
        choices=[
            "newest",
            "oldest",
            "price_low",
            "price_high",
            "name_asc",
            "name_desc",
        ],
        default="newest",
    )

    def validate(self, attrs):

        min_price = attrs.get("min_price")
        max_price = attrs.get("max_price")

        if (
            min_price is not None
            and max_price is not None
            and min_price > max_price
        ):

            raise serializers.ValidationError({
                "max_price": (
                    "Maximum price cannot be less "
                    "than minimum price."
                )
            })

        return attrs


# ==========================================
# OWNER PRODUCT FILTER VALIDATION
# ==========================================

class OwnerProductFilterSerializer(serializers.Serializer):

    shop_id = serializers.IntegerField(
        min_value=1,
        max_value=9223372036854775807,
        required=False,
    )

    search = serializers.CharField(
        max_length=100,
        required=False,
        allow_blank=True,
    )

    status = serializers.ChoiceField(
        choices=[
            ("all", "All"),
            *ShopModerationStatus.choices,
        ],
        required=False,
    )

    stock_status = serializers.ChoiceField(
        choices=[
            ("all", "All"),
            *ShopProduct.StockStatus.choices,
        ],
        required=False,
    )


# ==========================================
# PRODUCT CREATE SHOP VALIDATION
# ==========================================

class ProductCreateShopSerializer(serializers.Serializer):

    shop_id = serializers.IntegerField(
        min_value=1,
        max_value=9223372036854775807,
    )


# ==========================================
# PUBLIC PRODUCT FILTER HELPER
# ==========================================

def filter_public_products(queryset, request):

    filters = PublicProductFilterSerializer(
        data=request.query_params,
    )

    filters.is_valid(raise_exception=True)

    data = filters.validated_data

    district = data.get("district")

    if district and district != "all":

        queryset = queryset.filter(
            shop__business__district=district,
        )

    category = data.get("category")

    if category and category != "all":

        queryset = queryset.filter(
            shop__category__slug=category,
        )

    town = data.get("town")

    if town:

        queryset = queryset.filter(
            shop__business__town__icontains=town,
        )

    search = data.get("search")

    if search:

        queryset = queryset.filter(

            Q(name__icontains=search)
            | Q(brand__icontains=search)
            | Q(product_type__icontains=search)
            | Q(description__icontains=search)
            | Q(shop__business__business_name__icontains=search)
            | Q(shop__category__name__icontains=search)

        )

    stock_status = data.get("stock_status")

    if stock_status and stock_status != "all":

        queryset = queryset.filter(
            stock_status=stock_status,
        )

    # Use discounted price when available.
    queryset = queryset.annotate(

        effective_price=Coalesce(
            "discounted_price",
            "price",
            output_field=DecimalField(
                max_digits=12,
                decimal_places=2,
            ),
        )

    )

    if data.get("discount_only"):
        queryset = queryset.filter(
            discounted_price__isnull=False,
            discounted_price__lt=F("price"),
        )

    min_price = data.get("min_price")

    if min_price is not None:

        queryset = queryset.filter(
            effective_price__gte=min_price,
        )

    max_price = data.get("max_price")

    if max_price is not None:

        queryset = queryset.filter(
            effective_price__lte=max_price,
        )

    sorting = {

        "newest": (
            "-created_at",
            "-id",
        ),

        "oldest": (
            "created_at",
            "id",
        ),

        "price_low": (
            "effective_price",
            "id",
        ),

        "price_high": (
            "-effective_price",
            "id",
        ),

        "name_asc": (
            "name",
            "id",
        ),

        "name_desc": (
            "-name",
            "id",
        ),

    }

    return queryset.order_by(
        *sorting[data["sort"]]
    )


# ==========================================
# LOCK AND VALIDATE OWNED SHOP
# ==========================================

def lock_owned_shop(user, shop_id, require_retail=True):

    reference = get_object_or_404(

        ShopProfile.objects.filter(
            business__owner_id=user.pk,
        ).only(
            "id",
            "business_id",
        ),

        pk=shop_id,
    )

    # Always lock the business before its shop.
    business = get_object_or_404(

        Business.objects.select_for_update(),

        pk=reference.business_id,
        owner_id=user.pk,
    )

    shop = get_object_or_404(

        ShopProfile.objects.select_for_update(),

        pk=shop_id,
        business_id=business.pk,
    )

    shop.business = business

    if not is_shopping_owner(business.owner):

        raise PermissionDenied(
            "An active business owner account is required."
        )

    if require_retail:

        validate_owned_retail_business(business)

        category = get_object_or_404(

            ShopCategory.objects.select_for_update(),

            pk=shop.category_id,
            is_active=True,
        )

        shop.category = category

    return shop


# ==========================================
# LOCK OWNED PRODUCT
# ==========================================

def lock_owned_product(
    user,
    product_id,
    require_retail=True,
):

    reference = get_object_or_404(

        ShopProduct.objects.filter(
            shop__business__owner_id=user.pk,
        ).only(
            "id",
            "shop_id",
        ),

        pk=product_id,
    )

    shop = lock_owned_shop(
        user,
        reference.shop_id,
        require_retail=require_retail,
    )

    product = get_object_or_404(

        ShopProduct.objects.select_for_update(),

        pk=product_id,
        shop_id=shop.pk,
    )

    product.shop = shop

    return product


# ==========================================
# 1. PUBLIC PRODUCT LIST
# ==========================================

class PublicProductListView(ShoppingBaseView):

    permission_classes = [AllowAny]

    authentication_classes = []

    def get(self, request):

        queryset = filter_public_products(
            public_products(),
            request,
        )

        paginator = ShoppingPagination()

        products = paginator.paginate_queryset(
            queryset,
            request,
            view=self,
        )

        serializer = PublicShopProductSerializer(
            products,
            many=True,
        )

        return paginator.shopping_response(
            serializer.data,
            "products",
        )


# ==========================================
# 2. PUBLIC SHOP PRODUCT CATALOGUE
# ==========================================

class PublicShopProductsView(ShoppingBaseView):

    permission_classes = [AllowAny]

    authentication_classes = []

    def get(self, request, shop_id):

        shop = get_object_or_404(
            public_shops(),
            pk=shop_id,
        )

        queryset = public_products().filter(
            shop_id=shop.pk,
        )

        queryset = filter_public_products(
            queryset,
            request,
        )

        paginator = ShoppingPagination()

        products = paginator.paginate_queryset(
            queryset,
            request,
            view=self,
        )

        serializer = PublicShopProductSerializer(
            products,
            many=True,
        )

        return paginator.shopping_response(
            serializer.data,
            "products",
        )


# ==========================================
# 3. PUBLIC PRODUCT DETAILS
# ==========================================

class PublicProductDetailView(ShoppingBaseView):

    permission_classes = [AllowAny]

    authentication_classes = []

    def get(self, request, product_id):

        product = get_object_or_404(
            public_products(),
            pk=product_id,
        )

        related_products = public_products().filter(

            shop__category_id=product.shop.category_id,

            shop__business__district=(
                product.shop.business.district
            ),

        ).exclude(
            pk=product.pk,
        ).order_by(
            "-created_at",
            "-id",
        )[:4]

        return Response({

            "success": True,

            "contact_whatsapp": (
                product.shop.business.whatsapp_number
                if (
                    product.shop.business.show_public_whatsapp
                    and product.shop.business.whatsapp_number
                )
                else None
            ),

            "product": PublicShopProductSerializer(
                product
            ).data,

            "related_products": PublicShopProductSerializer(
                related_products,
                many=True,
            ).data,

        })


# ==========================================
# 4. OWNER PRODUCT STATISTICS
# ==========================================

class OwnerProductStatisticsView(ShoppingBaseView):

    permission_classes = [IsShoppingOwner]

    def get(self, request):

        queryset = owner_products(request.user)

        filters = OwnerProductFilterSerializer(
            data=request.query_params,
        )

        filters.is_valid(raise_exception=True)

        shop_id = filters.validated_data.get("shop_id")

        if shop_id is not None:

            queryset = queryset.filter(
                shop_id=shop_id,
            )

        return Response({

            "success": True,

            "statistics": {

                "total": queryset.count(),

                "approved": queryset.filter(
                    status="approved",
                ).count(),

                "pending": queryset.filter(
                    status="pending",
                ).count(),

                "rejected": queryset.filter(
                    status="rejected",
                ).count(),

                "active": queryset.filter(
                    is_active=True,
                ).count(),

                "inactive": queryset.filter(
                    is_active=False,
                ).count(),

                "in_stock": queryset.filter(
                    stock_status="in_stock",
                ).count(),

                "out_of_stock": queryset.filter(
                    stock_status="out_of_stock",
                ).count(),

                "on_request": queryset.filter(
                    stock_status="on_request",
                ).count(),

            },

        })


# ==========================================
# 5. OWNER PRODUCT LIST AND CREATE
# ==========================================

class OwnerProductListCreateView(ShoppingBaseView):

    permission_classes = [IsShoppingOwner]

    # ======================================
    # GET OWNER PRODUCTS
    # ======================================

    def get(self, request):

        queryset = owner_products(request.user)

        filters = OwnerProductFilterSerializer(
            data=request.query_params,
        )

        filters.is_valid(raise_exception=True)

        data = filters.validated_data

        shop_id = data.get("shop_id")

        if shop_id is not None:

            queryset = queryset.filter(
                shop_id=shop_id,
            )

        product_status = data.get("status")

        if product_status and product_status != "all":

            queryset = queryset.filter(
                status=product_status,
            )

        stock_status = data.get("stock_status")

        if stock_status and stock_status != "all":

            queryset = queryset.filter(
                stock_status=stock_status,
            )

        search = data.get("search")

        if search:

            queryset = queryset.filter(

                Q(name__icontains=search)
                | Q(brand__icontains=search)
                | Q(sku__icontains=search)
                | Q(product_type__icontains=search)
                | Q(shop__business__business_name__icontains=search)

            )

        paginator = ShoppingPagination()

        products = paginator.paginate_queryset(
            queryset,
            request,
            view=self,
        )

        serializer = OwnerShopProductSerializer(
            products,
            many=True,
        )

        return paginator.shopping_response(
            serializer.data,
            "products",
        )

    # ======================================
    # CREATE PRODUCT
    # ======================================

    @transaction.atomic
    def post(self, request):

        shop_serializer = ProductCreateShopSerializer(
            data=request.data,
        )

        shop_serializer.is_valid(
            raise_exception=True,
        )

        shop = lock_owned_shop(

            request.user,

            shop_serializer.validated_data["shop_id"],

        )

        self.check_object_permissions(
            request,
            shop,
        )

        serializer = ShopProductWriteSerializer(

            data=request.data,

            context={
                "request": request,
                "shop": shop,
            },

        )

        serializer.is_valid(
            raise_exception=True,
        )

        product = serializer.save(

            shop=shop,

            status=ShopModerationStatus.PENDING,

            moderation_note="",

        )

        return Response(

            {
                "success": True,

                "message": (
                    "Product created successfully. "
                    "Administrator approval is pending."
                ),

                "product": OwnerShopProductSerializer(
                    product
                ).data,

            },

            status=status.HTTP_201_CREATED,

        )


# ==========================================
# 6. OWNER PRODUCT DETAILS
# ==========================================

class OwnerProductDetailView(ShoppingBaseView):

    permission_classes = [IsShoppingOwner]

    # ======================================
    # GET SINGLE PRODUCT
    # ======================================

    def get(self, request, product_id):

        product = get_object_or_404(

            owner_products(request.user),

            pk=product_id,
        )

        self.check_object_permissions(
            request,
            product,
        )

        return Response({

            "success": True,

            "product": OwnerShopProductSerializer(
                product
            ).data,

        })

    # ======================================
    # UPDATE PRODUCT
    # ======================================

    @transaction.atomic
    def patch(self, request, product_id):

        product = lock_owned_product(
            request.user,
            product_id,
        )

        self.check_object_permissions(
            request,
            product,
        )

        if "shop_id" in request.data or "shop" in request.data:

            raise ValidationError({

                "shop_id": (
                    "An existing product cannot be moved "
                    "to another shop."
                )

            })

        serializer = ShopProductWriteSerializer(

            product,

            data=request.data,

            partial=True,

            context={
                "request": request,
                "shop": product.shop,
            },

        )

        serializer.is_valid(
            raise_exception=True,
        )

        changed_fields = {

            field: value

            for field, value
            in serializer.validated_data.items()

            if getattr(product, field) != value

        }

        # Keep approval status if nothing changed.
        if not changed_fields:

            return Response({

                "success": True,

                "changed": False,

                "message": "No changes were required.",

                "product": OwnerShopProductSerializer(
                    product
                ).data,

            })

        for field, value in changed_fields.items():

            setattr(
                product,
                field,
                value,
            )

        # Changed products require fresh moderation.
        product.status = ShopModerationStatus.PENDING

        product.moderation_note = ""

        product.save(

            update_fields=[

                *changed_fields.keys(),

                "status",

                "moderation_note",

                "updated_at",

            ]

        )

        return Response({

            "success": True,

            "changed": True,

            "message": (
                "Product updated successfully. "
                "Administrator approval is pending."
            ),

            "product": OwnerShopProductSerializer(
                product
            ).data,

        })

    # ======================================
    # DELETE PRODUCT
    # ======================================

    @transaction.atomic
    def delete(self, request, product_id):

        product = lock_owned_product(

            request.user,

            product_id,

            require_retail=False,

        )

        self.check_object_permissions(
            request,
            product,
        )

        deleted_id = product.pk

        product.delete()

        return Response({

            "success": True,

            "message": "Product deleted successfully.",

            "product_id": deleted_id,

        })
