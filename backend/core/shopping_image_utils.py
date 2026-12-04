from io import BytesIO
import warnings

from PIL import Image, ImageOps, UnidentifiedImageError

from django.core.files.base import ContentFile

from rest_framework.exceptions import ValidationError


# ==========================================
# IMAGE CONFIGURATION
# ==========================================

MAX_UPLOAD_SIZE = 5 * 1024 * 1024

MAX_OUTPUT_SIZE = 1024 * 1024

MAX_IMAGE_PIXELS = 20_000_000

MAX_IMAGE_DIMENSIONS = (1200, 1200)

ALLOWED_FORMATS = {
    "JPEG",
    "PNG",
    "WEBP",
}

ALLOWED_SLOTS = (1, 2, 3, 4, 5)


# ==========================================
# VALIDATE IMAGE SLOT
# ==========================================

def validate_product_image_slot(slot):

    if slot not in ALLOWED_SLOTS:

        raise ValidationError({
            "slot": "Image slot must be between 1 and 5."
        })

    return slot


# ==========================================
# VALIDATE AND OPTIMIZE PRODUCT IMAGE
# ==========================================

def optimize_product_image(uploaded_file):

    if not uploaded_file:

        raise ValidationError({
            "image": "Please select an image."
        })

    if uploaded_file.size > MAX_UPLOAD_SIZE:

        raise ValidationError({
            "image": "Image size cannot exceed 5 MB."
        })

    uploaded_file.seek(0)

    raw_data = uploaded_file.read(
        MAX_UPLOAD_SIZE + 1
    )

    if len(raw_data) > MAX_UPLOAD_SIZE:

        raise ValidationError({
            "image": "Image size cannot exceed 5 MB."
        })

    try:

        with warnings.catch_warnings():

            warnings.simplefilter(
                "error",
                Image.DecompressionBombWarning,
            )

            # Verify actual image content.
            with Image.open(BytesIO(raw_data)) as source:

                if source.format not in ALLOWED_FORMATS:

                    raise ValidationError({
                        "image": (
                            "Only JPEG, PNG and WEBP "
                            "images are supported."
                        )
                    })

                width, height = source.size

                if width * height > MAX_IMAGE_PIXELS:

                    raise ValidationError({
                        "image": (
                            "Image resolution cannot "
                            "exceed 20 megapixels."
                        )
                    })

                if getattr(source, "n_frames", 1) > 1:

                    raise ValidationError({
                        "image": (
                            "Animated images are not supported."
                        )
                    })

                source.verify()

            # Reopen after verification.
            with Image.open(BytesIO(raw_data)) as source:

                source.load()

                image = ImageOps.exif_transpose(
                    source
                )

                image.thumbnail(
                    MAX_IMAGE_DIMENSIONS,
                    Image.Resampling.LANCZOS,
                )

                # Replace transparency with white.
                rgba_image = image.convert("RGBA")

                background = Image.new(
                    "RGB",
                    rgba_image.size,
                    (255, 255, 255),
                )

                background.paste(
                    rgba_image,
                    mask=rgba_image.getchannel("A"),
                )

                # Encode without original metadata.
                for quality in (88, 80, 70, 60, 50, 40):

                    output = BytesIO()

                    background.save(
                        output,
                        format="JPEG",
                        quality=quality,
                        optimize=True,
                    )

                    image_data = output.getvalue()

                    if len(image_data) <= MAX_OUTPUT_SIZE:

                        return ContentFile(
                            image_data,
                            name="product.jpg",
                        )

                raise ValidationError({
                    "image": (
                        "Image could not be compressed "
                        "to the required size."
                    )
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
            "image": (
                "The uploaded file is invalid, "
                "corrupted or unsupported."
            )
        })