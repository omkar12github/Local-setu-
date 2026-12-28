
import base64
from io import BytesIO

from PIL import Image, ImageOps, UnidentifiedImageError

from django.core.files.base import ContentFile
from django.db import transaction
from django.http import FileResponse, Http404
from django.shortcuts import get_object_or_404

from rest_framework import status
from rest_framework.exceptions import (
    PermissionDenied,
    ValidationError,
)
from rest_framework.parsers import MultiPartParser, FormParser
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import Business, BusinessImage
from .permissions import IsAdmin


# ==========================================
# UPLOAD CONFIGURATION
# ==========================================

MAX_UPLOAD_SIZE = 5 * 1024 * 1024

MAX_OUTPUT_SIZE = 1024 * 1024

MAX_PIXELS = 20_000_000

ALLOWED_FORMATS = {"JPEG", "PNG", "WEBP"}

VALID_SLOTS = {
    choice[0]
    for choice in BusinessImage.SLOT_CHOICES
}


# ==========================================
# VALIDATE AND OPTIMIZE IMAGE
# ==========================================

def optimize_image(upload, slot):

    if upload is None:

        raise ValidationError({
            "image": "Please select an image."
        })

    if not upload.size or upload.size > MAX_UPLOAD_SIZE:

        raise ValidationError({
            "image": "Maximum image size is 5 MB."
        })

    try:

        upload.seek(0)

        raw = upload.read(MAX_UPLOAD_SIZE + 1)
        if len(raw) != upload.size:
            raise ValidationError({"image": "Incomplete or oversized image."})

        with Image.open(BytesIO(raw), formats=("JPEG", "PNG", "WEBP")) as original:

            if original.format not in ALLOWED_FORMATS:

                raise ValidationError({
                    "image": "Only JPG, PNG and WebP are allowed."
                })

            if original.width * original.height > MAX_PIXELS:

                raise ValidationError({
                    "image": "Image resolution is too large."
                })

            if getattr(original, "is_animated", False):

                raise ValidationError({
                    "image": "Animated images are not supported."
                })

            original.verify()

        with Image.open(BytesIO(raw), formats=("JPEG", "PNG", "WEBP")) as source:
            image = ImageOps.exif_transpose(source)

            maximum_size = (
                (600, 600)
                if slot == "logo"
                else (1600, 1600)
            )

            image.thumbnail(
                maximum_size,
                Image.Resampling.LANCZOS
            )

            # Normalize all uploads to RGB JPEG.
            # Transparent areas receive a white background.

            rgba = image.convert("RGBA")

            clean_image = Image.new(
                "RGB",
                rgba.size,
                "white"
            )

            clean_image.paste(
                rgba,
                mask=rgba.getchannel("A")
            )

            for quality in [85, 75, 65, 50]:

                output = BytesIO()

                clean_image.save(
                    output,
                    format="JPEG",
                    quality=quality,
                    optimize=True
                )

                content = output.getvalue()

                if len(content) <= MAX_OUTPUT_SIZE:

                    return ContentFile(
                        content,
                        name="image.jpg"
                    )

            raise ValidationError({
                "image": "Unable to optimize this image sufficiently."
            })

    except (
        UnidentifiedImageError,
        Image.DecompressionBombError,
        Image.DecompressionBombWarning,
        OSError,
        ValueError,
        SyntaxError,
    ):

        raise ValidationError({
            "image": "The selected image is invalid or damaged."
        })


# ==========================================
# BUSINESS OWNER PERMISSION
# ==========================================

def owner_queryset(request):

    if (
        request.user.role != "business"
        or not request.user.is_active
    ):

        raise PermissionDenied(
            "A business-owner account is required."
        )

    return Business.objects.filter(
        owner=request.user,
        owner__is_active=True
    )


# ==========================================
# RESET BUSINESS APPROVAL
# ==========================================

def reset_business_approval(business):

    business.status = "pending"

    business.review_note = ""

    business.save(
        update_fields=[
            "status",
            "review_note",
            "updated_at",
        ]
    )


# ==========================================
# PRIVATE OWNER / ADMIN IMAGE LIST
# ==========================================

