from rest_framework import serializers

from .models import User, AccountAuditLog


class ManagedAccountSerializer(serializers.ModelSerializer):

    class Meta:
        model = User

        fields = [
            "id",
            "name",
            "email",
            "district",
            "role",
            "business_name",
            "is_active",
            "is_verified",
            "created_at",
            "updated_at",
        ]

        read_only_fields = fields


class AccountActionSerializer(serializers.Serializer):

    action = serializers.ChoiceField(
        choices=[
            "suspend",
            "reactivate",
            "verify",
            "unverify",
        ]
    )

    reason = serializers.CharField(
        min_length=5,
        max_length=500,
        allow_blank=False,
        trim_whitespace=True
    )

    expected_updated_at = serializers.DateTimeField()


class AccountAuditSerializer(serializers.ModelSerializer):

    actor_name = serializers.CharField(
        source="actor.name",
        read_only=True,
        default=None
    )

    target_name = serializers.CharField(
        source="target.name",
        read_only=True,
        default=None
    )

    class Meta:
        model = AccountAuditLog

        fields = [
            "id",
            "actor_name",
            "target_name",
            "action",
            "reason",
            "previous_state",
            "new_state",
            "created_at",
        ]

        read_only_fields = fields