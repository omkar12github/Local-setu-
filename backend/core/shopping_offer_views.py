from django.db import transaction
from django.db.models import Q, Count
from django.shortcuts import get_object_or_404
from django.utils import timezone

from rest_framework import serializers, status
from rest_framework.permissions import AllowAny
from rest_framework.exceptions import ValidationError
from rest_framework.response import Response

from core.models import (
    Business,
    ShopOffer,
    ShopModerationStatus,
)

from core.shopping_permissions import (
    IsShoppingOwner,
    public_shops,
    public_offers,
    owner_offers,
)

from core.shopping_serializers import (
    PublicShopOfferSerializer,
    OwnerShopOfferSerializer,
    ShopOfferWriteSerializer,
)

from core.shopping_views import (
    ShoppingBaseView,
    ShoppingPagination,
)

from core.shopping_product_views import (
    lock_owned_shop,
)


# ==========================================
# PUBLIC OFFER FILTER SERIALIZER
# ==========================================

class PublicOfferFilterSerializer(serializers.Serializer):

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

    sort = serializers.ChoiceField(
        choices=[
            "newest",
            "oldest",
            "ending_soon",
            "name_asc",
            "name_desc",
        ],
        default="newest",
    )


# ==========================================
# OWNER OFFER FILTER SERIALIZER
# ==========================================

class OwnerOfferFilterSerializer(serializers.Serializer):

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

    period = serializers.ChoiceField(
        choices=[
            "all",
            "current",
            "upcoming",
            "expired",
        ],
        default="all",
    )


# ==========================================
# OFFER CREATE SHOP VALIDATION
# ==========================================

class OfferCreateShopSerializer(serializers.Serializer):

    shop_id = serializers.IntegerField(
        min_value=1,
        max_value=9223372036854775807,
    )


# ==========================================
# FILTER PUBLIC OFFERS
# ==========================================

def filter_public_offers(queryset, request):

    serializer = PublicOfferFilterSerializer(
        data=request.query_params,
    )

    serializer.is_valid(raise_exception=True)

    data = serializer.validated_data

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
            Q(title__icontains=search)
            | Q(description__icontains=search)
            | Q(shop__business__business_name__icontains=search)
            | Q(shop__category__name__icontains=search)
        )

    sorting = {
        "newest": ("-created_at", "-id"),
        "oldest": ("created_at", "id"),
        "ending_soon": ("ends_at", "id"),
        "name_asc": ("title", "id"),
        "name_desc": ("-title", "id"),
    }

    return queryset.order_by(
        *sorting[data["sort"]]
    )


# ==========================================
# LOCK OWNED OFFER
# ==========================================

def lock_owned_offer(
    user,
    offer_id,
    require_retail=True,
):

    reference = get_object_or_404(

        ShopOffer.objects.filter(
            shop__business__owner_id=user.pk,
        ).only(
            "id",
            "shop_id",
        ),

        pk=offer_id,
    )

    # Maintain the existing lock order:
    # business -> shop -> category -> offer

    shop = lock_owned_shop(
        user,
        reference.shop_id,
        require_retail=require_retail,
    )

    offer = get_object_or_404(

        ShopOffer.objects.select_for_update(),

        pk=offer_id,
        shop_id=shop.pk,
    )

    offer.shop = shop

    return offer


# ==========================================
# 1. PUBLIC OFFER LIST
# ==========================================

class PublicOfferListView(ShoppingBaseView):

    permission_classes = [AllowAny]

    authentication_classes = []

    def get(self, request):

        queryset = filter_public_offers(
            public_offers(),
            request,
        )

        paginator = ShoppingPagination()

        offers = paginator.paginate_queryset(
            queryset,
            request,
            view=self,
        )

        serializer = PublicShopOfferSerializer(
            offers,
            many=True,
        )

        return paginator.shopping_response(
            serializer.data,
            "offers",
        )


# ==========================================
# 2. PUBLIC SHOP OFFERS
# ==========================================

