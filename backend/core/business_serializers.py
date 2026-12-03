
from rest_framework import serializers
from .models import Business


class BusinessSerializer(serializers.ModelSerializer):

    class Meta:

        model = Business

        fields = [
            "id",
            "business_name",
            "category",
            "district",
            "town",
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

        read_only_fields = [
            "id",
            "status",
            "review_note",
            "created_at",
            "updated_at",
        ]

    def validate(self, attrs):

        opening = attrs.get(
            "opening_time",
            getattr(self.instance, "opening_time", None)
        )

        closing = attrs.get(
            "closing_time",
            getattr(self.instance, "closing_time", None)
        )

        if bool(opening is not None) != bool(closing is not None):
            raise serializers.ValidationError({
                "opening_time": (
                    "Provide both opening and closing times, "
                    "or leave both empty."
                )
            })

        return attrs
