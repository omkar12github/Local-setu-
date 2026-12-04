from django.db.models import Count, Q

from .models import ReviewReport

from .review_permissions import (
    CanReportReview,
    IsReviewReportAuthor,
)

from .review_serializers import (
    ReviewReportCreateSerializer,
    MyReviewReportSerializer,
)
from rest_framework import serializers

from .review_permissions import (
    IsReviewBusinessOwner,
    IsBusinessReviewOwner,
)

from .review_serializers import (
    ReviewReplyWriteSerializer,
    OwnerReviewReplySerializer,
    OwnerBusinessReviewSerializer,
)
from django.db import transaction
from django.shortcuts import get_object_or_404
from django.utils import timezone
from django.utils.cache import patch_cache_control

from rest_framework import status
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import AllowAny
from rest_framework.pagination import PageNumberPagination

from .models import (
    Business,
    BusinessReview,
    ReviewReply,
)

from .review_permissions import (
    IsReviewUser,
    IsReviewAuthor,
)

from .review_serializers import (
    ReviewCreateSerializer,
    ReviewUpdateSerializer,
    PublicBusinessReviewSerializer,
    MyReviewSerializer,
    build_rating_summary,
    get_public_review_queryset,
)


# ==========================================
# BASE REVIEW API VIEW
# ==========================================

class ReviewBaseView(APIView):

    def finalize_response(
        self,
        request,
        response,
        *args,
        **kwargs
    ):

        response = super().finalize_response(
            request,
            response,
            *args,
            **kwargs
        )

        patch_cache_control(
            response,
            private=True,
            no_store=True,
        )

        return response


# ==========================================
# REVIEW PAGINATION
# ==========================================

class ReviewPagination(PageNumberPagination):

    page_size = 10

    page_size_query_param = "page_size"

    max_page_size = 50


# ==========================================
# PUBLIC BUSINESS VALIDATION
# ==========================================

def get_available_business(business_id):

    return get_object_or_404(

        Business.objects.select_related(
            "owner"
        ).filter(
            status="approved",
            owner__is_active=True,
        ),

        pk=business_id,
    )


# ==========================================
# INDIVIDUAL USER REVIEW QUERYSET
# ==========================================

def get_my_review_queryset(user):

    return (

        BusinessReview.objects.filter(
            user=user
        )

        .select_related(
            "business",
            "business__owner",
            "owner_reply",
            "owner_reply__owner",
            "owner_reply__review__business",
        )

        .order_by(
            "-created_at",
            "-id"
        )
    )


# ==========================================
# LOCK OWN REVIEW FOR SAFE MODIFICATION
# ==========================================

def get_locked_owned_review(user, review_id):

    reference = get_object_or_404(

        BusinessReview.objects.filter(
            user=user
        ).values(
            "business_id"
        ),

        pk=review_id,
    )

    business = get_object_or_404(

        Business.objects.select_for_update(),

        pk=reference["business_id"],
    )

    review = get_object_or_404(

        BusinessReview.objects.select_for_update(),

        pk=review_id,
        user=user,
        business=business,
    )

    return business, review


# ==========================================
# PUBLIC BUSINESS REVIEWS
# ==========================================

class PublicBusinessReviewsView(ReviewBaseView):

    permission_classes = [AllowAny]

    authentication_classes = []

    def get(self, request, business_id):

        business = get_available_business(
            business_id
        )

        queryset = get_public_review_queryset(
            business.pk
        )

        paginator = ReviewPagination()

        page = paginator.paginate_queryset(
            queryset,
            request,
            view=self,
        )

        serializer = PublicBusinessReviewSerializer(
            page,
            many=True,
            context={
                "request": request
            },
        )

        return Response({

            "success": True,

            "business_id": business.pk,

            "business_name": business.business_name,

            "count": paginator.page.paginator.count,

            "next": paginator.get_next_link(),

            "previous": paginator.get_previous_link(),

            "reviews": serializer.data,

        })


# ==========================================
# PUBLIC BUSINESS RATING SUMMARY
# ==========================================

