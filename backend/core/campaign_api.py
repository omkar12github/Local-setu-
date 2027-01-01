from django.db.models import Q
from django.utils import timezone

from rest_framework import serializers, viewsets
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework.exceptions import ValidationError

from .districts import JHARKHAND_DISTRICTS
from .models import FestivalCampaign
from .permissions import IsAdmin


class CampaignAdminSerializer(serializers.ModelSerializer):

    campaign_status = serializers.CharField(
        read_only=True
    )

    class Meta:
        model = FestivalCampaign

        fields = [
            "id",
            "name",
            "heading",
            "message",
            "theme",
            "district",
            "starts_at",
            "ends_at",
            "is_published",
            "show_banner",
            "show_popup",
            "show_theme",
            "show_notification",
            "show_registration_button",
            "priority",
            "campaign_status",
            "created_at",
            "updated_at",
        ]

        read_only_fields = [
            "id",
            "campaign_status",
            "created_at",
            "updated_at",
        ]

    def validate(self, attrs):

        def value(field, default=None):
            return attrs.get(
                field,
                getattr(self.instance, field, default),
            )

        start = value("starts_at")
        end = value("ends_at")

        if start and end and end <= start:
            raise serializers.ValidationError({
                "ends_at": "End time must be after start time."
            })

        if value("priority", 10) > 100:
            raise serializers.ValidationError({
                "priority": "Priority must be between 0 and 100."
            })

        if value("is_published", False):

            enabled = any([
                value("show_banner", True),
                value("show_popup", False),
                value("show_theme", False),
                value("show_notification", False),
            ])

            if not enabled:
                raise serializers.ValidationError({
                    "detail": "Enable at least one display option."
                })

        return attrs


class PublicCampaignSerializer(serializers.ModelSerializer):

    class Meta:
        model = FestivalCampaign

        fields = [
            "id",
            "heading",
            "message",
            "theme",
            "district",
            "starts_at",
            "ends_at",
            "show_banner",
            "show_popup",
            "show_theme",
            "show_notification",
            "show_registration_button",
        ]


class AdminCampaignViewSet(viewsets.ModelViewSet):

    permission_classes = [IsAdmin]

    serializer_class = CampaignAdminSerializer

    pagination_class = None

    queryset = FestivalCampaign.objects.all()

    def perform_create(self, serializer):
        serializer.save(created_by=self.request.user)


class CampaignOptionsView(APIView):

    permission_classes = [IsAdmin]

    def get(self, request):

        return Response({
            "themes": [
                {"code": code, "name": name}
                for code, name in FestivalCampaign.THEME_CHOICES
            ],
            "districts": list(JHARKHAND_DISTRICTS),
            "timezone": "Asia/Kolkata",
        })


class PublicCampaignView(APIView):

    permission_classes = [AllowAny]

    authentication_classes = []

    def get(self, request):

        district = request.query_params.get(
            "district", ""
        ).strip()

        if district and district not in JHARKHAND_DISTRICTS:
            raise ValidationError({
                "district": "Invalid district."
            })

        now = timezone.now()

        campaigns = FestivalCampaign.objects.filter(
            is_published=True,
            starts_at__lte=now,
            ends_at__gt=now,
        )

        if district:
            campaigns = campaigns.filter(
                Q(district="") | Q(district=district)
            )
        else:
            campaigns = campaigns.filter(district="")

        campaigns = campaigns.order_by(
            "-priority",
            "-starts_at",
            "-pk",
        )

        data = PublicCampaignSerializer(
            campaigns,
            many=True,
        ).data

        response = Response({
            "success": True,
            "district": district,
            "server_time": now,
            "count": len(data),
            "campaigns": data,
        })

        response["Cache-Control"] = "no-store"

        return response
