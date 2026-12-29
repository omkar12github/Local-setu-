from rest_framework import serializers

from .models import User, Business


# ==========================================
# ADMIN USER SERIALIZER
# ==========================================

class AdminUserSerializer(serializers.ModelSerializer):

    class Meta:

        model = User

        fields = [
            "id",
            "name",
            "email",
            "phone",
            "district",
            "role",
            "business_name",
            "is_active",
            "is_verified",
            "created_at",
        ]

        read_only_fields = fields


# ==========================================
# ADMIN BUSINESS SERIALIZER
# ==========================================

class AdminBusinessSerializer(serializers.ModelSerializer):

    owner_name = serializers.CharField(
        source="owner.name",
        read_only=True
    )

    owner_email = serializers.EmailField(
        source="owner.email",
        read_only=True
    )

    class Meta:

        model = Business

        fields = [
            "id",
            "business_name",
            "owner_name",
            "owner_email",
            "category",
            "district",
            "town",
            "locality",
            "street",
            "landmark",
            "pincode",
            "phone",
            "email",
            "address",
            "description",
            "opening_time",
            "closing_time",
            "status",
            "review_note",
            "created_at",
            "updated_at",
        ]

        read_only_fields = fields


# ==========================================
# BUSINESS REVIEW SERIALIZER
# ==========================================

class BusinessReviewSerializer(serializers.Serializer):

    status = serializers.ChoiceField(
        choices=["approved", "rejected"]
    )

    review_note = serializers.CharField(
        required=False,
        allow_blank=True,
        max_length=1000
    )

    expected_updated_at = serializers.DateTimeField()

    def validate(self, attrs):

        if (
            attrs["status"] == "rejected"
            and not attrs.get("review_note", "").strip()
        ):

            raise serializers.ValidationError({
                "review_note": "Please provide a rejection reason."
            })

        return attrs
