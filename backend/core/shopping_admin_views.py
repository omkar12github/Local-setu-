from django.db import transaction, IntegrityError
from django.db.models import Q, Count
from django.shortcuts import get_object_or_404
from django.utils import timezone

from rest_framework import serializers, status
from rest_framework.exceptions import ValidationError
from rest_framework.response import Response

from core.models import (
    Business,
    ShopCategory,
    ShopProfile,
    ShopProduct,
    ShopProductImage,
    ShopOffer,
    ShopEnquiry,
    SavedProduct,
    ShopModerationStatus,
)

from core.shopping_permissions import (
    IsShoppingAdmin,
    public_shops,
    public_products,
    public_offers,
)

from core.shopping_serializers import (
    AdminShopCategorySerializer,
    AdminShopSerializer,
    AdminShopProductSerializer,
    AdminShopOfferSerializer,
    ShoppingModerationSerializer,
)

from core.shopping_views import (
    ShoppingBaseView,
    ShoppingPagination,
)

from core.shopping_image_views import serve_product_image

from core.shopping_image_utils import (
    validate_product_image_slot,
)


# ==========================================
# ADMIN BASE VIEW
# ==========================================

class AdminShoppingBaseView(ShoppingBaseView):

    permission_classes = [IsShoppingAdmin]


# ==========================================
# ADMIN FILTER SERIALIZERS
# ==========================================

class AdminShoppingFilterSerializer(serializers.Serializer):

    search = serializers.CharField(
        max_length=100,
        required=False,
        allow_blank=True,
    )

    status = serializers.ChoiceField(
        choices=[
            "all",
            "pending",
            "approved",
            "rejected",
        ],
        default="all",
    )

    district = serializers.ChoiceField(
        choices=[
            ("all", "All Districts"),
            *Business.DISTRICT_CHOICES,
        ],
        default="all",
    )

    category = serializers.CharField(
        max_length=100,
        required=False,
        allow_blank=True,
    )

    shop_id = serializers.IntegerField(
        min_value=1,
        max_value=9223372036854775807,
        required=False,
    )

    active = serializers.ChoiceField(
        choices=["all", "active", "inactive"],
        default="all",
    )


class AdminCategoryFilterSerializer(serializers.Serializer):

    search = serializers.CharField(
        max_length=100,
        required=False,
        allow_blank=True,
    )

    active = serializers.ChoiceField(
        choices=["all", "active", "inactive"],
        default="all",
    )


class ExpectedTimestampSerializer(serializers.Serializer):

    expected_updated_at = serializers.DateTimeField()


# ==========================================
# ADMIN QUERYSETS
# ==========================================

def admin_shops():

    return ShopProfile.objects.select_related(
        "business",
        "category",
    )


def admin_products():

    return ShopProduct.objects.select_related(
        "shop",
        "shop__business",
        "shop__category",
    ).prefetch_related("images")


def admin_offers():

    return ShopOffer.objects.select_related(
        "shop",
        "shop__business",
        "shop__category",
    )


# ==========================================
# MODERATION STATISTICS
# ==========================================

def moderation_statistics(queryset):

    return queryset.aggregate(
        total=Count("id"),

        pending=Count(
            "id",
            filter=Q(status="pending"),
        ),

        approved=Count(
            "id",
            filter=Q(status="approved"),
        ),

        rejected=Count(
            "id",
            filter=Q(status="rejected"),
        ),

        active=Count(
            "id",
            filter=Q(is_active=True),
        ),

        inactive=Count(
            "id",
            filter=Q(is_active=False),
        ),
    )


# ==========================================
# ADMIN RECORD FILTERING
# ==========================================

