from django.db.models import Prefetch

from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import (
    BusinessCategory,
    BusinessSubcategory,
)


class PublicBusinessCategoryView(APIView):

    permission_classes = [AllowAny]

    authentication_classes = []

    def get(self, request):

        active_subcategories = (
            BusinessSubcategory.objects
            .filter(is_active=True)
            .order_by("display_order", "name")
        )

        categories = (
            BusinessCategory.objects
            .filter(is_active=True)
            .prefetch_related(
                Prefetch(
                    "subcategories",
                    queryset=active_subcategories,
                    to_attr="active_subcategories",
                )
            )
            .order_by("display_order", "display_name")
        )

        results = []

        for category in categories:

            if not category.active_subcategories:
                continue

            results.append({
                "id": category.pk,
                "code": category.code,
                "display_name": category.display_name,
                "icon": category.icon,
                "subcategories": [
                    {
                        "id": item.pk,
                        "name": item.name,
                    }
                    for item in category.active_subcategories
                ],
            })

        return Response({
            "success": True,
            "count": len(results),
            "categories": results,
        })
