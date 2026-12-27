from django.db import transaction
from django.http import HttpResponse, Http404
from django.utils.text import slugify

from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import AllowAny
from rest_framework.parsers import (
    MultiPartParser,
    FormParser,
    JSONParser,
)
from rest_framework.exceptions import ValidationError

from .models import DistrictProfile
from .districts import JHARKHAND_DISTRICTS
from .permissions import IsAdmin
from .business_images import optimize_image


DISTRICT_MAP = {
    slugify(name): name
    for name in JHARKHAND_DISTRICTS
}


def get_district_name(slug):

    name = DISTRICT_MAP.get(slug)

    if not name:
        raise Http404("District not found.")

    return name


def profile_data(name, profile=None):

    slug = slugify(name)

    has_image = bool(
        profile and profile.image_data
    )

    version = (
        profile.image_version
        if profile else 0
    )

    return {
        "district": name,
        "slug": slug,
        "description": (
            profile.description
            if profile else ""
        ),
        "image_alt": (
            profile.image_alt
            if profile else ""
        ),
        "has_image": has_image,
        "image_version": version,
        "image_url": (
            f"/api/districts/{slug}/image/?v={version}"
            if has_image else None
        ),
        "updated_at": (
            profile.updated_at
            if profile else None
        ),
    }


class PublicDistrictListView(APIView):

    permission_classes = [AllowAny]
    authentication_classes = []

    def get(self, request):

        from django.db.models import BooleanField, Case, When, Value

        profiles = DistrictProfile.objects.defer(
            "image_data"
        ).annotate(
            has_photo=Case(
                When(
                    image_data__isnull=False,
                    then=Value(True)
                ),
                default=Value(False),
                output_field=BooleanField()
            )
        )

        records = {
            item.district: item
            for item in profiles
        }

        results = []

        for name in JHARKHAND_DISTRICTS:

            profile = records.get(name)
            slug = slugify(name)

            has_image = bool(
                profile and profile.has_photo
            )

            version = (
                profile.image_version
                if profile else 0
            )

            results.append({
                "district": name,
                "slug": slug,
                "description": (
                    profile.description
                    if profile else ""
                ),
                "image_alt": (
                    profile.image_alt
                    if profile else ""
                ),
                "has_image": has_image,
                "image_version": version,
                "image_url": (
                    f"/api/districts/{slug}/image/?v={version}"
                    if has_image else None
                ),
                "updated_at": (
                    profile.updated_at
                    if profile else None
                ),
            })

        return Response({
            "count": len(results),
            "results": results
        })


class PublicDistrictDetailView(APIView):

    permission_classes = [AllowAny]
    authentication_classes = []

    def get(self, request, slug):

        name = get_district_name(slug)

        profile = DistrictProfile.objects.filter(
            district=name
        ).first()

        return Response(
            profile_data(name, profile)
        )


class PublicDistrictImageView(APIView):

    permission_classes = [AllowAny]
    authentication_classes = []

    def get(self, request, slug):

        name = get_district_name(slug)

        profile = DistrictProfile.objects.filter(
            district=name
        ).only("image_data").first()

        if not profile or not profile.image_data:
            raise Http404("District image not found.")

        response = HttpResponse(
            bytes(profile.image_data),
            content_type="image/jpeg"
        )

        response["Cache-Control"] = (
            "public, max-age=300"
        )

        response["X-Content-Type-Options"] = "nosniff"

        return response


class AdminDistrictManageView(APIView):

    permission_classes = [IsAdmin]

    parser_classes = [
        MultiPartParser,
        FormParser,
        JSONParser
    ]

    def get(self, request, slug):

        name = get_district_name(slug)

        profile = DistrictProfile.objects.filter(
            district=name
        ).first()

        return Response(
            profile_data(name, profile)
        )

    def patch(self, request, slug):

        name = get_district_name(slug)

        upload = request.FILES.get("image")

        description = request.data.get("description")

        image_alt = request.data.get("image_alt")

        if (
            upload is None
            and description is None
            and image_alt is None
        ):
            raise ValidationError({
                "detail": "No changes supplied."
            })

        if description is not None:

            if not isinstance(description, str):
                raise ValidationError({
                    "description": "Invalid description."
                })

            description = description.strip()

            if len(description) > 1500:
                raise ValidationError({
                    "description": "Maximum 1500 characters."
                })

        if image_alt is not None:

            if not isinstance(image_alt, str):
                raise ValidationError({
                    "image_alt": "Invalid image description."
                })

            image_alt = image_alt.strip()

            if len(image_alt) > 200:
                raise ValidationError({
                    "image_alt": "Maximum 200 characters."
                })

        optimized = None

        if upload is not None:

            optimized = optimize_image(
                upload,
                "cover"
            )

        with transaction.atomic():

            profile, _ = (
                DistrictProfile.objects
                .select_for_update()
                .get_or_create(district=name)
            )

            if description is not None:
                profile.description = description

            if image_alt is not None:
                profile.image_alt = image_alt

            if optimized is not None:

                profile.image_data = optimized.read()

                profile.image_version += 1

            profile.updated_by = request.user

            profile.save()

        return Response({
            "message": "District updated successfully.",
            "district": profile_data(name, profile)
        })

    def delete(self, request, slug):

        name = get_district_name(slug)

        with transaction.atomic():

            profile = (
                DistrictProfile.objects
                .select_for_update()
                .filter(district=name)
                .first()
            )

            if profile and profile.image_data:

                profile.image_data = None
                profile.image_alt = ""
                profile.image_version += 1

                profile.updated_by = request.user
                profile.save()

        return Response({
            "message": "District photograph removed.",
            "district": profile_data(name, profile)
        })