def filter_admin_records(queryset, request, record_type):

    serializer = AdminShoppingFilterSerializer(
        data=request.query_params,
    )

    serializer.is_valid(raise_exception=True)

    data = serializer.validated_data

    is_shop = record_type == "shop"

    business_prefix = (
        "business__"
        if is_shop
        else "shop__business__"
    )

    category_prefix = (
        "category__"
        if is_shop
        else "shop__category__"
    )

    record_status = data.get("status")

    if record_status != "all":

        status_field = (
            "business__status"
            if is_shop
            else "status"
        )

        queryset = queryset.filter(
            **{status_field: record_status}
        )

    district = data.get("district")

    if district != "all":

        queryset = queryset.filter(
            **{
                f"{business_prefix}district": district
            }
        )

    category = data.get("category")

    if category and category != "all":

        queryset = queryset.filter(
            **{
                f"{category_prefix}slug": category
            }
        )

    shop_id = data.get("shop_id")

    if shop_id is not None:

        shop_field = "pk" if is_shop else "shop_id"

        queryset = queryset.filter(
            **{shop_field: shop_id}
        )

    active = data.get("active")

    if active != "all":

        queryset = queryset.filter(
            is_active=(active == "active")
        )

    search = data.get("search")

    if search:

        conditions = (
            Q(**{
                f"{business_prefix}business_name__icontains":
                    search
            })
            |
            Q(**{
                f"{business_prefix}town__icontains":
                    search
            })
            |
            Q(**{
                f"{category_prefix}name__icontains":
                    search
            })
        )

        if record_type == "product":

            conditions |= (
                Q(name__icontains=search)
                | Q(brand__icontains=search)
                | Q(sku__icontains=search)
            )

        elif record_type == "offer":

            conditions |= (
                Q(title__icontains=search)
                | Q(description__icontains=search)
            )

        elif record_type == "shop":

            conditions |= Q(tagline__icontains=search)

        queryset = queryset.filter(conditions)

    return queryset.order_by(
        "-created_at",
        "-id",
    )


# ==========================================
# ADMIN PAGINATION
# ==========================================

def admin_paginated_response(
    request,
    view,
    queryset,
    serializer_class,
    key,
):

    paginator = ShoppingPagination()

    records = paginator.paginate_queryset(
        queryset,
        request,
        view=view,
    )

    serializer = serializer_class(
        records,
        many=True,
    )

    return paginator.shopping_response(
        serializer.data,
        key,
    )


# ==========================================
# STALE UPDATE PROTECTION
# ==========================================

def stale_update_response():

    return Response(
        {
            "success": False,
            "message": (
                "This record has changed since it was loaded. "
                "Refresh the record and review it again."
            ),
        },
        status=status.HTTP_409_CONFLICT,
    )


# ==========================================
# DATABASE LOCKING HELPERS
# ==========================================

def lock_admin_shop(shop_id):

    reference = get_object_or_404(
        ShopProfile.objects.only(
            "id",
            "business_id",
        ),
        pk=shop_id,
    )

    business = get_object_or_404(
        Business.objects.select_for_update(),
        pk=reference.business_id,
    )

    shop = get_object_or_404(
        ShopProfile.objects.select_for_update(),
        pk=shop_id,
        business_id=business.pk,
    )

    category = get_object_or_404(
        ShopCategory.objects.select_for_update(),
        pk=shop.category_id,
    )

    shop.business = business

    shop.category = category

    return shop


def lock_admin_record(model, record_id):

    reference = get_object_or_404(
        model.objects.only(
            "id",
            "shop_id",
        ),
        pk=record_id,
    )

    shop = lock_admin_shop(
        reference.shop_id
    )

    record = get_object_or_404(
        model.objects.select_for_update(),
        pk=record_id,
        shop_id=shop.pk,
    )

    record.shop = shop

    return record


# ==========================================
# APPROVAL VALIDATION
# ==========================================

def validate_record_approval(record):

    if not record.is_active:

        raise ValidationError({
            "status": (
                "An inactive record cannot be approved."
            )
        })

    if not public_shops().filter(
        pk=record.shop_id
    ).exists():

        raise ValidationError({
            "status": (
                "The associated shop must be approved "
                "and active before publication."
            )
        })

    if isinstance(record, ShopOffer):

        if record.ends_at <= timezone.now():

            raise ValidationError({
                "status": (
                    "An expired offer cannot be approved."
                )
            })


# ==========================================
# COMMON MODERATION FUNCTION
# ==========================================

def moderate_record(
    request,
    record,
    serializer_class,
    response_key,
):

    serializer = ShoppingModerationSerializer(
        data=request.data,
    )

    serializer.is_valid(raise_exception=True)

    data = serializer.validated_data

    if record.updated_at != data["expected_updated_at"]:

        return stale_update_response()

    next_status = data["status"]

    moderation_note = data.get(
        "moderation_note",
        "",
    )

    if next_status == ShopModerationStatus.APPROVED:

        validate_record_approval(record)

    if (
        record.status == next_status
        and record.moderation_note == moderation_note
    ):

        return Response({
            "success": True,
            "changed": False,
            "message": "No changes were required.",
            response_key: serializer_class(record).data,
        })

    record.status = next_status

    record.moderation_note = moderation_note

    record.save(
        update_fields=[
            "status",
            "moderation_note",
            "updated_at",
        ]
    )

    return Response({
        "success": True,
        "changed": True,
        "message": (
            f"{response_key.capitalize()} "
            f"marked as {next_status}."
        ),
        response_key: serializer_class(record).data,
    })


