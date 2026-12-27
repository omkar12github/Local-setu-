from django.urls import reverse
from decimal import Decimal

from django.utils import timezone

from rest_framework import serializers

from core.models import (
    ShopCategory,
    ShopProfile,
    ShopProduct,
    ShopProductImage,
    ShopOffer,
    ShopEnquiry,
    SavedProduct,
    ShopModerationStatus,
)

from core.shopping_categories import SHOPPING_CATEGORY

from core.shopping_permissions import (
    public_shops,
    public_products,
)


# ==========================================
# 1. SHOP CATEGORY SERIALIZER
# ==========================================

class ShopCategorySerializer(serializers.ModelSerializer):

    class Meta:
        model = ShopCategory

        fields = [
            "id",
            "name",
            "slug",
            "icon",
            "description",
            "sort_order",
            "is_active",
        ]

        read_only_fields = fields


# ==========================================
# ADMIN CATEGORY SERIALIZER
# ==========================================

class AdminShopCategorySerializer(serializers.ModelSerializer):

    class Meta:
        model = ShopCategory

        fields = [
            "id",
            "name",
            "slug",
            "icon",
            "description",
            "sort_order",
            "is_active",
            "created_at",
            "updated_at",
        ]

        read_only_fields = [
            "id",
            "created_at",
            "updated_at",
        ]

    def validate_slug(self, value):

        if self.instance and value != self.instance.slug:

            raise serializers.ValidationError(
                "An existing category slug cannot be changed."
            )

        return value


# ==========================================
# 2. PUBLIC SHOP SERIALIZER
# ==========================================

class PublicShopSerializer(serializers.ModelSerializer):

    business_id = serializers.IntegerField(
        read_only=True,
    )

    business_name = serializers.CharField(
        source="business.business_name",
        read_only=True,
    )

    district = serializers.CharField(
        source="business.district",
        read_only=True,
    )

    town = serializers.CharField(
        source="business.town",
        read_only=True,
    )

    pincode = serializers.CharField(
        source="business.pincode",
        read_only=True,
    )

    address = serializers.CharField(
        source="business.address",
        read_only=True,
    )

    description = serializers.CharField(
        source="business.description",
        read_only=True,
    )

    phone = serializers.CharField(
        source="business.phone",
        read_only=True,
    )

    opening_time = serializers.TimeField(
        source="business.opening_time",
        read_only=True,
    )

    closing_time = serializers.TimeField(
        source="business.closing_time",
        read_only=True,
    )

    category = ShopCategorySerializer(
        read_only=True,
    )

    contact_whatsapp = serializers.SerializerMethodField()

    def get_contact_whatsapp(self, shop):
        business = shop.business

        if (
            business.show_public_whatsapp
            and business.whatsapp_number
        ):
            return business.whatsapp_number

        return None

    def to_representation(self, instance):
        data = super().to_representation(instance)

        business = instance.business

        if not business.show_public_phone:
            data["phone"] = None

        if not business.show_public_address:
            data["address"] = None

        return data

    class Meta:

        model = ShopProfile

        fields = [
            "id",
            "business_id",
            "business_name",
            "category",
            "district",
            "town",
            "pincode",
            "address",
            "description",
            "phone",
            "contact_whatsapp",
            "opening_time",
            "closing_time",
            "tagline",
            "established_year",
            "home_delivery_available",
            "store_pickup_available",
        ]

        read_only_fields = fields


# ==========================================
# 3. OWNER SHOP SERIALIZER
# ==========================================

class OwnerShopSerializer(PublicShopSerializer):

    def to_representation(self, instance):
        data = super().to_representation(instance)

        request = self.context.get("request")
        user = getattr(request, "user", None)

        if (
            user
            and user.is_authenticated
            and user.pk == instance.business.owner_id
        ):
            data["phone"] = instance.business.phone
            data["address"] = instance.business.address

        return data


    business_status = serializers.CharField(
        source="business.status",
        read_only=True,
    )

    business_category = serializers.CharField(
        source="business.category",
        read_only=True,
    )

    business_review_note = serializers.CharField(
        source="business.review_note",
        read_only=True,
    )

    class Meta(PublicShopSerializer.Meta):

        fields = PublicShopSerializer.Meta.fields + [
            "business_status",
            "business_category",
            "business_review_note",
            "is_active",
            "created_at",
            "updated_at",
        ]

        read_only_fields = fields


# ==========================================
# 4. SHOP PROFILE CREATE / UPDATE
# ==========================================

