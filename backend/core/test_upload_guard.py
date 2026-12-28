from io import BytesIO

from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import SimpleTestCase
from PIL import Image
from rest_framework.exceptions import ValidationError

from .business_images import optimize_image


class BusinessUploadGuardTests(SimpleTestCase):
    def test_inconsistent_length_rejected(self):
        stream = BytesIO()
        Image.new("RGB", (10, 10)).save(stream, format="PNG")
        upload = SimpleUploadedFile("shop.png", stream.getvalue())
        upload.size -= 1
        with self.assertRaises(ValidationError):
            optimize_image(upload, "logo")

    def test_empty_and_truncated_rejected(self):
        stream = BytesIO()
        Image.new("RGB", (10, 10)).save(stream, format="PNG")
        for payload in (b"", stream.getvalue()[:24]):
            with self.assertRaises(ValidationError):
                optimize_image(SimpleUploadedFile("shop.png", payload), "logo")

    def test_supported_formats_reencoded(self):
        for fmt in ("JPEG", "PNG", "WEBP"):
            stream = BytesIO()
            Image.new("RGB", (10, 10)).save(stream, format=fmt)
            result = optimize_image(SimpleUploadedFile("shop", stream.getvalue()), "logo")
            with Image.open(result) as image:
                self.assertEqual(image.format, "JPEG")
                image.verify()
