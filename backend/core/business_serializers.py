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
            "locality",
            "street",
            "landmark",
            "pincode",
            "phone",
            "show_public_phone",
            "whatsapp_number",
            "show_public_whatsapp",
            "show_public_address",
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

        whatsapp = attrs.get(
            "whatsapp_number",
            getattr(self.instance, "whatsapp_number", "")
        )

        visible = attrs.get(
            "show_public_whatsapp",
            getattr(self.instance, "show_public_whatsapp", False)
        )

        if visible and not whatsapp:
            raise serializers.ValidationError({
                "whatsapp_number":
                    "Enter a WhatsApp number before enabling it."
            })

        return attrs
