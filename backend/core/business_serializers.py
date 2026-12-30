from rest_framework import serializers
from .models import (
    Business,
    BusinessCategory,
    BusinessSubcategory,
)


class SelectedSubcategorySerializer(
    serializers.ModelSerializer
):

    class Meta:
        model = BusinessSubcategory
        fields = ["id", "name", "is_active"]
        read_only_fields = fields


class BusinessSerializer(serializers.ModelSerializer):

    category = serializers.CharField(
        max_length=100,
        allow_blank=False
    )

    subcategories = SelectedSubcategorySerializer(
        many=True,
        read_only=True
    )

    subcategory_ids = serializers.ListField(
        child=serializers.IntegerField(
            min_value=1,
            max_value=9223372036854775807
        ),
        required=False,
        allow_empty=False,
        write_only=True
    )


    class Meta:

        model = Business

        fields = [
            "id",
            "business_name",
            "category",
            "subcategories",
            "subcategory_ids",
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

        # BUSINESS CATEGORY VALIDATION

        current_category = getattr(
            self.instance,
            "category",
            None
        )

        category = attrs.get(
            "category",
            current_category
        )

        selected_ids = attrs.pop(
            "subcategory_ids",
            None
        )

        creating = self.instance is None

        category_changed = (
            category != current_category
        )

        if creating or category_changed or selected_ids is not None:

            category_object = (
                BusinessCategory.objects
                .filter(
                    code=category,
                    is_active=True
                )
                .first()
            )

            if category_object is None:

                raise serializers.ValidationError({
                    "category": (
                        "Please select an active business category."
                    )
                })

            if not selected_ids:

                raise serializers.ValidationError({
                    "subcategory_ids": (
                        "Select at least one subcategory."
                    )
                })

            if len(selected_ids) != len(set(selected_ids)):

                raise serializers.ValidationError({
                    "subcategory_ids": (
                        "Duplicate subcategories are not allowed."
                    )
                })

            available = list(
                BusinessSubcategory.objects.filter(
                    category=category_object,
                    is_active=True
                )
            )

            valid_items = {
                item.pk: item
                for item in available
            }

            if any(
                item_id not in valid_items
                for item_id in selected_ids
            ):

                raise serializers.ValidationError({
                    "subcategory_ids": (
                        "Selected subcategories must be active "
                        "and belong to the selected category."
                    )
                })

            attrs["subcategories"] = [
                valid_items[item_id]
                for item_id in selected_ids
            ]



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
