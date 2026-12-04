from io import BytesIO

from django.http import FileResponse
from django.shortcuts import Http404

from pypdf import PdfReader

from rest_framework.exceptions import ValidationError

from .job_constants import (
    JOB_MAX_RESUME_SIZE,
)


JOB_MAX_RESUME_PAGES = 10

JOB_MAX_STORED_RESUMES = 10


# ==========================================
# PDF CONTENT VALIDATION
# ==========================================

def validate_resume_pdf(upload):

    if not upload.name.lower().endswith(".pdf"):

        raise ValidationError({
            "file": "Only PDF resumes are accepted."
        })

    if (
        upload.size <= 0
        or upload.size > JOB_MAX_RESUME_SIZE
    ):

        raise ValidationError({
            "file": (
                "Resume must be between 1 byte and 5 MiB."
            )
        })

    try:

        upload.seek(0)

        content = upload.read(
            JOB_MAX_RESUME_SIZE + 1
        )

        if len(content) != upload.size:

            raise ValidationError({
                "file": "Invalid file size."
            })

        if not content.startswith(b"%PDF-"):

            raise ValidationError({
                "file": "The uploaded file is not a PDF."
            })

        if not content.rstrip().endswith(b"%%EOF"):

            raise ValidationError({
                "file": "The PDF file is incomplete."
            })

        reader = PdfReader(
            BytesIO(content),
            strict=True,
        )

        if reader.is_encrypted:

            raise ValidationError({
                "file": (
                    "Password-protected PDFs are not accepted."
                )
            })

        page_count = len(reader.pages)

        if not 1 <= page_count <= JOB_MAX_RESUME_PAGES:

            raise ValidationError({
                "file": (
                    "A resume must contain between "
                    "1 and 10 pages."
                )
            })

        root = reader.trailer["/Root"]

        # Conservative restriction on interactive
        # features in resume documents.

        blocked_root_fields = {
            "/OpenAction",
            "/AA",
            "/AcroForm",
            "/Names",
            "/AF",
            "/Collection",
        }

        if any(
            field in root
            for field in blocked_root_fields
        ):

            raise ValidationError({
                "file": (
                    "Upload a plain PDF without interactive "
                    "features or embedded attachments."
                )
            })

        for page in reader.pages:

            if any(
                field in page
                for field in {
                    "/AA",
                    "/Annots",
                    "/AF",
                }
            ):

                raise ValidationError({
                    "file": (
                        "Interactive PDF pages are not accepted."
                    )
                })

    except ValidationError:

        raise

    except Exception:

        raise ValidationError({
            "file": (
                "The PDF could not be validated."
            )
        })

    finally:

        upload.seek(0)

    return upload


# ==========================================
# PRIVATE PDF DOWNLOAD RESPONSE
# ==========================================

def private_resume_response(resume):

    if not resume.file:

        raise Http404(
            "Resume file not found."
        )

    try:

        file_handle = resume.file.open("rb")

    except OSError:

        raise Http404(
            "Resume file not found."
        )

    response = FileResponse(

        file_handle,

        as_attachment=True,

        filename=f"resume-{resume.pk}.pdf",

        content_type="application/pdf",

    )

    response["Cache-Control"] = (
        "private, no-store, max-age=0"
    )

    response["X-Content-Type-Options"] = (
        "nosniff"
    )

    response["Referrer-Policy"] = (
        "no-referrer"
    )

    response["Content-Security-Policy"] = (
        "default-src 'none'; sandbox"
    )

    return response