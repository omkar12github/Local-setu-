from django.db.models import Q
from rest_framework.views import APIView
from rest_framework.permissions import AllowAny
from rest_framework.response import Response

from .districts import JHARKHAND_DISTRICTS
from .public_business import visible_businesses


CITY_SEEDS = {
    "Palamu": ["Daltonganj", "Medininagar"],
}


def unique_locations(values):
    result = {}

    for value in values:
        value = value.strip()

        if value:
            result.setdefault(value.casefold(), value)

    return sorted(result.values(), key=str.casefold)


class BusinessLocationSuggestionsView(APIView):
    permission_classes = [AllowAny]
    authentication_classes = []

    def get(self, request):
        district = request.query_params.get("district", "").strip()
        town = request.query_params.get("town", "").strip()

        if district not in JHARKHAND_DISTRICTS:
            return Response(
                {"detail": "Select a valid district."},
                status=400,
            )

        if len(town) > 100:
            return Response(
                {"detail": "Invalid town."},
                status=400,
            )

        businesses = visible_businesses().filter(
            district=district
        )

        towns = list(
            businesses.exclude(town="")
            .order_by("town")
            .values_list("town", flat=True)
            .distinct()[:200]
        )

        towns += CITY_SEEDS.get(district, [])

        localities = []

        if town:
            town_filter = Q(town__iexact=town)

            if (
                district == "Palamu"
                and town.casefold() in ("daltonganj", "medininagar")
            ):
                town_filter = (
                    Q(town__iexact="Daltonganj")
                    | Q(town__iexact="Medininagar")
                )

            localities = list(
                businesses.filter(
                    town_filter,
                    show_public_address=True,
                )
                .exclude(locality="")
                .order_by("locality")
                .values_list("locality", flat=True)
                .distinct()[:200]
            )

        return Response({
            "district": district,
            "town": town,
            "towns": unique_locations(towns),
            "localities": unique_locations(localities),
        })
