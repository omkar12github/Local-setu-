
from django.contrib import admin
from django.contrib.auth.admin import UserAdmin
from django.contrib.auth.forms import UserCreationForm, UserChangeForm

from .models import User


class CustomUserCreationForm(UserCreationForm):

    class Meta:
        model = User
        fields = ("email", "name")


class CustomUserChangeForm(UserChangeForm):

    class Meta:
        model = User
        fields = "__all__"


@admin.register(User)
class CustomUserAdmin(UserAdmin):

    add_form = CustomUserCreationForm
    form = CustomUserChangeForm
    model = User

    list_display = (
        "id",
        "name",
        "email",
        "phone",
        "district",
        "role",
        "is_verified",
        "is_active",
    )

    list_filter = (
        "role",
        "district",
        "is_verified",
        "is_active",
        "is_staff",
    )

    search_fields = (
        "name",
        "email",
        "phone",
        "business_name",
    )

    ordering = ("-created_at",)

    readonly_fields = (
        "created_at",
        "updated_at",
        "last_login",
        "date_joined",
    )

    fieldsets = (
        (
            "Account Information",
            {
                "fields": (
                    "email",
                    "password",
                )
            },
        ),
        (
            "Personal Information",
            {
                "fields": (
                    "name",
                    "phone",
                    "district",
                    "role",
                    "business_name",
                )
            },
        ),
        (
            "Account Status",
            {
                "fields": (
                    "is_verified",
                    "is_active",
                    "is_staff",
                    "is_superuser",
                    "groups",
                    "user_permissions",
                )
            },
        ),
        (
            "Important Dates",
            {
                "fields": (
                    "last_login",
                    "date_joined",
                    "created_at",
                    "updated_at",
                )
            },
        ),
    )

    add_fieldsets = (
        (
            "Create User",
            {
                "classes": ("wide",),
                "fields": (
                    "email",
                    "name",
                    "password1",
                    "password2",
                ),
            },
        ),
    )

from .models import Business


# ==========================================
# BUSINESS ADMIN
# ==========================================

@admin.register(Business)
class BusinessAdmin(admin.ModelAdmin):

    list_display = (
        "id",
        "business_name",
        "owner",
        "category",
        "district",
        "status",
        "created_at",
    )

    list_filter = (
        "status",
        "district",
        "category",
    )

    search_fields = (
        "business_name",
        "owner__email",
        "phone",
        "town",
    )

    readonly_fields = (
        "created_at",
        "updated_at",
    )

    ordering = ("-created_at",)

    list_per_page = 25

    actions = [
        "approve_businesses",
        "reject_businesses",
    ]

    @admin.action(description="Approve selected businesses")
    def approve_businesses(self, request, queryset):

        from django.utils import timezone

        count = queryset.update(
            status="approved",
            review_note="",
            updated_at=timezone.now()
        )

        self.message_user(
            request,
            f"{count} business listing(s) approved."
        )

    @admin.action(description="Reject selected businesses")
    def reject_businesses(self, request, queryset):

        from django.utils import timezone

        count = queryset.update(
            status="rejected",
            review_note="Please review and update your business details.",
            updated_at=timezone.now()
        )

        self.message_user(
            request,
            f"{count} business listing(s) rejected."
        )