class BusinessRatingSummaryView(ReviewBaseView):

    permission_classes = [AllowAny]

    authentication_classes = []

    def get(self, request, business_id):

        business = get_available_business(
            business_id
        )

        summary = build_rating_summary(
            business.pk
        )

        return Response({

            "success": True,

            "business_id": business.pk,

            "business_name": business.business_name,

            "summary": summary,

        })


# ==========================================
# CREATE BUSINESS REVIEW
# ==========================================

class ReviewCreateView(ReviewBaseView):

    permission_classes = [
        IsReviewUser
    ]

    @transaction.atomic
    def post(self, request, business_id):

        serializer = ReviewCreateSerializer(
            data=request.data
        )

        serializer.is_valid(
            raise_exception=True
        )

        business = get_object_or_404(

            Business.objects.select_for_update(),

            pk=business_id,
        )

        if (

            business.status != "approved"

            or not business.owner.is_active

        ):

            return Response({

                "success": False,

                "message": (
                    "This business is currently unavailable."
                ),

            }, status=status.HTTP_404_NOT_FOUND)

        if business.owner_id == request.user.pk:

            return Response({

                "success": False,

                "message": (
                    "You cannot review your own business."
                ),

            }, status=status.HTTP_403_FORBIDDEN)

        review, created = (
            BusinessReview.objects.get_or_create(

                business=business,

                user=request.user,

                defaults={

                    "rating": (
                        serializer.validated_data["rating"]
                    ),

                    "comment": (
                        serializer.validated_data.get(
                            "comment",
                            ""
                        )
                    ),

                    "status": (
                        BusinessReview.Status.PENDING
                    ),

                    "moderation_note": "",

                },

            )
        )

        if not created:

            return Response({

                "success": False,

                "message": (
                    "You have already reviewed this business. "
                    "You can edit your existing review."
                ),

                "review_id": review.pk,

            }, status=status.HTTP_409_CONFLICT)

        review_data = MyReviewSerializer(
            review,
            context={
                "request": request
            },
        ).data

        return Response({

            "success": True,

            "message": (
                "Your review has been submitted "
                "for administrator approval."
            ),

            "review": review_data,

        }, status=status.HTTP_201_CREATED)


# ==========================================
# INDIVIDUAL USER - MY REVIEWS
# ==========================================

class MyReviewsView(ReviewBaseView):

    permission_classes = [
        IsReviewUser
    ]

    def get(self, request):

        queryset = get_my_review_queryset(
            request.user
        )

        statistics = {

            "total": queryset.count(),

            "pending": queryset.filter(
                status=BusinessReview.Status.PENDING
            ).count(),

            "approved": queryset.filter(
                status=BusinessReview.Status.APPROVED
            ).count(),

            "rejected": queryset.filter(
                status=BusinessReview.Status.REJECTED
            ).count(),

        }

        paginator = ReviewPagination()

        page = paginator.paginate_queryset(
            queryset,
            request,
            view=self,
        )

        serializer = MyReviewSerializer(
            page,
            many=True,
            context={
                "request": request
            },
        )

        return Response({

            "success": True,

            "count": paginator.page.paginator.count,

            "statistics": statistics,

            "next": paginator.get_next_link(),

            "previous": paginator.get_previous_link(),

            "reviews": serializer.data,

        })


# ==========================================
# VIEW, UPDATE AND DELETE OWN REVIEW
# ==========================================

