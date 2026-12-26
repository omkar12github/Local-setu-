from .districts import JHARKHAND_DISTRICTS

from django.contrib.auth import get_user_model
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError
from django.db import IntegrityError, transaction

from rest_framework import serializers
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer


User = get_user_model()


# ==========================================
# USER PROFILE SERIALIZER
# ==========================================

class UserSerializer(serializers.ModelSerializer):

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
            "is_verified",
            "created_at",
        ]

        read_only_fields = fields


# ==========================================
# REGISTRATION SERIALIZER
# ==========================================

class RegisterSerializer(serializers.ModelSerializer):

    email = serializers.EmailField(
        max_length=254
    )

    password = serializers.CharField(
        write_only=True,
        min_length=8,
        max_length=128,
        trim_whitespace=False
    )

    confirmPassword = serializers.CharField(
        write_only=True,
        max_length=128,
        trim_whitespace=False
    )

    role = serializers.ChoiceField(
        choices=["user", "business"],
        default="user"
    )

    phone = serializers.RegexField(
        regex=r"^[6-9][0-9]{9}$"
    )

    district = serializers.ChoiceField(
        choices=list(JHARKHAND_DISTRICTS)
    )

    businessName = serializers.CharField(
        source="business_name",
        required=False,
        allow_blank=True,
        max_length=200,
        write_only=True
    )

    class Meta:

        model = User

        fields = [
            "name",
            "email",
            "phone",
            "district",
            "role",
            "businessName",
            "password",
            "confirmPassword",
        ]

    def validate_email(self, value):

        email = value.strip().lower()

        if User.objects.filter(
            email__iexact=email
        ).exists():

            raise serializers.ValidationError(
                "Email already registered."
            )

        return email

    def validate(self, attrs):

        if attrs["password"] != attrs["confirmPassword"]:

            raise serializers.ValidationError({
                "confirmPassword": "Passwords do not match."
            })

        if attrs["role"] == "business":

            if not attrs.get("business_name", "").strip():

                raise serializers.ValidationError({
                    "businessName": "Business name is required."
                })

        else:

            attrs["business_name"] = ""

        candidate = User(
            email=attrs["email"],
            name=attrs["name"],
            phone=attrs["phone"]
        )

        try:

            validate_password(
                attrs["password"],
                user=candidate
            )

        except ValidationError as error:

            raise serializers.ValidationError({
                "password": error.messages
            })

        return attrs

    def create(self, validated_data):

        validated_data.pop("confirmPassword")

        password = validated_data.pop("password")

        try:

            with transaction.atomic():

                return User.objects.create_user(
                    password=password,
                    **validated_data
                )

        except IntegrityError:

            raise serializers.ValidationError({
                "email": "Unable to create account. Email may already exist."
            })


# ==========================================
# LOGIN SERIALIZER
# ==========================================

class LoginSerializer(TokenObtainPairSerializer):

    def validate(self, attrs):

        attrs = attrs.copy()

        attrs["email"] = attrs["email"].strip().lower()

        data = super().validate(attrs)

        data["success"] = True

        data["message"] = "Login successful"

        data["user"] = UserSerializer(
            self.user
        ).data

        return data
# ==========================================
# UPDATE USER PROFILE SERIALIZER
# ==========================================

class ProfileUpdateSerializer(serializers.ModelSerializer):

    name = serializers.CharField(
        max_length=150,
        allow_blank=False
    )

    phone = serializers.RegexField(
        regex=r"^[6-9][0-9]{9}$"
    )

    district = serializers.ChoiceField(
        choices=list(JHARKHAND_DISTRICTS)
    )

    class Meta:
        model = User

        fields = [
            "name",
            "phone",
            "district",
        ]