from .public_business import PublicBusinessSerializer
from rest_framework import serializers
from django.urls import reverse

from .models import Business, SavedBusiness


# ==========================================
# SAVED BUSINESS DETAILS SERIALIZER
# ==========================================

class SavedBusinessDetailsSerializer(
    serializers.ModelSerializer
):

    images = serializers.SerializerMethodField()

    class Meta:

        model = Business

        fields = [
            "id",
            "business_name",
            "category",
            "district",
            "town",
            "description",
            "opening_time",
            "closing_time",
            "images",
        ]

        read_only_fields = fields


    # ======================================
    # BUSINESS PHOTOGRAPHS
    # ======================================

    def get_images(self, business):

        return {
            image.slot: reverse(
                "public-business-image",
                kwargs={
                    "pk": business.pk,
                    "slot": image.slot
                }
            )
            for image in business.images.all()
        }


# ==========================================
# SAVED BUSINESS SERIALIZER
# ==========================================

class SavedBusinessSerializer(
    serializers.ModelSerializer
):

    business = PublicBusinessSerializer(
        read_only=True
    )

    business_id = serializers.IntegerField(
        read_only=True
    )

    class Meta:

        model = SavedBusiness

        fields = [
            "id",
            "business_id",
            "business",
            "created_at",
        ]

        read_only_fields = fields


# ==========================================
# SAVE BUSINESS REQUEST SERIALIZER
# ==========================================

class SaveBusinessSerializer(
    serializers.Serializer
):

    business_id = serializers.IntegerField(
        min_value=1,
        required=True
    )


    # ======================================
    # VALIDATE BUSINESS AVAILABILITY
    # ======================================

    def validate_business_id(self, value):

        business_exists = Business.objects.filter(
            pk=value,
            status="approved",
            owner__is_active=True
        ).exists()

        if not business_exists:

            raise serializers.ValidationError(
                "This business is not available."
            )

        return value