class PublicShopOffersView(ShoppingBaseView):

    permission_classes = [AllowAny]

    authentication_classes = []

    def get(self, request, shop_id):

        shop = get_object_or_404(
            public_shops(),
            pk=shop_id,
        )

        queryset = public_offers().filter(
            shop_id=shop.pk,
        )

        queryset = filter_public_offers(
            queryset,
            request,
        )

        paginator = ShoppingPagination()

        offers = paginator.paginate_queryset(
            queryset,
            request,
            view=self,
        )

        serializer = PublicShopOfferSerializer(
            offers,
            many=True,
        )

        return paginator.shopping_response(
            serializer.data,
            "offers",
        )


# ==========================================
# 3. PUBLIC OFFER DETAILS
# ==========================================

class PublicOfferDetailView(ShoppingBaseView):

    permission_classes = [AllowAny]

    authentication_classes = []

    def get(self, request, offer_id):

        offer = get_object_or_404(
            public_offers(),
            pk=offer_id,
        )

        related_offers = public_offers().filter(
            shop_id=offer.shop_id,
        ).exclude(
            pk=offer.pk,
        ).order_by(
            "ends_at",
            "id",
        )[:4]

        return Response({
            "success": True,

            "offer": PublicShopOfferSerializer(
                offer
            ).data,

            "related_offers": PublicShopOfferSerializer(
                related_offers,
                many=True,
            ).data,
        })


# ==========================================
# 4. OWNER OFFER STATISTICS
# ==========================================