class ShopProfileWriteSerializer(serializers.ModelSerializer):

    category = serializers.PrimaryKeyRelatedField(
        queryset=ShopCategory.objects.filter(
            is_active=True,
        ),
    )

    established_year = serializers.IntegerField(
        min_value=1,
        required=False,
        allow_null=True,
    )

    class Meta:

        model = ShopProfile

        fields = [
            "category",
            "tagline",
            "established_year",
            "home_delivery_available",
            "store_pickup_available",
            "is_active",
        ]

    def validate_established_year(self, value):

        if value is None:
            return value

        if value > timezone.now().year:

            raise serializers.ValidationError(
                "Established year cannot be in the future."
            )

        return value

    def validate(self, attrs):

        business = (
            self.instance.business
            if self.instance
            else self.context.get("business")
        )

        if business is None:

            raise serializers.ValidationError(
                "A valid business is required."
            )

        if business.category != SHOPPING_CATEGORY:

            raise serializers.ValidationError(
                "The business must belong to Shopping & Retail."
            )

        if not self.instance:

            if ShopProfile.objects.filter(
                business=business
            ).exists():

                raise serializers.ValidationError(
                    "A shop profile already exists for this business."
                )

        return attrs


# ==========================================
# 5. PRODUCT IMAGE SERIALIZER
# UPDATED - STEP 22.9
# ==========================================

class ShopProductImageSerializer(serializers.ModelSerializer):

    public_url = serializers.SerializerMethodField()

    class Meta:

        model = ShopProductImage

        fields = [
            "id",
            "slot",
            "alt_text",
            "public_url",
            "created_at",
            "updated_at",
        ]

        read_only_fields = fields

    def get_public_url(self, obj):

        return reverse(
            "public-product-image",
            kwargs={
                "product_id": obj.product_id,
                "slot": obj.slot,
            },
        )


# ==========================================
# 6. PUBLIC PRODUCT SERIALIZER
# ==========================================

class PublicShopProductSerializer(serializers.ModelSerializer):

    shop_id = serializers.IntegerField(
        read_only=True,
    )

    shop_name = serializers.CharField(
        source="shop.business.business_name",
        read_only=True,
    )

    business_id = serializers.IntegerField(
        source="shop.business_id",
        read_only=True,
    )

    category_name = serializers.CharField(
        source="shop.category.name",
        read_only=True,
    )

    category_slug = serializers.CharField(
        source="shop.category.slug",
        read_only=True,
    )

    district = serializers.CharField(
        source="shop.business.district",
        read_only=True,
    )

    town = serializers.CharField(
        source="shop.business.town",
        read_only=True,
    )

    selling_price = serializers.DecimalField(
        max_digits=12,
        decimal_places=2,
        read_only=True,
    )

    discount_percentage = serializers.IntegerField(
        read_only=True,
    )

    stock_label = serializers.CharField(
        source="get_stock_status_display",
        read_only=True,
    )

    images = ShopProductImageSerializer(
        many=True,
        read_only=True,
    )

    class Meta:

        model = ShopProduct

        fields = [
            "id",
            "shop_id",
            "shop_name",
            "business_id",
            "category_name",
            "category_slug",
            "district",
            "town",
            "name",
            "product_type",
            "brand",
            "description",
            "price",
            "discounted_price",
            "selling_price",
            "discount_percentage",
            "stock_status",
            "stock_label",
            "images",
            "created_at",
            "updated_at",
        ]

        read_only_fields = fields


# ==========================================
# 7. OWNER PRODUCT SERIALIZER
# ==========================================

class OwnerShopProductSerializer(PublicShopProductSerializer):

    class Meta(PublicShopProductSerializer.Meta):

        fields = PublicShopProductSerializer.Meta.fields + [
            "sku",
            "is_active",
            "status",
            "moderation_note",
        ]

        read_only_fields = fields


# ==========================================
# 8. PRODUCT CREATE / UPDATE
# ==========================================