class BusinessImageListView(APIView):

    permission_classes = [IsAuthenticated]

    def get(self, request, pk):

        if IsAdmin().has_permission(request, self):

            queryset = Business.objects.all()

        else:

            queryset = owner_queryset(request)

        business = get_object_or_404(
            queryset,
            pk=pk
        )

        images = []

        for image in business.images.all():

            try:

                with image.file.open("rb") as uploaded:

                    content = uploaded.read(
                        MAX_OUTPUT_SIZE + 1
                    )

                if len(content) > MAX_OUTPUT_SIZE:

                    raise OSError("Image exceeds storage limit.")

                encoded = base64.b64encode(
                    content
                ).decode("ascii")

                preview = (
                    f"data:image/jpeg;base64,{encoded}"
                )

                preview_error = False

            except OSError:

                preview = None
                preview_error = True

            images.append({
                "id": image.id,
                "slot": image.slot,
                "preview": preview,
                "preview_error": preview_error,
                "updated_at": image.updated_at,
            })

        response = Response({
            "success": True,
            "business_id": business.pk,
            "business_status": business.status,
            "images": images,
        })

        response["Cache-Control"] = "private, no-store"

        return response


# ==========================================
# UPLOAD, REPLACE AND REMOVE IMAGES
# ==========================================

class BusinessImageManageView(APIView):

    permission_classes = [IsAuthenticated]

    parser_classes = [
        MultiPartParser,
        FormParser,
    ]

    def put(self, request, pk, slot):

        if slot not in VALID_SLOTS:
            raise Http404("Invalid image slot.")

        queryset = owner_queryset(request)

        # Check ownership before processing the upload.

        get_object_or_404(queryset, pk=pk)

        optimized = optimize_image(
            request.FILES.get("image"),
            slot
        )

        new_filename = None
        storage = None

        try:

            with transaction.atomic():

                business = get_object_or_404(
                    queryset.select_for_update(of=("self",)),
                    pk=pk
                )

                image = BusinessImage.objects.filter(
                    business=business,
                    slot=slot
                ).first()

                old_filename = None

                if image:

                    old_filename = image.file.name

                else:

                    image = BusinessImage(
                        business=business,
                        slot=slot
                    )

                image.file.save(
                    "image.jpg",
                    optimized,
                    save=False
                )

                new_filename = image.file.name
                storage = image.file.storage

                image.save()

                reset_business_approval(business)

                if old_filename:

                    transaction.on_commit(
                        lambda: storage.delete(old_filename),
                        robust=True
                    )

        except Exception:

            if storage and new_filename:

                storage.delete(new_filename)

            raise

        return Response({
            "success": True,
            "message": (
                "Image saved. Your business is pending review."
            ),
            "slot": slot,
            "business_status": "pending",
        }, status=status.HTTP_200_OK)


    @transaction.atomic
    def delete(self, request, pk, slot):

        if slot not in VALID_SLOTS:
            raise Http404("Invalid image slot.")

        business = get_object_or_404(
            owner_queryset(request)
            .select_for_update(of=("self",)),
            pk=pk
        )

        image = get_object_or_404(
            BusinessImage,
            business=business,
            slot=slot
        )

        image.delete()

        reset_business_approval(business)

        return Response({
            "success": True,
            "message": (
                "Image removed. Your business is pending review."
            ),
            "business_status": "pending",
        })


# ==========================================
# PUBLIC APPROVED IMAGE
# ==========================================

class PublicBusinessImageView(APIView):

    permission_classes = [AllowAny]

    authentication_classes = []

    def get(self, request, pk, slot):

        image = get_object_or_404(
            BusinessImage.objects.select_related(
                "business"
            ),
            business_id=pk,
            slot=slot,
            business__status="approved",
            business__owner__is_active=True
        )

        try:

            uploaded = image.file.open("rb")

        except OSError:

            raise Http404("Image not available.")

        response = FileResponse(
            uploaded,
            content_type="image/jpeg"
        )

        response["Cache-Control"] = "no-store"

        response["X-Content-Type-Options"] = "nosniff"

        return response