# ==========================================
# 1. ADMIN SHOPPING STATISTICS
# ==========================================

class AdminShoppingStatisticsView(AdminShoppingBaseView):

    def get(self, request):

        shops = ShopProfile.objects.all()

        products = ShopProduct.objects.all()

        offers = ShopOffer.objects.all()

        now = timezone.now()

        product_stats = moderation_statistics(products)

        product_stats["published"] = (
            public_products().count()
        )

        offer_stats = moderation_statistics(offers)

        offer_stats["published"] = (
            public_offers().count()
        )

        offer_stats["upcoming"] = offers.filter(
            starts_at__gt=now
        ).count()

        offer_stats["expired"] = offers.filter(
            ends_at__lte=now
        ).count()

        return Response({
            "success": True,

            "statistics": {

                "categories": {
                    "total": ShopCategory.objects.count(),

                    "active": ShopCategory.objects.filter(
                        is_active=True
                    ).count(),

                    "inactive": ShopCategory.objects.filter(
                        is_active=False
                    ).count(),
                },

                "shops": {
                    "total": shops.count(),

                    "pending": shops.filter(
                        business__status="pending"
                    ).count(),

                    "approved": shops.filter(
                        business__status="approved"
                    ).count(),

                    "rejected": shops.filter(
                        business__status="rejected"
                    ).count(),

                    "published": public_shops().count(),
                },

                "products": product_stats,

                "offers": offer_stats,

                "enquiries": {

                    "total": ShopEnquiry.objects.count(),

                    "pending": ShopEnquiry.objects.filter(
                        status="pending"
                    ).count(),

                    "responded": ShopEnquiry.objects.filter(
                        status="responded"
                    ).count(),

                    "closed": ShopEnquiry.objects.filter(
                        status="closed"
                    ).count(),
                },

                "saved_products": {
                    "total": SavedProduct.objects.count(),
                },

                "product_images": {
                    "total": ShopProductImage.objects.count(),
                },
            },
        })


# ==========================================
# 2. ADMIN CATEGORY LIST AND CREATE
# ==========================================

class AdminShopCategoryListCreateView(AdminShoppingBaseView):

    def get(self, request):

        queryset = ShopCategory.objects.all()

        serializer = AdminCategoryFilterSerializer(
            data=request.query_params,
        )

        serializer.is_valid(raise_exception=True)

        data = serializer.validated_data

        search = data.get("search")

        if search:

            queryset = queryset.filter(
                Q(name__icontains=search)
                | Q(slug__icontains=search)
            )

        active = data.get("active")

        if active != "all":

            queryset = queryset.filter(
                is_active=(active == "active")
            )

        return admin_paginated_response(
            request,
            self,
            queryset,
            AdminShopCategorySerializer,
            "categories",
        )

    def post(self, request):

        serializer = AdminShopCategorySerializer(
            data=request.data,
        )

        serializer.is_valid(raise_exception=True)

        try:

            with transaction.atomic():

                category = serializer.save()

        except IntegrityError:

            return Response(
                {
                    "success": False,
                    "message": (
                        "Category name or slug already exists."
                    ),
                },
                status=status.HTTP_409_CONFLICT,
            )

        return Response(
            {
                "success": True,
                "message": "Category created successfully.",
                "category": AdminShopCategorySerializer(
                    category
                ).data,
            },
            status=status.HTTP_201_CREATED,
        )


# ==========================================
# 3. ADMIN CATEGORY DETAILS AND UPDATE
# ==========================================

class AdminShopCategoryDetailView(AdminShoppingBaseView):

    def get(self, request, category_id):

        category = get_object_or_404(
            ShopCategory,
            pk=category_id,
        )

        return Response({
            "success": True,
            "category": AdminShopCategorySerializer(
                category
            ).data,
        })

    def patch(self, request, category_id):

        try:

            with transaction.atomic():

                category = get_object_or_404(
                    ShopCategory.objects.select_for_update(),
                    pk=category_id,
                )

                timestamp = ExpectedTimestampSerializer(
                    data=request.data,
                )

                timestamp.is_valid(
                    raise_exception=True
                )

                if (
                    category.updated_at
                    != timestamp.validated_data[
                        "expected_updated_at"
                    ]
                ):

                    return stale_update_response()

                serializer = AdminShopCategorySerializer(
                    category,
                    data=request.data,
                    partial=True,
                )

                serializer.is_valid(
                    raise_exception=True
                )

                changed_fields = {
                    field: value

                    for field, value
                    in serializer.validated_data.items()

                    if getattr(category, field) != value
                }

                if not changed_fields:

                    return Response({
                        "success": True,
                        "changed": False,
                        "message": "No changes were required.",
                        "category": AdminShopCategorySerializer(
                            category
                        ).data,
                    })

                for field, value in changed_fields.items():

                    setattr(
                        category,
                        field,
                        value,
                    )

                category.save(
                    update_fields=[
                        *changed_fields.keys(),
                        "updated_at",
                    ]
                )

        except IntegrityError:

            return Response(
                {
                    "success": False,
                    "message": (
                        "Category name conflicts with "
                        "an existing category."
                    ),
                },
                status=status.HTTP_409_CONFLICT,
            )

        return Response({
            "success": True,
            "changed": True,
            "message": "Category updated successfully.",
            "category": AdminShopCategorySerializer(
                category
            ).data,
        })


