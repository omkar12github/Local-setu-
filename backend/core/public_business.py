
from django.urls import reverse

from rest_framework import serializers, generics
from rest_framework.permissions import AllowAny
from rest_framework.response import Response

from .models import Business


# ==========================================
# PUBLIC BUSINESS SERIALIZER
# ==========================================

class PublicBusinessSerializer(serializers.ModelSerializer):

    images = serializers.SerializerMethodField()

    class Meta:

        model = Business

        fields = [
            "id",
            "business_name",
            "category",
            "district",
            "town",
            "description",
            "opening_time",
            "closing_time",
            "images",
        ]

        read_only_fields = fields

    def get_images(self, business):

        return {
            image.slot: reverse(
                "public-business-image",
                kwargs={
                    "pk": business.pk,
                    "slot": image.slot,
                }
            )
            for image in business.images.all()
        }


# ==========================================
# APPROVED PUBLIC BUSINESSES
# ==========================================

def public_businesses():

    return Business.objects.filter(
        status="approved",
        owner__is_active=True
    ).prefetch_related("images")


# ==========================================
# PUBLIC BUSINESS LIST
# ==========================================

class PublicBusinessListView(generics.ListAPIView):

    serializer_class = PublicBusinessSerializer

    permission_classes = [AllowAny]

    authentication_classes = []

    pagination_class = None

    def get_queryset(self):

        queryset = public_businesses()

        district = self.request.query_params.get(
            "district"
        )

        category = self.request.query_params.get(
            "category"
        )

        if district:

            queryset = queryset.filter(
                district=district
            )

        if category:

            queryset = queryset.filter(
                category=category
            )

        return queryset.order_by("-created_at", "-id")


# ==========================================
# INDIVIDUAL BUSINESS DETAILS
# ==========================================

class PublicBusinessDetailView(
    generics.RetrieveAPIView
):

    serializer_class = PublicBusinessSerializer

    permission_classes = [AllowAny]

    authentication_classes = []

    def get_queryset(self):

        return public_businesses()

    def retrieve(self, request, *args, **kwargs):

        business = self.get_object()

        related_businesses = (
            public_businesses()
            .filter(
                district=business.district,
                category=business.category
            )
            .exclude(pk=business.pk)
            .order_by("-created_at", "-id")[:4]
        )

        return Response({
            "success": True,

            "business": self.get_serializer(
                business
            ).data,

            "related": self.get_serializer(
                related_businesses,
                many=True
            ).data,
        })
