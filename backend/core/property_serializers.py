from copy import copy

from django.core.exceptions import ValidationError as DjangoValidationError
from django.utils import timezone

from rest_framework import serializers

from .models import (
    Business,
    PropertyCategory,
    PropertyAmenity,
    PropertyListing,
    PropertyImage,
    PropertyEnquiry,
    SavedProperty,
    PropertyReport,
    PropertyModerationLog,
)

from .property_permissions import (
    owner_property_businesses,
    public_properties,
)


# ==========================================
# 1. PROPERTY CATEGORY
# ==========================================

class PropertyCategorySerializer(
    serializers.ModelSerializer
):

    class Meta:
        model = PropertyCategory

        fields = [
            "id",
            "name",
            "slug",
            "description",
            "icon",
            "display_order",
        ]

        read_only_fields = fields


# ==========================================
# 2. PROPERTY AMENITY
# ==========================================

class PropertyAmenitySerializer(
    serializers.ModelSerializer
):

    class Meta:
        model = PropertyAmenity

        fields = [
            "id",
            "name",
            "slug",
            "icon",
        ]

        read_only_fields = fields


# ==========================================
# 3. PUBLIC IMAGE METADATA
# ==========================================

class PropertyImageSerializer(
    serializers.ModelSerializer
):

    image_url = serializers.SerializerMethodField()

    class Meta:

        model = PropertyImage

        fields = [
            "id",
            "alt_text",
            "display_order",
            "is_cover",
            "image_url",
        ]

        read_only_fields = fields

    def get_image_url(self, obj):

        from django.urls import reverse

        return reverse(
            "public-property-image",
            kwargs={
                "property_id": obj.listing_id,
                "image_id": obj.id,
            },
        )


# ==========================================
# PUBLIC PROPERTY SERIALIZER
# ==========================================

class PublicPropertySerializer(
    serializers.ModelSerializer
):

    category = PropertyCategorySerializer(
        read_only=True
    )

    business_name = serializers.CharField(
        source="business.business_name",
        read_only=True,
    )

    business_id = serializers.IntegerField(
        read_only=True
    )

    purpose_label = serializers.CharField(
        source="get_purpose_display",
        read_only=True,
    )

    furnishing_label = serializers.CharField(
        source="get_furnishing_display",
        read_only=True,
    )

    area_unit_label = serializers.CharField(
        source="get_area_unit_display",
        read_only=True,
    )

    cover_image = serializers.SerializerMethodField()

    class Meta:

        model = PropertyListing

        fields = [
            "id",
            "title",
            "category",
            "business_id",
            "business_name",
            "purpose",
            "purpose_label",
            "district",
            "town",
            "locality",
            "price",
            "rent_period",
            "negotiable",
            "area",
            "area_unit",
            "area_unit_label",
            "bedrooms",
            "bathrooms",
            "balconies",
            "furnishing",
            "furnishing_label",
            "available_from",
            "is_featured",
            "cover_image",
            "published_at",
        ]

        read_only_fields = fields

    def get_cover_image(self, obj):

        images = list(obj.images.all())

        if not images:
            return None

        cover = next(
            (image for image in images if image.is_cover),
            images[0],
        )

        return PropertyImageSerializer(cover).data


# ==========================================
# 5. PUBLIC PROPERTY DETAILS
# ==========================================

class PropertyDetailSerializer(
    PublicPropertySerializer
):

    images = PropertyImageSerializer(
        many=True,
        read_only=True,
    )

    amenities = serializers.SerializerMethodField()

    address = serializers.SerializerMethodField()

    class Meta(PublicPropertySerializer.Meta):

        fields = PublicPropertySerializer.Meta.fields + [
            "description",
            "address",
            "security_deposit",
            "maintenance_charge",
            "floor_number",
            "total_floors",
            "images",
            "amenities",
        ]

        read_only_fields = fields

    def get_address(self, obj):

        if obj.show_public_address:
            return obj.address

        return None

    def get_amenities(self, obj):

        active = [
            amenity
            for amenity in obj.amenities.all()
            if amenity.is_active
        ]

        return PropertyAmenitySerializer(
            active,
            many=True,
        ).data


