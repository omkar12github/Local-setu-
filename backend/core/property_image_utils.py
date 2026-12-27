import logging
import uuid

from pathlib import Path

from django.conf import settings
from django.core.files.storage import FileSystemStorage
from django.http import FileResponse, Http404

from .shopping_image_utils import optimize_product_image


logger = logging.getLogger(__name__)


# ==========================================
# IMAGE CONFIGURATION
# ==========================================

MAX_PROPERTY_IMAGES = 10


PROPERTY_IMAGE_ROOT = Path(
    getattr(
        settings,
        "PRIVATE_PROPERTY_IMAGE_ROOT",
        Path.home() / "LocalSetuPrivate" / "property_images",
    )
)


property_image_storage = FileSystemStorage(
    location=str(PROPERTY_IMAGE_ROOT),
    file_permissions_mode=0o600,
    directory_permissions_mode=0o700,
)


# ==========================================
# IMAGE OPTIMIZATION
# ==========================================

def optimize_property_image(upload):

    return optimize_product_image(upload)


# ==========================================
# GENERATE UNIQUE STORAGE KEY
# ==========================================

def generate_property_image_key(property_id):

    filename = f"{uuid.uuid4().hex}.jpg"

    return f"properties/{property_id}/{filename}"


# ==========================================
# STORE OPTIMIZED IMAGE
# ==========================================

def store_property_image(property_id, image):

    key = generate_property_image_key(property_id)

    return property_image_storage.save(
        key,
        image,
    )


# ==========================================
# DELETE IMAGE FROM STORAGE
# ==========================================

def cleanup_property_image(storage_key):

    if not storage_key:
        return

    try:
        property_image_storage.delete(storage_key)

    except OSError:

        logger.exception(
            "Unable to delete property image."
        )


# ==========================================
# SERVE PRIVATE IMAGE
# ==========================================

def serve_property_image(image):

    try:

        file_handle = property_image_storage.open(
            image.storage_key,
            "rb",
        )

    except (FileNotFoundError, OSError):

        raise Http404("Property image unavailable.")

    response = FileResponse(
        file_handle,
        content_type="image/jpeg",
        as_attachment=False,
        filename="property.jpg",
    )

    response["X-Content-Type-Options"] = "nosniff"

    response["Cache-Control"] = "private, no-store"

    response["Cross-Origin-Resource-Policy"] = "same-site"

    return response