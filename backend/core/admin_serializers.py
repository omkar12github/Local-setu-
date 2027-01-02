from rest_framework import serializers

from .models import User, Business, BusinessPlanInterest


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

    registration_pricing = serializers.SerializerMethodField()

    def get_registration_pricing(self, business):

        field = BusinessPlanInterest._meta.get_field(
            "business"
        )

        row = getattr(
            business,
            field.remote_field.get_accessor_name(),
            None
        )

        if row is None:
            return None

        saved = row.offer_snapshot

        offer = None

        if isinstance(saved, dict) and saved:

            offer = {
                key: saved.get(key)
                for key in (
                    "festival",
                    "headline",
                    "percentage",
                    "final_price",
                    "savings",
                )
            }

        return {
            "plan_name": row.plan_name,
            "original_price": str(row.registration_price),
            "selected_at": row.selected_at.isoformat(),
            "offer": offer,
        }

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
            "registration_pricing",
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
