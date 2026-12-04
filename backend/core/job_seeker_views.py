import logging

from django.conf import settings
from django.contrib.auth import get_user_model
from django.db import transaction
from django.shortcuts import get_object_or_404

from rest_framework import status

from rest_framework.exceptions import (
    PermissionDenied,
)

from rest_framework.parsers import (
    JSONParser,
    MultiPartParser,
    FormParser,
)

from rest_framework.response import Response
from rest_framework.throttling import UserRateThrottle

from .job_models import (
    JobSeekerProfile,
    JobSeekerResume,
)

from .job_permissions import (
    IsJobSeeker,
    IsResumeOwner,
    IsVerifiedJobSeeker,
    is_job_seeker,
    has_verified_job_eligibility,
    seeker_profiles,
    seeker_resumes,
)

from .job_serializers import (
    JobSeekerProfileSerializer,
    JobSeekerProfileWriteSerializer,
    JobSeekerResumeSerializer,
    JobResumeUploadSerializer,
    ExpectedUpdatedAtSerializer,
)

from .job_views import JobBaseView

from .job_employer_views import JobConflict

from .job_resume_utils import (
    validate_resume_pdf,
    private_resume_response,
    JOB_MAX_STORED_RESUMES,
)


User = get_user_model()

logger = logging.getLogger(__name__)


# ==========================================
# JOB SEEKER BASE VIEW
# ==========================================

class JobSeekerBaseView(JobBaseView):

    permission_classes = [
        IsJobSeeker,
    ]


# ==========================================
# LOCK ACTIVE CUSTOMER ACCOUNT
# ==========================================

def lock_job_seeker_account(user):

    account = get_object_or_404(

        User.objects.select_for_update(),

        pk=user.pk,

    )

    if not is_job_seeker(account):

        raise PermissionDenied(
            "An active individual account is required."
        )

    return account


# ==========================================
# LOCK CUSTOMER CAREER PROFILE
# ==========================================

def lock_job_seeker_profile(user):

    account = lock_job_seeker_account(
        user,
    )

    profile = get_object_or_404(

        JobSeekerProfile.objects.select_for_update(),

        user_id=account.pk,

    )

    profile.user = account

    return profile


# ==========================================
# 1. CUSTOMER CAREER PROFILE
# ==========================================

class JobSeekerProfileView(
    JobSeekerBaseView
):

    parser_classes = [
        JSONParser,
    ]

    # --------------------------------------
    # VIEW CAREER PROFILE
    # --------------------------------------

    def get(self, request):

        profile = seeker_profiles(
            request.user,
        ).first()

        return Response({

            "success": True,

            "has_profile": profile is not None,

            "profile": (

                JobSeekerProfileSerializer(
                    profile,
                ).data

                if profile

                else None

            ),

        })


    # --------------------------------------
    # CREATE CAREER PROFILE
    # --------------------------------------

    @transaction.atomic
    def post(self, request):

        account = lock_job_seeker_account(
            request.user,
        )

        existing = JobSeekerProfile.objects.filter(
            user=account,
        ).first()

        if existing:

            return Response(

                {
                    "success": False,

                    "message": (
                        "A career profile already exists."
                    ),
                },

                status=status.HTTP_409_CONFLICT,

            )

        serializer = JobSeekerProfileWriteSerializer(
            data=request.data,
        )

        serializer.is_valid(
            raise_exception=True,
        )

        profile = serializer.save(
            user=account,
        )

        return Response(

            {
                "success": True,

                "message": (
                    "Career profile created successfully."
                ),

                "profile": JobSeekerProfileSerializer(
                    profile,
                ).data,
            },

            status=status.HTTP_201_CREATED,

        )


    # --------------------------------------
    # UPDATE CAREER PROFILE
    # --------------------------------------

    @transaction.atomic
    def patch(self, request):

        profile = lock_job_seeker_profile(
            request.user,
        )

        version = ExpectedUpdatedAtSerializer(
            data=request.data,
        )

        version.is_valid(
            raise_exception=True,
        )

        if (

            version.validated_data[
                "expected_updated_at"
            ]

            != profile.updated_at

        ):

            raise JobConflict()

        serializer = JobSeekerProfileWriteSerializer(

            profile,

            data=request.data,

            partial=True,

        )

        serializer.is_valid(
            raise_exception=True,
        )

        changes = {

            field: value

            for field, value

            in serializer.validated_data.items()

            if getattr(profile, field) != value

        }

        if not changes:

            return Response({

                "success": True,

                "changed": False,

                "message": (
                    "No profile changes detected."
                ),

                "profile": JobSeekerProfileSerializer(
                    profile,
                ).data,

            })

        for field, value in changes.items():

            setattr(
                profile,
                field,
                value,
            )

        profile.save(

            update_fields=[
                *changes.keys(),
                "updated_at",
            ],

        )

        return Response({

            "success": True,

            "changed": True,

            "message": (
                "Career profile updated successfully."
            ),

            "profile": JobSeekerProfileSerializer(
                profile,
            ).data,

        })

    # ==========================================
# RESUME UPLOAD THROTTLE
# ==========================================

class JobResumeUploadThrottle(
    UserRateThrottle
):

    scope = "job_resume_upload"

    rate = "10/hour"