# ==========================================
# 6. PROPERTY OWNER DETAILS
# ==========================================

class OwnerPropertySerializer(
    serializers.ModelSerializer
):

    category = PropertyCategorySerializer(
        read_only=True
    )

    amenities = PropertyAmenitySerializer(
        many=True,
        read_only=True,
    )

    images = PropertyImageSerializer(
        many=True,
        read_only=True,
    )

    business_name = serializers.CharField(
        source="business.business_name",
        read_only=True,
    )

    status_label = serializers.CharField(
        source="get_status_display",
        read_only=True,
    )

    class Meta:

        model = PropertyListing

        fields = [
            "id",
            "business",
            "business_name",
            "category",
            "title",
            "description",
            "purpose",
            "district",
            "town",
            "locality",
            "address",
            "pincode",
            "show_public_address",
            "price",
            "rent_period",
            "security_deposit",
            "maintenance_charge",
            "negotiable",
            "area",
            "area_unit",
            "bedrooms",
            "bathrooms",
            "balconies",
            "floor_number",
            "total_floors",
            "furnishing",
            "amenities",
            "images",
            "available_from",
            "status",
            "status_label",
            "rejection_reason",
            "published_at",
            "is_featured",
            "view_count",
            "created_at",
            "updated_at",
        ]

        read_only_fields = fields


# ==========================================
# 7. CREATE AND UPDATE PROPERTY
# ==========================================

class PropertyWriteSerializer(
    serializers.ModelSerializer
):

    business = serializers.PrimaryKeyRelatedField(
        queryset=Business.objects.none()
    )

    category = serializers.PrimaryKeyRelatedField(
        queryset=PropertyCategory.objects.filter(
            is_active=True
        )
    )

    amenities = serializers.PrimaryKeyRelatedField(
        queryset=PropertyAmenity.objects.filter(
            is_active=True
        ),
        many=True,
        required=False,
    )

    class Meta:

        model = PropertyListing

        fields = [
            "business",
            "category",
            "title",
            "description",
            "purpose",
            "district",
            "town",
            "locality",
            "address",
            "pincode",
            "show_public_address",
            "price",
            "rent_period",
            "security_deposit",
            "maintenance_charge",
            "negotiable",
            "area",
            "area_unit",
            "bedrooms",
            "bathrooms",
            "balconies",
            "floor_number",
            "total_floors",
            "furnishing",
            "amenities",
            "available_from",
        ]

    def __init__(self, *args, **kwargs):

        super().__init__(*args, **kwargs)

        request = self.context.get("request")

        if request:
            self.fields["business"].queryset = (
                owner_property_businesses(request.user)
            )

    def validate_title(self, value):

        value = value.strip()

        if len(value) < 5:
            raise serializers.ValidationError(
                "Enter a meaningful property title."
            )

        return value

    def validate_description(self, value):

        value = value.strip()

        if len(value) < 20:
            raise serializers.ValidationError(
                "Provide at least 20 characters."
            )

        return value

    def validate_amenities(self, value):

        ids = [item.pk for item in value]

        if len(ids) != len(set(ids)):
            raise serializers.ValidationError(
                "Duplicate amenities are not allowed."
            )

        return value

    def validate(self, attrs):

        request = self.context.get("request")

        if not request:
            raise serializers.ValidationError(
                "Request context is required."
            )

        if self.instance:

            if not owner_property_businesses(
                request.user
            ).filter(
                pk=self.instance.business_id
            ).exists():
                raise serializers.ValidationError(
                    "You cannot edit this property."
                )

            if self.instance.status not in [
                PropertyListing.Status.DRAFT,
                PropertyListing.Status.REJECTED,
            ]:
                raise serializers.ValidationError(
                    "This property cannot currently be edited."
                )

            if (
                "business" in attrs
                and attrs["business"].pk
                != self.instance.business_id
            ):
                raise serializers.ValidationError({
                    "business": "Business ownership cannot be changed."
                })

        candidate = (
            copy(self.instance)
            if self.instance
            else PropertyListing()
        )

        for field, value in attrs.items():

            if field != "amenities":
                setattr(candidate, field, value)

        try:
            candidate.full_clean()

        except DjangoValidationError as error:
            raise serializers.ValidationError(
                error.message_dict
            )

        return attrs