class MyReviewDetailView(ReviewBaseView):

    permission_classes = [
        IsReviewAuthor
    ]

    # ======================================
    # GET OWN REVIEW
    # ======================================

    def get(self, request, review_id):

        review = get_object_or_404(

            get_my_review_queryset(
                request.user
            ),

            pk=review_id,
        )

        self.check_object_permissions(
            request,
            review
        )

        serializer = MyReviewSerializer(
            review,
            context={
                "request": request
            },
        )

        return Response({

            "success": True,

            "review": serializer.data,

        })


    # ======================================
    # UPDATE OWN REVIEW
    # ======================================

    @transaction.atomic
    def patch(self, request, review_id):

        business, review = get_locked_owned_review(
            request.user,
            review_id,
        )

        self.check_object_permissions(
            request,
            review
        )

        if (

            business.status != "approved"

            or not business.owner.is_active

        ):

            return Response({

                "success": False,

                "message": (
                    "Reviews cannot be edited while "
                    "this business is unavailable."
                ),

            }, status=status.HTTP_400_BAD_REQUEST)

        serializer = ReviewUpdateSerializer(
            data=request.data
        )

        serializer.is_valid(
            raise_exception=True
        )

        new_rating = serializer.validated_data.get(
            "rating",
            review.rating,
        )

        new_comment = serializer.validated_data.get(
            "comment",
            review.comment,
        )

        changed = (

            new_rating != review.rating

            or new_comment != review.comment

        )

        if not changed:

            return Response({

                "success": True,

                "changed": False,

                "message": (
                    "No changes were made to your review."
                ),

                "review": MyReviewSerializer(
                    review,
                    context={
                        "request": request
                    },
                ).data,

            })

        review.rating = new_rating

        review.comment = new_comment

        review.status = BusinessReview.Status.PENDING

        review.moderation_note = ""

        review.save(

            update_fields=[

                "rating",

                "comment",

                "status",

                "moderation_note",

                "updated_at",

            ]

        )

        # The existing owner reply may no longer
        # match the updated review.
        # Return it to moderation as well.

        ReviewReply.objects.filter(

            review=review

        ).update(

            status=ReviewReply.Status.PENDING,

            moderation_note="",

            updated_at=timezone.now(),

        )

        return Response({

            "success": True,

            "changed": True,

            "message": (
                "Your review has been updated "
                "and submitted for approval again."
            ),

            "review": MyReviewSerializer(
                review,
                context={
                    "request": request
                },
            ).data,

        })


    # ======================================
    # DELETE OWN REVIEW
    # ======================================

    @transaction.atomic
    def delete(self, request, review_id):

        business, review = get_locked_owned_review(
            request.user,
            review_id,
        )

        self.check_object_permissions(
            request,
            review
        )

        deleted_review_id = review.pk

        business_id = business.pk

        review.delete()

        return Response({

            "success": True,

            "message": (
                "Your review has been deleted successfully."
            ),

            "review_id": deleted_review_id,

            "business_id": business_id,

        }, status=status.HTTP_200_OK)

    # ==========================================
# BUSINESS OWNER REVIEWS QUERYSET
# ==========================================

def get_owner_review_queryset(user):

    return (

        BusinessReview.objects.filter(

            business__owner=user,

            business__status="approved",

            user__is_active=True,

            user__role="user",

            status=BusinessReview.Status.APPROVED,

        )

        .select_related(

            "business",

            "business__owner",

            "owner_reply",

            "owner_reply__owner",

        )

        .order_by(
            "-created_at",
            "-id",
        )

    )


# ==========================================
# LOCK BUSINESS OWNER REVIEW
# ==========================================

def get_locked_owner_review(user, review_id):

    reference = get_object_or_404(

        BusinessReview.objects.filter(

            business__owner=user

        ).values("business_id"),

        pk=review_id,

    )

    business = get_object_or_404(

        Business.objects.select_for_update(),

        pk=reference["business_id"],

        owner=user,

    )

    review = get_object_or_404(

        BusinessReview.objects.select_for_update(),

        pk=review_id,

        business=business,

    )

    return business, review


# ==========================================
# CHECK WHETHER A REVIEW CAN RECEIVE REPLIES
# ==========================================

def can_reply_to_review(business, review):

    return bool(

        business.status == "approved"

        and business.owner.is_active

        and business.owner.role == "business"

        and review.status == BusinessReview.Status.APPROVED

        and review.user.is_active

        and review.user.role == "user"

    )


# ==========================================
# BUSINESS OWNER - RECEIVED REVIEWS
# ==========================================