# ==========================================
# 2. CUSTOMER RESUMES
# ==========================================

class JobSeekerResumesView(
    JobSeekerBaseView
):

    parser_classes = [

        MultiPartParser,

        FormParser,

    ]

    def get_permissions(self):

        if self.request.method == "POST":

            return [
                IsVerifiedJobSeeker(),
            ]

        return super().get_permissions()


    def get_throttles(self):

        throttles = super().get_throttles()

        if self.request.method == "POST":

            throttles.append(
                JobResumeUploadThrottle()
            )

        return throttles


    # --------------------------------------
    # LIST PRIVATE RESUMES
    # --------------------------------------

    def get(self, request):

        resumes = seeker_resumes(
            request.user,
        ).order_by(
            "-created_at",
            "-id",
        )

        data = JobSeekerResumeSerializer(

            resumes,

            many=True,

        ).data

        return Response({

            "success": True,

            "count": len(data),

            "resumes": data,

        })


    # --------------------------------------
    # UPLOAD PRIVATE RESUME
    # --------------------------------------

    def post(self, request):

        # Disabled until a trusted eligibility
        # workflow and secure file processing
        # infrastructure are available.

        if not getattr(
            settings,
            "JOB_RESUME_UPLOADS_ENABLED",
            False,
        ):

            return Response(

                {
                    "success": False,

                    "message": (
                        "Resume uploads are currently unavailable."
                    ),
                },

                status=(
                    status.HTTP_503_SERVICE_UNAVAILABLE
                ),

            )

        serializer = JobResumeUploadSerializer(
            data=request.data,
        )

        serializer.is_valid(
            raise_exception=True,
        )

        upload = validate_resume_pdf(
            serializer.validated_data["file"],
        )

        storage = None

        stored_name = None

        try:

            with transaction.atomic():

                profile = lock_job_seeker_profile(
                    request.user,
                )

                # Recheck eligibility after acquiring
                # the database locks.

                if not has_verified_job_eligibility(
                    profile.user,
                ):

                    raise PermissionDenied(
                        "Verified employment eligibility "
                        "is required."
                    )

                existing = (
                    JobSeekerResume.objects.filter(
                        seeker=profile,
                    )
                )

                if (
                    existing.count()
                    >= JOB_MAX_STORED_RESUMES
                ):

                    raise JobConflict(
                        "The maximum number of stored "
                        "resumes has been reached."
                    )

                # Keep previous documents unchanged.
                # A new upload becomes the current resume.

                for previous in existing.filter(
                    is_current=True,
                ):

                    previous.is_current = False

                    previous.save(
                        update_fields=[
                            "is_current",
                            "updated_at",
                        ],
                    )

                resume = JobSeekerResume(

                    seeker=profile,

                    original_filename="resume.pdf",

                    file_size=upload.size,

                    is_current=True,

                )

                resume.file.save(

                    "resume.pdf",

                    upload,

                    save=False,

                )

                storage = resume.file.storage

                stored_name = resume.file.name

                resume.save(
                    force_insert=True,
                )

                result = JobSeekerResumeSerializer(
                    resume,
                ).data

        except Exception:

            # Remove a newly written file if its
            # database transaction failed.

            if storage and stored_name:

                try:

                    storage.delete(
                        stored_name,
                    )

                except Exception:

                    logger.exception(
                        "Failed to clean up private resume."
                    )

            raise

        return Response(

            {
                "success": True,

                "message": (
                    "Resume uploaded successfully."
                ),

                "resume": result,
            },

            status=status.HTTP_201_CREATED,

        )

    # ==========================================
# 3. CUSTOMER RESUME DETAILS
# ==========================================

class JobSeekerResumeDetailView(
    JobSeekerBaseView
):

    permission_classes = [
        IsResumeOwner,
    ]

    # --------------------------------------
    # RESUME METADATA
    # --------------------------------------

    def get(self, request, resume_id):

        resume = get_object_or_404(

            seeker_resumes(
                request.user,
            ),

            pk=resume_id,

        )

        self.check_object_permissions(
            request,
            resume,
        )

        return Response({

            "success": True,

            "resume": JobSeekerResumeSerializer(
                resume,
            ).data,

        })


    # --------------------------------------
    # DELETE PRIVATE RESUME
    # --------------------------------------

    @transaction.atomic
    def delete(self, request, resume_id):

        profile = lock_job_seeker_profile(
            request.user,
        )

        resume = get_object_or_404(

            JobSeekerResume.objects.select_for_update(),

            seeker_id=profile.pk,

            pk=resume_id,

        )

        self.check_object_permissions(
            request,
            resume,
        )

        resume.delete()

        return Response({

            "success": True,

            "message": (
                "Resume deleted successfully."
            ),

        })


# ==========================================
# 4. CUSTOMER RESUME DOWNLOAD
# ==========================================

class JobSeekerResumeDownloadView(
    JobSeekerBaseView
):

    permission_classes = [
        IsResumeOwner,
    ]

    def get(self, request, resume_id):

        resume = get_object_or_404(

            seeker_resumes(
                request.user,
            ),

            pk=resume_id,

        )

        self.check_object_permissions(
            request,
            resume,
        )

        return private_resume_response(
            resume,
        )