class ShopProductWriteSerializer(serializers.ModelSerializer):

    price = serializers.DecimalField(
        max_digits=12,
        decimal_places=2,
        min_value=Decimal("0.00"),
    )

    discounted_price = serializers.DecimalField(
        max_digits=12,
        decimal_places=2,
        min_value=Decimal("0.00"),
        required=False,
        allow_null=True,
    )

    class Meta:

        model = ShopProduct

        fields = [
            "name",
            "product_type",
            "brand",
            "sku",
            "description",
            "price",
            "discounted_price",
            "stock_status",
            "is_active",
        ]

        validators = []

    def validate_name(self, value):

        value = value.strip()

        if not value:

            raise serializers.ValidationError(
                "Product name is required."
            )

        return value

    def validate_sku(self, value):

        return value.strip()

    def validate(self, attrs):

        shop = (
            self.instance.shop
            if self.instance
            else self.context.get("shop")
        )

        if shop is None:

            raise serializers.ValidationError(
                "A valid shop is required."
            )

        price = attrs.get(
            "price",
            getattr(self.instance, "price", None),
        )

        discounted_price = attrs.get(
            "discounted_price",
            getattr(
                self.instance,
                "discounted_price",
                None,
            ),
        )

        if (
            price is not None
            and discounted_price is not None
            and discounted_price > price
        ):

            raise serializers.ValidationError({
                "discounted_price": (
                    "Discounted price cannot exceed regular price."
                )
            })

        sku = attrs.get(
            "sku",
            getattr(self.instance, "sku", ""),
        )

        if sku:

            queryset = ShopProduct.objects.filter(
                shop=shop,
                sku=sku,
            )

            if self.instance:

                queryset = queryset.exclude(
                    pk=self.instance.pk
                )

            if queryset.exists():

                raise serializers.ValidationError({
                    "sku": (
                        "This SKU already exists in your shop."
                    )
                })

        return attrs


# ==========================================
# 9. PUBLIC SHOP OFFER SERIALIZER
# ==========================================

class PublicShopOfferSerializer(serializers.ModelSerializer):

    shop_id = serializers.IntegerField(
        read_only=True,
    )

    shop_name = serializers.CharField(
        source="shop.business.business_name",
        read_only=True,
    )

    class Meta:

        model = ShopOffer

        fields = [
            "id",
            "shop_id",
            "shop_name",
            "title",
            "description",
            "terms_and_conditions",
            "starts_at",
            "ends_at",
        ]

        read_only_fields = fields


# ==========================================
# 10. OWNER SHOP OFFER SERIALIZER
# ==========================================

class OwnerShopOfferSerializer(PublicShopOfferSerializer):

    is_current = serializers.BooleanField(
        read_only=True,
    )

    class Meta(PublicShopOfferSerializer.Meta):

        fields = PublicShopOfferSerializer.Meta.fields + [
            "status",
            "is_active",
            "is_current",
            "moderation_note",
            "created_at",
            "updated_at",
        ]

        read_only_fields = fields


# ==========================================
# 11. OFFER CREATE / UPDATE
# ==========================================

class ShopOfferWriteSerializer(serializers.ModelSerializer):

    starts_at = serializers.DateTimeField(
        default=timezone.now,
    )

    class Meta:

        model = ShopOffer

        fields = [
            "title",
            "description",
            "terms_and_conditions",
            "starts_at",
            "ends_at",
            "is_active",
        ]

    def validate_title(self, value):

        value = value.strip()

        if not value:

            raise serializers.ValidationError(
                "Offer title is required."
            )

        return value

    def validate_description(self, value):

        value = value.strip()

        if not value:

            raise serializers.ValidationError(
                "Offer description is required."
            )

        return value

    def validate(self, attrs):

        starts_at = attrs.get(
            "starts_at",
            getattr(
                self.instance,
                "starts_at",
                timezone.now(),
            ),
        )

        ends_at = attrs.get(
            "ends_at",
            getattr(self.instance, "ends_at", None),
        )

        if ends_at is None:

            raise serializers.ValidationError({
                "ends_at": "Offer end date is required."
            })

        if ends_at <= starts_at:

            raise serializers.ValidationError({
                "ends_at": (
                    "Offer end date must be after its start date."
                )
            })

        if not self.instance and ends_at <= timezone.now():

            raise serializers.ValidationError({
                "ends_at": (
                    "A new offer cannot already be expired."
                )
            })

        return attrs


# ==========================================
# 12. CUSTOMER ENQUIRY CREATE
# ==========================================

class ShopEnquiryCreateSerializer(serializers.ModelSerializer):

    shop_id = serializers.PrimaryKeyRelatedField(
        source="shop",
        queryset=public_shops(),
    )

    product_id = serializers.PrimaryKeyRelatedField(
        source="product",
        queryset=public_products(),
        required=False,
        allow_null=True,
    )

    class Meta:

        model = ShopEnquiry

        fields = [
            "shop_id",
            "product_id",
            "subject",
            "message",
        ]

    def validate_subject(self, value):

        value = value.strip()

        if not value:

            raise serializers.ValidationError(
                "Enquiry subject is required."
            )

        return value

    def validate_message(self, value):

        value = value.strip()

        if not value:

            raise serializers.ValidationError(
                "Enquiry message is required."
            )

        return value

    def validate(self, attrs):

        shop = attrs.get("shop")

        product = attrs.get("product")

        if product and product.shop_id != shop.pk:

            raise serializers.ValidationError({
                "product_id": (
                    "This product does not belong to the selected shop."
                )
            })

        request = self.context.get("request")

        if (
            request
            and request.user.is_authenticated
            and shop.business.owner_id == request.user.pk
        ):

            raise serializers.ValidationError(
                "You cannot enquire about your own shop."
            )

        return attrs