class OwnerReviewsView(ReviewBaseView):

    permission_classes = [
        IsReviewBusinessOwner
    ]

    def get(self, request):

        queryset = get_owner_review_queryset(
            request.user
        )

        business_id = request.query_params.get(
            "business_id"
        )

        # Optional business filter

        if business_id is not None:

            field = serializers.IntegerField(
                min_value=1,
                max_value=9223372036854775807,
            )

            try:

                business_id = field.run_validation(
                    business_id
                )

            except serializers.ValidationError as exc:

                raise serializers.ValidationError({
                    "business_id": exc.detail
                })

            business = get_object_or_404(

                Business.objects.filter(
                    owner=request.user
                ),

                pk=business_id,

            )

            queryset = queryset.filter(
                business=business
            )

        # ==================================
        # OWNER REVIEW STATISTICS
        # ==================================

        total_reviews = queryset.count()

        replied_reviews = queryset.filter(

            owner_reply__owner=request.user

        ).count()

        approved_replies = queryset.filter(

            owner_reply__owner=request.user,

            owner_reply__status=(
                ReviewReply.Status.APPROVED
            ),

        ).count()

        pending_replies = queryset.filter(

            owner_reply__owner=request.user,

            owner_reply__status=(
                ReviewReply.Status.PENDING
            ),

        ).count()

        rejected_replies = queryset.filter(

            owner_reply__owner=request.user,

            owner_reply__status=(
                ReviewReply.Status.REJECTED
            ),

        ).count()

        statistics = {

            "total": total_reviews,

            "replied": replied_reviews,

            "unanswered": (
                total_reviews - replied_reviews
            ),

            "approved_replies": approved_replies,

            "pending_replies": pending_replies,

            "rejected_replies": rejected_replies,

        }

        # ==================================
        # PAGINATION
        # ==================================

        paginator = ReviewPagination()

        page = paginator.paginate_queryset(

            queryset,

            request,

            view=self,

        )

        serializer = OwnerBusinessReviewSerializer(

            page,

            many=True,

            context={
                "request": request
            },

        )

        return Response({

            "success": True,

            "count": paginator.page.paginator.count,

            "statistics": statistics,

            "next": paginator.get_next_link(),

            "previous": paginator.get_previous_link(),

            "reviews": serializer.data,

        })


# ==========================================
# CREATE, VIEW, EDIT AND DELETE OWNER REPLY
# ==========================================