# ==========================================
# 4. ADMIN SHOP LIST
# ==========================================

class AdminShopListView(AdminShoppingBaseView):

    def get(self, request):

        queryset = filter_admin_records(
            admin_shops(),
            request,
            "shop",
        )

        return admin_paginated_response(
            request,
            self,
            queryset,
            AdminShopSerializer,
            "shops",
        )


# ==========================================
# 5. ADMIN SHOP DETAILS
# ==========================================

class AdminShopDetailView(AdminShoppingBaseView):

    def get(self, request, shop_id):

        shop = get_object_or_404(
            admin_shops(),
            pk=shop_id,
        )

        return Response({
            "success": True,

            "shop": AdminShopSerializer(shop).data,

            "statistics": {

                "products": shop.products.count(),

                "pending_products": shop.products.filter(
                    status="pending"
                ).count(),

                "offers": shop.offers.count(),

                "pending_offers": shop.offers.filter(
                    status="pending"
                ).count(),

                "enquiries": shop.enquiries.count(),
            },
        })


# ==========================================
# 6. ADMIN PRODUCT LIST
# ==========================================

class AdminProductListView(AdminShoppingBaseView):

    def get(self, request):

        queryset = filter_admin_records(
            admin_products(),
            request,
            "product",
        )

        return admin_paginated_response(
            request,
            self,
            queryset,
            AdminShopProductSerializer,
            "products",
        )


# ==========================================
# 7. ADMIN PRODUCT DETAILS
# ==========================================

class AdminProductDetailView(AdminShoppingBaseView):

    def get(self, request, product_id):

        product = get_object_or_404(
            admin_products(),
            pk=product_id,
        )

        return Response({
            "success": True,
            "product": AdminShopProductSerializer(
                product
            ).data,
        })


# ==========================================
# 8. ADMIN PRODUCT MODERATION
# ==========================================

class AdminProductModerationView(AdminShoppingBaseView):

    @transaction.atomic
    def patch(self, request, product_id):

        product = lock_admin_record(
            ShopProduct,
            product_id,
        )

        return moderate_record(
            request,
            product,
            AdminShopProductSerializer,
            "product",
        )


# ==========================================
# 9. ADMIN PRODUCT IMAGE PREVIEW
# ==========================================

class AdminProductImageView(AdminShoppingBaseView):

    def get(self, request, product_id, slot):

        validate_product_image_slot(slot)

        image = get_object_or_404(
            ShopProductImage,
            product_id=product_id,
            slot=slot,
        )

        return serve_product_image(image)


# ==========================================
# 10. ADMIN OFFER LIST
# ==========================================

class AdminOfferListView(AdminShoppingBaseView):

    def get(self, request):

        queryset = filter_admin_records(
            admin_offers(),
            request,
            "offer",
        )

        return admin_paginated_response(
            request,
            self,
            queryset,
            AdminShopOfferSerializer,
            "offers",
        )


# ==========================================
# 11. ADMIN OFFER DETAILS
# ==========================================

class AdminOfferDetailView(AdminShoppingBaseView):

    def get(self, request, offer_id):

        offer = get_object_or_404(
            admin_offers(),
            pk=offer_id,
        )

        return Response({
            "success": True,
            "offer": AdminShopOfferSerializer(
                offer
            ).data,
        })


# ==========================================
# 12. ADMIN OFFER MODERATION
# ==========================================

class AdminOfferModerationView(AdminShoppingBaseView):

    @transaction.atomic
    def patch(self, request, offer_id):

        offer = lock_admin_record(
            ShopOffer,
            offer_id,
        )

        return moderate_record(
            request,
            offer,
            AdminShopOfferSerializer,
            "offer",
        )