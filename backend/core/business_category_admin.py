from django.db import IntegrityError, transaction
from django.db.models import Q

from rest_framework import (
    serializers,
    mixins,
    viewsets,
)

from rest_framework.routers import SimpleRouter

from .models import (
    BusinessCategory,
    BusinessSubcategory,
)

from .permissions import IsAdmin


def clean_name(value):

    value = " ".join(value.split())

    if len(value) < 2:
        raise serializers.ValidationError(
            "Enter at least two characters."
        )

    if not any(c.isalnum() for c in value):
        raise serializers.ValidationError(
            "Enter a valid name."
        )

    return value


# SUBCATEGORY SERIALIZER

class AdminSubcategorySerializer(
    serializers.ModelSerializer
):

    category = serializers.PrimaryKeyRelatedField(
        queryset=BusinessCategory.objects.all()
    )

    name = serializers.CharField(max_length=120)

    display_order = serializers.IntegerField(
        min_value=0,
        max_value=100000,
        required=False
    )

    class Meta:

        model = BusinessSubcategory

        fields = [
            "id",
            "category",
            "name",
            "description",
            "is_active",
            "display_order",
            "created_at",
            "updated_at",
        ]

        read_only_fields = [
            "id",
            "created_at",
            "updated_at",
        ]

        validators = []

    def validate_name(self, value):
        return clean_name(value)

    def validate(self, attrs):

        category = attrs.get(
            "category",
            getattr(self.instance, "category", None)
        )

        name = attrs.get(
            "name",
            getattr(self.instance, "name", "")
        )

        if self.instance and (
            category.pk != self.instance.category_id
        ):
            raise serializers.ValidationError({
                "category": "Changing parent category is not allowed."
            })

        if not self.instance and not category.is_active:
            raise serializers.ValidationError({
                "category": "Enable the parent category first."
            })

        duplicate = BusinessSubcategory.objects.filter(
            category=category,
            name__iexact=name
        )

        if self.instance:
            duplicate = duplicate.exclude(
                pk=self.instance.pk
            )

        if duplicate.exists():
            raise serializers.ValidationError({
                "name": "This subcategory already exists."
            })

        return attrs


# CATEGORY SERIALIZER

class AdminCategorySerializer(
    serializers.ModelSerializer
):

    subcategories = AdminSubcategorySerializer(
        many=True,
        read_only=True
    )

    display_name = serializers.CharField(
        max_length=100
    )

    display_order = serializers.IntegerField(
        min_value=0,
        max_value=100000,
        required=False
    )

    class Meta:

        model = BusinessCategory

        fields = [
            "id",
            "code",
            "display_name",
            "description",
            "icon",
            "is_active",
            "display_order",
            "subcategories",
            "created_at",
            "updated_at",
        ]

        read_only_fields = [
            "id",
            "code",
            "created_at",
            "updated_at",
        ]

    def validate_display_name(self, value):

        value = clean_name(value)

        duplicate = BusinessCategory.objects.filter(
            Q(display_name__iexact=value)
            | Q(code__iexact=value)
        )

        if self.instance:
            duplicate = duplicate.exclude(
                pk=self.instance.pk
            )

        if duplicate.exists():
            raise serializers.ValidationError(
                "Category already exists."
            )

        return value

    def create(self, validated_data):

        validated_data["code"] = (
            validated_data["display_name"]
        )

        return super().create(validated_data)


# ADMIN ACCESS PROTECTION

class CategoryAdminBase(
    mixins.ListModelMixin,
    mixins.RetrieveModelMixin,
    mixins.CreateModelMixin,
    mixins.UpdateModelMixin,
    viewsets.GenericViewSet
):

    permission_classes = [IsAdmin]

    pagination_class = None

    http_method_names = [
        "get",
        "post",
        "patch",
        "head",
        "options",
    ]

    def save_record(self, serializer):

        try:

            with transaction.atomic():
                serializer.save()

        except IntegrityError:

            raise serializers.ValidationError({
                "detail": "Unable to save category information."
            })

    def perform_create(self, serializer):
        self.save_record(serializer)

    def perform_update(self, serializer):
        self.save_record(serializer)


# CATEGORY MANAGEMENT

class AdminBusinessCategoryViewSet(
    CategoryAdminBase
):

    serializer_class = AdminCategorySerializer

    queryset = (
        BusinessCategory.objects
        .prefetch_related("subcategories")
        .order_by("display_order", "display_name")
    )


# SUBCATEGORY MANAGEMENT

class AdminBusinessSubcategoryViewSet(
    CategoryAdminBase
):

    serializer_class = AdminSubcategorySerializer

    queryset = (
        BusinessSubcategory.objects
        .select_related("category")
        .order_by("display_order", "name")
    )


# ADMIN ROUTES

router = SimpleRouter()

router.register(
    "business-categories",
    AdminBusinessCategoryViewSet,
    basename="admin-business-category"
)

router.register(
    "business-subcategories",
    AdminBusinessSubcategoryViewSet,
    basename="admin-business-subcategory"
)