# ==========================================
# 8. CUSTOMER PROPERTY ENQUIRY
# ==========================================

class PropertyEnquiryCreateSerializer(
    serializers.ModelSerializer
):

    listing = serializers.PrimaryKeyRelatedField(
        queryset=public_properties()
    )

    class Meta:

        model = PropertyEnquiry

        fields = [
            "listing",
            "message",
            "preferred_visit_date",
        ]

    def validate_message(self, value):

        value = value.strip()

        if len(value) < 5:
            raise serializers.ValidationError(
                "Enter a meaningful enquiry."
            )

        return value

    def validate_preferred_visit_date(self, value):

        if value and value < timezone.localdate():
            raise serializers.ValidationError(
                "Visit date cannot be in the past."
            )

        return value


# ==========================================
# 9. ENQUIRY DETAILS
# ==========================================

class PropertyEnquirySerializer(
    serializers.ModelSerializer
):

    property_title = serializers.CharField(
        source="listing.title",
        read_only=True,
    )

    status_label = serializers.CharField(
        source="get_status_display",
        read_only=True,
    )

    class Meta:

        model = PropertyEnquiry

        fields = [
            "id",
            "listing",
            "property_title",
            "message",
            "status",
            "status_label",
            "preferred_visit_date",
            "created_at",
            "updated_at",
        ]

        read_only_fields = fields


# ==========================================
# 10. SAVED PROPERTY
# ==========================================

class SavedPropertySerializer(
    serializers.ModelSerializer
):

    listing = PublicPropertySerializer(
        read_only=True,
    )

    class Meta:

        model = SavedProperty

        fields = [
            "id",
            "listing",
            "created_at",
        ]

        read_only_fields = fields


# ==========================================
# 11. PROPERTY REPORT
# ==========================================

class PropertyReportCreateSerializer(
    serializers.ModelSerializer
):

    listing = serializers.PrimaryKeyRelatedField(
        queryset=public_properties()
    )

    class Meta:

        model = PropertyReport

        fields = [
            "listing",
            "reason",
            "description",
        ]

    def validate(self, attrs):

        if (
            attrs.get("reason") == "other"
            and not attrs.get("description", "").strip()
        ):
            raise serializers.ValidationError({
                "description": "Please describe the problem."
            })

        return attrs


# ==========================================
# 12. ADMIN MODERATION
# ==========================================

class PropertyModerationSerializer(
    serializers.Serializer
):

    action = serializers.ChoiceField(
        choices=[
            "approve",
            "reject",
            "suspend",
            "restore",
        ]
    )

    reason = serializers.CharField(
        max_length=1000,
        required=False,
        allow_blank=True,
        default="",
    )

    expected_updated_at = serializers.DateTimeField()

    def validate(self, attrs):

        action = attrs["action"]

        if (
            action in ["reject", "suspend"]
            and not attrs["reason"].strip()
        ):
            raise serializers.ValidationError({
                "reason": "A moderation reason is required."
            })

        return attrs


# ==========================================
# 13. MODERATION HISTORY
# ==========================================

class PropertyModerationLogSerializer(
    serializers.ModelSerializer
):

    class Meta:

        model = PropertyModerationLog

        fields = [
            "id",
            "listing",
            "previous_status",
            "new_status",
            "reason",
            "created_at",
        ]

        read_only_fields = fields