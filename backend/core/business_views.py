from .public_pricing import BusinessRegistrationSerializer

from rest_framework import generics

from .models import Business
from .business_serializers import BusinessSerializer
from .permissions import IsBusinessOwner


# ==========================================
# LIST AND CREATE BUSINESSES
# ==========================================

class BusinessListCreateView(
    generics.ListCreateAPIView
):

    serializer_class = BusinessSerializer

    permission_classes = [IsBusinessOwner]

    pagination_class = None

    def get_serializer_class(self):

        if self.request.method == "POST":
            return BusinessRegistrationSerializer

        return BusinessSerializer

    def get_queryset(self):

        return Business.objects.filter(
            owner=self.request.user
        ).prefetch_related("subcategories")

    def perform_create(self, serializer):

        serializer.save(
            owner=self.request.user,
            status="pending"
        )


# ==========================================
# VIEW, UPDATE AND DELETE BUSINESS
# ==========================================

class BusinessDetailView(
    generics.RetrieveUpdateDestroyAPIView
):

    serializer_class = BusinessSerializer

    permission_classes = [IsBusinessOwner]

    def get_queryset(self):

        return Business.objects.filter(
            owner=self.request.user
        ).prefetch_related("subcategories")

    def perform_update(self, serializer):

        # Modified listings require another admin review.

        serializer.save(
            status="pending",
            review_note=""
        )