# ==========================================
# 13. PRIVATE CUSTOMER ENQUIRY SERIALIZER
# ==========================================

class ShopEnquirySerializer(serializers.ModelSerializer):

    shop_id = serializers.IntegerField(
        read_only=True,
    )

    shop_name = serializers.CharField(
        source="shop.business.business_name",
        read_only=True,
    )

    product_id = serializers.IntegerField(
        read_only=True,
        allow_null=True,
    )

    product_name = serializers.CharField(
        source="product.name",
        read_only=True,
        allow_null=True,
    )

    status_label = serializers.CharField(
        source="get_status_display",
        read_only=True,
    )

    class Meta:

        model = ShopEnquiry

        fields = [
            "id",
            "shop_id",
            "shop_name",
            "product_id",
            "product_name",
            "subject",
            "message",
            "owner_reply",
            "status",
            "status_label",
            "responded_at",
            "created_at",
            "updated_at",
        ]

        read_only_fields = fields


# ==========================================
# 14. OWNER ENQUIRY RESPONSE
# ==========================================

class ShopEnquiryReplySerializer(serializers.Serializer):

    owner_reply = serializers.CharField(
        max_length=1000,
        trim_whitespace=True,
        allow_blank=False,
    )


# ==========================================
# 15. SAVE PRODUCT SERIALIZER
# ==========================================

class SavedProductCreateSerializer(serializers.Serializer):

    product_id = serializers.PrimaryKeyRelatedField(
        source="product",
        queryset=public_products(),
    )


# ==========================================
# 16. SAVED PRODUCT DETAILS
# ==========================================

class SavedProductSerializer(serializers.ModelSerializer):

    product = PublicShopProductSerializer(
        read_only=True,
    )

    class Meta:

        model = SavedProduct

        fields = [
            "id",
            "product",
            "created_at",
        ]

        read_only_fields = fields


# ==========================================
# 17. ADMIN SHOP SERIALIZER
# ==========================================

class AdminShopSerializer(OwnerShopSerializer):

    owner_id = serializers.IntegerField(
        source="business.owner_id",
        read_only=True,
    )

    class Meta(OwnerShopSerializer.Meta):

        fields = OwnerShopSerializer.Meta.fields + [
            "owner_id",
        ]

        read_only_fields = fields


# ==========================================
# 18. ADMIN PRODUCT SERIALIZER
# ==========================================

class AdminShopProductSerializer(OwnerShopProductSerializer):

    owner_id = serializers.IntegerField(
        source="shop.business.owner_id",
        read_only=True,
    )

    class Meta(OwnerShopProductSerializer.Meta):

        fields = OwnerShopProductSerializer.Meta.fields + [
            "owner_id",
        ]

        read_only_fields = fields


# ==========================================
# 19. ADMIN OFFER SERIALIZER
# ==========================================

class AdminShopOfferSerializer(OwnerShopOfferSerializer):

    owner_id = serializers.IntegerField(
        source="shop.business.owner_id",
        read_only=True,
    )

    class Meta(OwnerShopOfferSerializer.Meta):

        fields = OwnerShopOfferSerializer.Meta.fields + [
            "owner_id",
        ]

        read_only_fields = fields


# ==========================================
# 20. ADMIN MODERATION VALIDATION
# ==========================================

class ShoppingModerationSerializer(serializers.Serializer):

    status = serializers.ChoiceField(
        choices=ShopModerationStatus.choices,
    )

    moderation_note = serializers.CharField(
        max_length=1000,
        required=False,
        allow_blank=True,
        default="",
        trim_whitespace=True,
    )

    expected_updated_at = serializers.DateTimeField()

    def validate(self, attrs):

        if (
            attrs["status"] == ShopModerationStatus.REJECTED
            and not attrs.get("moderation_note")
        ):

            raise serializers.ValidationError({
                "moderation_note": (
                    "A rejection reason is required."
                )
            })

        return attrs