class OwnerReviewReplyView(ReviewBaseView):

    permission_classes = [
        IsBusinessReviewOwner
    ]

    # ======================================
    # VIEW EXISTING OWNER REPLY
    # ======================================

    def get(self, request, review_id):

        review = get_object_or_404(

            BusinessReview.objects.select_related(
                "business"
            ).filter(
                business__owner=request.user
            ),

            pk=review_id,

        )

        self.check_object_permissions(
            request,
            review,
        )

        reply = ReviewReply.objects.filter(

            review=review,

            owner=request.user,

        ).first()

        return Response({

            "success": True,

            "review_id": review.pk,

            "has_reply": reply is not None,

            "reply": (
                OwnerReviewReplySerializer(reply).data
                if reply is not None
                else None
            ),

        })


    # ======================================
    # CREATE OWNER REPLY
    # ======================================

    @transaction.atomic
    def post(self, request, review_id):

        serializer = ReviewReplyWriteSerializer(
            data=request.data
        )

        serializer.is_valid(
            raise_exception=True
        )

        business, review = get_locked_owner_review(

            request.user,

            review_id,

        )

        self.check_object_permissions(
            request,
            review,
        )

        if not can_reply_to_review(
            business,
            review,
        ):

            return Response({

                "success": False,

                "message": (
                    "This review is currently "
                    "unavailable for replies."
                ),

            }, status=status.HTTP_400_BAD_REQUEST)

        reply, created = ReviewReply.objects.get_or_create(

            review=review,

            defaults={

                "owner": request.user,

                "reply": serializer.validated_data["reply"],

                "status": ReviewReply.Status.PENDING,

                "moderation_note": "",

            },

        )

        if not created:

            if reply.owner_id != request.user.pk:

                return Response({

                    "success": False,

                    "message": (
                        "An existing reply requires "
                        "administrator assistance."
                    ),

                }, status=status.HTTP_409_CONFLICT)

            return Response({

                "success": False,

                "message": (
                    "You have already replied to this "
                    "review. Edit your existing reply."
                ),

                "reply_id": reply.pk,

            }, status=status.HTTP_409_CONFLICT)

        return Response({

            "success": True,

            "message": (
                "Your reply has been submitted "
                "for administrator approval."
            ),

            "reply": OwnerReviewReplySerializer(
                reply
            ).data,

        }, status=status.HTTP_201_CREATED)


    # ======================================
    # UPDATE EXISTING OWNER REPLY
    # ======================================

    @transaction.atomic
    def patch(self, request, review_id):

        business, review = get_locked_owner_review(

            request.user,

            review_id,

        )

        self.check_object_permissions(
            request,
            review,
        )

        reply = get_object_or_404(

            ReviewReply.objects.select_for_update(),

            review=review,

            owner=request.user,

        )

        if not can_reply_to_review(
            business,
            review,
        ):

            return Response({

                "success": False,

                "message": (
                    "This review is currently "
                    "unavailable for reply updates."
                ),

            }, status=status.HTTP_400_BAD_REQUEST)

        serializer = ReviewReplyWriteSerializer(

            data=request.data

        )

        serializer.is_valid(
            raise_exception=True
        )

        new_reply = serializer.validated_data[
            "reply"
        ]

        if new_reply == reply.reply:

            return Response({

                "success": True,

                "changed": False,

                "message": (
                    "No changes were made to your reply."
                ),

                "reply": OwnerReviewReplySerializer(
                    reply
                ).data,

            })

        reply.reply = new_reply

        reply.status = ReviewReply.Status.PENDING

        reply.moderation_note = ""

        reply.save(

            update_fields=[

                "reply",

                "status",

                "moderation_note",

                "updated_at",

            ]

        )

        return Response({

            "success": True,

            "changed": True,

            "message": (
                "Your reply has been updated "
                "and submitted for approval again."
            ),

            "reply": OwnerReviewReplySerializer(
                reply
            ).data,

        })


    # ======================================
    # DELETE OWNER REPLY
    # ======================================

    @transaction.atomic
    def delete(self, request, review_id):

        business, review = get_locked_owner_review(

            request.user,

            review_id,

        )

        self.check_object_permissions(
            request,
            review,
        )

        reply = get_object_or_404(

            ReviewReply.objects.select_for_update(),

            review=review,

            owner=request.user,

        )

        deleted_reply_id = reply.pk

        reply.delete()

        return Response({

            "success": True,

            "message": (
                "Your reply has been deleted successfully."
            ),

            "reply_id": deleted_reply_id,

            "review_id": review.pk,

            "business_id": business.pk,

        }, status=status.HTTP_200_OK)

    # ==========================================
# LOCK REVIEW FOR REPORTING
# ==========================================

def get_locked_reportable_review(review_id):

    reference = get_object_or_404(

        BusinessReview.objects.values(
            "business_id"
        ),

        pk=review_id,

    )

    business = get_object_or_404(

        Business.objects.select_for_update(),

        pk=reference["business_id"],

    )

    review = get_object_or_404(

        BusinessReview.objects.select_for_update(),

        pk=review_id,

        business=business,

    )

    return business, review


# ==========================================
# CHECK REVIEW REPORTING AVAILABILITY
# ==========================================

def can_report_business_review(business, review):

    return bool(

        business.status == "approved"

        and business.owner.is_active

        and review.status == BusinessReview.Status.APPROVED

        and review.user.is_active

        and review.user.role == "user"

    )


# ==========================================
# SUBMIT REVIEW REPORT
# ==========================================