class OwnerOfferStatisticsView(ShoppingBaseView):

    permission_classes = [IsShoppingOwner]

    def get(self, request):

        queryset = owner_offers(request.user)

        serializer = OwnerOfferFilterSerializer(
            data=request.query_params,
        )

        serializer.is_valid(raise_exception=True)

        shop_id = serializer.validated_data.get(
            "shop_id"
        )

        if shop_id is not None:

            queryset = queryset.filter(
                shop_id=shop_id,
            )

        now = timezone.now()

        statistics = queryset.aggregate(

            total=Count("id"),

            approved=Count(
                "id",
                filter=Q(status="approved"),
            ),

            pending=Count(
                "id",
                filter=Q(status="pending"),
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

            current=Count(
                "id",
                filter=Q(
                    status="approved",
                    is_active=True,
                    starts_at__lte=now,
                    ends_at__gt=now,
                ),
            ),

            upcoming=Count(
                "id",
                filter=Q(starts_at__gt=now),
            ),

            expired=Count(
                "id",
                filter=Q(ends_at__lte=now),
            ),
        )

        published = public_offers().filter(
            pk__in=queryset.values("pk"),
        ).count()

        statistics["published"] = published

        return Response({
            "success": True,
            "statistics": statistics,
        })


# ==========================================
# 5. OWNER OFFER LIST AND CREATE
# ==========================================

class OwnerOfferListCreateView(ShoppingBaseView):

    permission_classes = [IsShoppingOwner]

    # ======================================
    # GET OWNER OFFERS
    # ======================================

    def get(self, request):

        queryset = owner_offers(request.user)

        serializer = OwnerOfferFilterSerializer(
            data=request.query_params,
        )

        serializer.is_valid(raise_exception=True)

        data = serializer.validated_data

        shop_id = data.get("shop_id")

        if shop_id is not None:

            queryset = queryset.filter(
                shop_id=shop_id,
            )

        offer_status = data.get("status")

        if offer_status and offer_status != "all":

            queryset = queryset.filter(
                status=offer_status,
            )

        search = data.get("search")

        if search:

            queryset = queryset.filter(
                Q(title__icontains=search)
                | Q(description__icontains=search)
                | Q(shop__business__business_name__icontains=search)
            )

        period = data.get("period")

        now = timezone.now()

        if period == "current":

            queryset = queryset.filter(
                starts_at__lte=now,
                ends_at__gt=now,
            )

        elif period == "upcoming":

            queryset = queryset.filter(
                starts_at__gt=now,
            )

        elif period == "expired":

            queryset = queryset.filter(
                ends_at__lte=now,
            )

        paginator = ShoppingPagination()

        offers = paginator.paginate_queryset(
            queryset,
            request,
            view=self,
        )

        response_serializer = OwnerShopOfferSerializer(
            offers,
            many=True,
        )

        return paginator.shopping_response(
            response_serializer.data,
            "offers",
        )

    # ======================================
    # CREATE OFFER
    # ======================================

    @transaction.atomic
    def post(self, request):

        shop_serializer = OfferCreateShopSerializer(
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

        serializer = ShopOfferWriteSerializer(
            data=request.data,
            context={
                "request": request,
                "shop": shop,
            },
        )

        serializer.is_valid(
            raise_exception=True,
        )

        offer = serializer.save(

            shop=shop,

            status=ShopModerationStatus.PENDING,

            moderation_note="",
        )

        return Response(
            {
                "success": True,

                "message": (
                    "Offer created successfully. "
                    "Administrator approval is pending."
                ),

                "offer": OwnerShopOfferSerializer(
                    offer
                ).data,
            },

            status=status.HTTP_201_CREATED,
        )


# ==========================================
# 6. OWNER OFFER DETAILS
# ==========================================

class OwnerOfferDetailView(ShoppingBaseView):

    permission_classes = [IsShoppingOwner]

    # ======================================
    # GET OFFER
    # ======================================

    def get(self, request, offer_id):

        offer = get_object_or_404(
            owner_offers(request.user),
            pk=offer_id,
        )

        self.check_object_permissions(
            request,
            offer,
        )

        return Response({
            "success": True,

            "offer": OwnerShopOfferSerializer(
                offer
            ).data,
        })

    # ======================================
    # UPDATE OFFER
    # ======================================

    @transaction.atomic
    def patch(self, request, offer_id):

        offer = lock_owned_offer(
            request.user,
            offer_id,
        )

        self.check_object_permissions(
            request,
            offer,
        )

        if "shop_id" in request.data or "shop" in request.data:

            raise ValidationError({
                "shop_id": (
                    "An existing offer cannot be moved "
                    "to another shop."
                )
            })

        serializer = ShopOfferWriteSerializer(

            offer,

            data=request.data,

            partial=True,

            context={
                "request": request,
                "shop": offer.shop,
            },
        )

        serializer.is_valid(
            raise_exception=True,
        )

        changed_fields = {

            field: value

            for field, value
            in serializer.validated_data.items()

            if getattr(offer, field) != value
        }

        if not changed_fields:

            return Response({
                "success": True,

                "changed": False,

                "message": "No changes were required.",

                "offer": OwnerShopOfferSerializer(
                    offer
                ).data,
            })

        # Do not allow an expired offer to be
        # activated without extending its end date.

        effective_active = changed_fields.get(
            "is_active",
            offer.is_active,
        )

        effective_end = changed_fields.get(
            "ends_at",
            offer.ends_at,
        )

        if (
            effective_active
            and effective_end <= timezone.now()
        ):

            raise ValidationError({
                "ends_at": (
                    "Extend the offer end date before "
                    "activating or updating an expired offer."
                )
            })

        for field, value in changed_fields.items():

            setattr(
                offer,
                field,
                value,
            )

        # Changed offers require fresh moderation.

        offer.status = ShopModerationStatus.PENDING

        offer.moderation_note = ""

        offer.save(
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
                "Offer updated successfully. "
                "Administrator approval is pending."
            ),

            "offer": OwnerShopOfferSerializer(
                offer
            ).data,
        })

    # ======================================
    # DELETE OFFER
    # ======================================

    @transaction.atomic
    def delete(self, request, offer_id):

        offer = lock_owned_offer(
            request.user,
            offer_id,
            require_retail=False,
        )

        self.check_object_permissions(
            request,
            offer,
        )

        deleted_id = offer.pk

        offer.delete()

        return Response({
            "success": True,

            "message": "Offer deleted successfully.",

            "offer_id": deleted_id,
        })