class ReviewReportCreateView(ReviewBaseView):

    permission_classes = [
        CanReportReview
    ]

    @transaction.atomic
    def post(self, request, review_id):

        serializer = ReviewReportCreateSerializer(
            data=request.data
        )

        serializer.is_valid(
            raise_exception=True
        )

        business, review = get_locked_reportable_review(
            review_id
        )

        # Only publicly available reviews
        # can receive new reports.

        if not can_report_business_review(
            business,
            review,
        ):

            return Response({

                "success": False,

                "message": (
                    "This review is currently unavailable."
                ),

            }, status=status.HTTP_404_NOT_FOUND)

        # Users cannot report their own reviews.

        if review.user_id == request.user.pk:

            return Response({

                "success": False,

                "message": (
                    "You cannot report your own review. "
                    "You can edit or delete it instead."
                ),

            }, status=status.HTTP_400_BAD_REQUEST)

        # Prevent duplicate reports from
        # the same authenticated account.

        report, created = ReviewReport.objects.get_or_create(

            review=review,

            reporter=request.user,

            defaults={

                "reason": (
                    serializer.validated_data["reason"]
                ),

                "description": (
                    serializer.validated_data.get(
                        "description",
                        "",
                    )
                ),

                "status": ReviewReport.Status.PENDING,

                "resolution_note": "",

            },

        )

        if not created:

            return Response({

                "success": False,

                "message": (
                    "You have already reported this review."
                ),

                "report_id": report.pk,

                "report_status": report.status,

            }, status=status.HTTP_409_CONFLICT)

        # Reporting does not automatically
        # change the original review status.

        return Response({

            "success": True,

            "message": (
                "Your report has been submitted successfully. "
                "An administrator will review it."
            ),

            "report": MyReviewReportSerializer(
                report
            ).data,

        }, status=status.HTTP_201_CREATED)


# ==========================================
# PRIVATE USER REPORT QUERYSET
# ==========================================

def get_my_review_reports_queryset(user):

    return (

        ReviewReport.objects.filter(

            reporter=user

        )

        .select_related(

            "review",

            "review__business",

        )

        .order_by(

            "-created_at",

            "-id",

        )

    )


# ==========================================
# VIEW MY SUBMITTED REVIEW REPORTS
# ==========================================

class MyReviewReportsView(ReviewBaseView):

    permission_classes = [
        CanReportReview
    ]

    def get(self, request):

        queryset = get_my_review_reports_queryset(
            request.user
        )

        # ==================================
        # REPORT STATISTICS
        # ==================================

        statistics = queryset.aggregate(

            total=Count("id"),

            pending=Count(

                "id",

                filter=Q(
                    status=ReviewReport.Status.PENDING
                ),

            ),

            resolved=Count(

                "id",

                filter=Q(
                    status=ReviewReport.Status.RESOLVED
                ),

            ),

            dismissed=Count(

                "id",

                filter=Q(
                    status=ReviewReport.Status.DISMISSED
                ),

            ),

        )

        # ==================================
        # OPTIONAL STATUS FILTER
        # ==================================

        report_status = request.query_params.get(
            "status"
        )

        if report_status is not None:

            valid_statuses = [
                ReviewReport.Status.PENDING,
                ReviewReport.Status.RESOLVED,
                ReviewReport.Status.DISMISSED,
            ]

            if report_status not in valid_statuses:

                return Response({

                    "success": False,

                    "message": "Invalid report status.",

                    "allowed_statuses": valid_statuses,

                }, status=status.HTTP_400_BAD_REQUEST)

            queryset = queryset.filter(
                status=report_status
            )

        # ==================================
        # PAGINATION
        # ==================================

        paginator = ReviewPagination()

        page = paginator.paginate_queryset(

            queryset,

            request,

            view=self,

        )

        serializer = MyReviewReportSerializer(

            page,

            many=True,

            context={
                "request": request
            },

        )

        return Response({

            "success": True,

            "count": paginator.page.paginator.count,

            "statistics": statistics,

            "next": paginator.get_next_link(),

            "previous": paginator.get_previous_link(),

            "reports": serializer.data,

        })


# ==========================================
# VIEW SINGLE SUBMITTED REVIEW REPORT
# ==========================================

class MyReviewReportDetailView(ReviewBaseView):

    permission_classes = [
        IsReviewReportAuthor
    ]

    def get(self, request, report_id):

        report = get_object_or_404(

            get_my_review_reports_queryset(
                request.user
            ),

            pk=report_id,

        )

        self.check_object_permissions(
            request,
            report,
        )

        serializer = MyReviewReportSerializer(

            report,

            context={
                "request": request
            },

        )

        return Response({

            "success": True,

            "report": serializer.data,

        })

   