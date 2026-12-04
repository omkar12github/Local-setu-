from django.db import transaction
from django.db.models import Count, Q
from django.shortcuts import get_object_or_404
from django.utils import timezone

from rest_framework import serializers, status
from rest_framework.response import Response

from .models import (
    BusinessReview,
    ReviewReply,
    ReviewReport,
)

from .review_permissions import IsReviewAdmin

from .review_views import (
    ReviewBaseView,
    ReviewPagination,
    get_locked_reportable_review,
    can_reply_to_review,
)


# ==========================================
# ADMIN REVIEW SERIALIZER
# ==========================================

class AdminReviewSerializer(serializers.ModelSerializer):

    business_id = serializers.IntegerField(
        read_only=True
    )

    business_name = serializers.CharField(
        source="business.business_name",
        read_only=True,
    )

    user_id = serializers.IntegerField(
        read_only=True
    )

    reviewer_active = serializers.BooleanField(
        source="user.is_active",
        read_only=True,
    )

    class Meta:

        model = BusinessReview

        fields = [
            "id",
            "business_id",
            "business_name",
            "user_id",
            "reviewer_active",
            "rating",
            "comment",
            "status",
            "moderation_note",
            "created_at",
            "updated_at",
        ]

        read_only_fields = fields


# ==========================================
# ADMIN OWNER REPLY SERIALIZER
# ==========================================

class AdminReviewReplySerializer(
    serializers.ModelSerializer
):

    review_id = serializers.IntegerField(
        read_only=True
    )

    owner_id = serializers.IntegerField(
        read_only=True
    )

    business_id = serializers.IntegerField(
        source="review.business_id",
        read_only=True,
    )

    business_name = serializers.CharField(
        source="review.business.business_name",
        read_only=True,
    )

    review_comment = serializers.CharField(
        source="review.comment",
        read_only=True,
    )

    review_status = serializers.CharField(
        source="review.status",
        read_only=True,
    )

    class Meta:

        model = ReviewReply

        fields = [
            "id",
            "review_id",
            "business_id",
            "business_name",
            "owner_id",
            "review_comment",
            "review_status",
            "reply",
            "status",
            "moderation_note",
            "created_at",
            "updated_at",
        ]

        read_only_fields = fields


# ==========================================
# ADMIN REVIEW REPORT SERIALIZER
# ==========================================

class AdminReviewReportSerializer(
    serializers.ModelSerializer
):

    review = AdminReviewSerializer(
        read_only=True
    )

    review_id = serializers.IntegerField(
        read_only=True
    )

    reporter_id = serializers.IntegerField(
        read_only=True
    )

    resolved_by_id = serializers.IntegerField(
        read_only=True,
        allow_null=True,
    )

    reason_label = serializers.CharField(
        source="get_reason_display",
        read_only=True,
    )

    class Meta:

        model = ReviewReport

        fields = [
            "id",
            "review_id",
            "review",
            "reporter_id",
            "reason",
            "reason_label",
            "description",
            "status",
            "resolution_note",
            "resolved_by_id",
            "resolved_at",
            "created_at",
            "updated_at",
        ]

        read_only_fields = fields


# ==========================================
# MODERATION INPUT VALIDATION
# ==========================================

class ReviewModerationSerializer(
    serializers.Serializer
):

    status = serializers.ChoiceField(
        choices=BusinessReview.Status.choices
    )

    moderation_note = serializers.CharField(
        max_length=1000,
        required=False,
        allow_blank=True,
        trim_whitespace=True,
        default="",
    )

    expected_updated_at = serializers.DateTimeField()

    def validate(self, attrs):

        if (
            attrs["status"]
            == BusinessReview.Status.REJECTED
            and not attrs.get("moderation_note")
        ):

            raise serializers.ValidationError({
                "moderation_note": (
                    "Provide a reason for rejection."
                )
            })

        return attrs


# ==========================================
# REPORT RESOLUTION INPUT VALIDATION
# ==========================================

class ReportResolutionSerializer(
    serializers.Serializer
):

    status = serializers.ChoiceField(
        choices=[
            ReviewReport.Status.RESOLVED,
            ReviewReport.Status.DISMISSED,
        ]
    )

    resolution_note = serializers.CharField(
        max_length=1000,
        required=True,
        allow_blank=False,
        trim_whitespace=True,
    )

    reject_review = serializers.BooleanField(
        required=False,
        default=False,
    )

    expected_updated_at = serializers.DateTimeField()

    review_updated_at = serializers.DateTimeField()

    def validate(self, attrs):

        if (
            attrs["status"]
            == ReviewReport.Status.DISMISSED
            and attrs["reject_review"]
        ):

            raise serializers.ValidationError({
                "reject_review": (
                    "A dismissed report cannot reject "
                    "the associated review."
                )
            })

        return attrs


# ==========================================
# ADMIN BASE VIEW
# ==========================================

class AdminReviewBaseView(ReviewBaseView):

    permission_classes = [
        IsReviewAdmin
    ]


# ==========================================
# OUTDATED RECORD RESPONSE
# ==========================================

def outdated_record_response():

    return Response({

        "success": False,

        "message": (
            "This record has changed since you opened it. "
            "Refresh the page and review the latest content."
        ),

    }, status=status.HTTP_409_CONFLICT)


# ==========================================
# MODERATION STATISTICS HELPER
# ==========================================

def get_status_statistics(queryset, statuses):

    expressions = {
        "total": Count("id")
    }

    for item in statuses:

        expressions[str(item)] = Count(
            "id",
            filter=Q(status=item),
        )

    return queryset.aggregate(**expressions)


# ==========================================
# ADMIN MODERATION STATISTICS
# ==========================================

class AdminReviewStatisticsView(
    AdminReviewBaseView
):

    def get(self, request):

        return Response({

            "success": True,

            "statistics": {

                "reviews": get_status_statistics(
                    BusinessReview.objects.all(),
                    BusinessReview.Status.values,
                ),

                "replies": get_status_statistics(
                    ReviewReply.objects.all(),
                    ReviewReply.Status.values,
                ),

                "reports": get_status_statistics(
                    ReviewReport.objects.all(),
                    ReviewReport.Status.values,
                ),

            },

        })


# ==========================================
# REUSABLE ADMIN LIST VIEW
# ==========================================

class AdminModerationListView(
    AdminReviewBaseView
):

    serializer_class = None

    response_key = None

    allowed_statuses = []

    def get_queryset(self):

        raise NotImplementedError

    def get(self, request):

        queryset = self.get_queryset()

        statistics = get_status_statistics(
            queryset,
            self.allowed_statuses,
        )

        selected_status = request.query_params.get(
            "status"
        )

        if selected_status is not None:

            if selected_status not in self.allowed_statuses:

                return Response({

                    "success": False,

                    "message": "Invalid status filter.",

                    "allowed_statuses": (
                        self.allowed_statuses
                    ),

                }, status=status.HTTP_400_BAD_REQUEST)

            queryset = queryset.filter(
                status=selected_status
            )

        paginator = ReviewPagination()

        page = paginator.paginate_queryset(
            queryset,
            request,
            view=self,
        )

        serializer = self.serializer_class(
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

            self.response_key: serializer.data,

        })


# ==========================================
# ADMIN CUSTOMER REVIEW LIST
# ==========================================

class AdminReviewsView(
    AdminModerationListView
):

    serializer_class = AdminReviewSerializer

    response_key = "reviews"

    allowed_statuses = BusinessReview.Status.values

    def get_queryset(self):

        return (

            BusinessReview.objects.select_related(
                "business",
                "business__owner",
                "user",
            )

            .order_by("-created_at", "-id")

        )


# ==========================================
# APPROVE OR REJECT CUSTOMER REVIEW
# ==========================================

class AdminReviewModerationView(
    AdminReviewBaseView
):

    @transaction.atomic
    def patch(self, request, review_id):

        serializer = ReviewModerationSerializer(
            data=request.data
        )

        serializer.is_valid(
            raise_exception=True
        )

        data = serializer.validated_data

        business, review = get_locked_reportable_review(
            review_id
        )

        if (
            review.updated_at
            != data["expected_updated_at"]
        ):

            return outdated_record_response()

        new_status = data["status"]

        # Only eligible reviews can become public.

        if new_status == BusinessReview.Status.APPROVED:

            if (
                business.status != "approved"
                or not business.owner.is_active
                or not review.user.is_active
                or review.user.role != "user"
                or business.owner_id == review.user_id
            ):

                return Response({

                    "success": False,

                    "message": (
                        "This review is not currently "
                        "eligible for public approval."
                    ),

                }, status=status.HTTP_400_BAD_REQUEST)

        review.status = new_status

        review.moderation_note = data.get(
            "moderation_note",
            "",
        )

        review.save(

            update_fields=[
                "status",
                "moderation_note",
                "updated_at",
            ]

        )

        return Response({

            "success": True,

            "message": (
                f"Review status updated to {new_status}."
            ),

            "review": AdminReviewSerializer(
                review
            ).data,

        })


# ==========================================
# ADMIN OWNER REPLY LIST
# ==========================================

class AdminReviewRepliesView(
    AdminModerationListView
):

    serializer_class = AdminReviewReplySerializer

    response_key = "replies"

    allowed_statuses = ReviewReply.Status.values

    def get_queryset(self):

        return (

            ReviewReply.objects.select_related(
                "review",
                "review__business",
                "owner",
            )

            .order_by("-created_at", "-id")

        )


# ==========================================
# APPROVE OR REJECT OWNER REPLY
# ==========================================

class AdminReviewReplyModerationView(
    AdminReviewBaseView
):

    @transaction.atomic
    def patch(self, request, reply_id):

        serializer = ReviewModerationSerializer(
            data=request.data
        )

        serializer.is_valid(
            raise_exception=True
        )

        data = serializer.validated_data

        reference = get_object_or_404(

            ReviewReply.objects.values(
                "review_id"
            ),

            pk=reply_id,

        )

        business, review = get_locked_reportable_review(
            reference["review_id"]
        )

        reply = get_object_or_404(

            ReviewReply.objects.select_for_update(),

            pk=reply_id,

            review=review,

        )

        if (
            reply.updated_at
            != data["expected_updated_at"]
        ):

            return outdated_record_response()

        new_status = data["status"]

        if new_status == ReviewReply.Status.APPROVED:

            if (
                not can_reply_to_review(
                    business,
                    review,
                )
                or reply.owner_id != business.owner_id
                or not reply.owner.is_active
                or reply.owner.role != "business"
            ):

                return Response({

                    "success": False,

                    "message": (
                        "This owner reply is not eligible "
                        "for public approval."
                    ),

                }, status=status.HTTP_400_BAD_REQUEST)

        reply.status = new_status

        reply.moderation_note = data.get(
            "moderation_note",
            "",
        )

        reply.save(

            update_fields=[
                "status",
                "moderation_note",
                "updated_at",
            ]

        )

        return Response({

            "success": True,

            "message": (
                f"Owner reply status updated "
                f"to {new_status}."
            ),

            "reply": AdminReviewReplySerializer(
                reply
            ).data,

        })


# ==========================================
# ADMIN REVIEW REPORT LIST
# ==========================================

class AdminReviewReportsView(
    AdminModerationListView
):

    serializer_class = AdminReviewReportSerializer

    response_key = "reports"

    allowed_statuses = ReviewReport.Status.values

    def get_queryset(self):

        return (

            ReviewReport.objects.select_related(

                "review",

                "review__business",

                "review__user",

                "reporter",

                "resolved_by",

            )

            .order_by("-created_at", "-id")

        )


# ==========================================
# RESOLVE OR DISMISS REVIEW REPORT
# ==========================================

class AdminReviewReportResolveView(
    AdminReviewBaseView
):

    @transaction.atomic
    def patch(self, request, report_id):

        serializer = ReportResolutionSerializer(
            data=request.data
        )

        serializer.is_valid(
            raise_exception=True
        )

        data = serializer.validated_data

        reference = get_object_or_404(

            ReviewReport.objects.values(
                "review_id"
            ),

            pk=report_id,

        )

        business, review = get_locked_reportable_review(
            reference["review_id"]
        )

        report = get_object_or_404(

            ReviewReport.objects.select_for_update(),

            pk=report_id,

            review=review,

        )

        # Prevent simultaneous moderation actions.

        if (
            report.updated_at
            != data["expected_updated_at"]
            or review.updated_at
            != data["review_updated_at"]
        ):

            return outdated_record_response()

        if report.status != ReviewReport.Status.PENDING:

            return Response({

                "success": False,

                "message": (
                    "This report has already been processed."
                ),

            }, status=status.HTTP_409_CONFLICT)

        # Optional moderation of the associated review.

        review_rejected = False

        if data["reject_review"]:

            review.status = (
                BusinessReview.Status.REJECTED
            )

            # Do not expose the reporter's identity
            # or private report description.

            review.moderation_note = (
                "This review was removed following "
                "administrator moderation."
            )

            review.save(

                update_fields=[
                    "status",
                    "moderation_note",
                    "updated_at",
                ]

            )

            review_rejected = True

        # Save the report resolution.

        report.status = data["status"]

        report.resolution_note = data["resolution_note"]

        report.resolved_by = request.user

        report.resolved_at = timezone.now()

        report.save(

            update_fields=[

                "status",

                "resolution_note",

                "resolved_by",

                "resolved_at",

                "updated_at",

            ]

        )

        # Ensure the response contains the latest review.

        report.review = review

        return Response({

            "success": True,

            "message": (
                f"Review report {report.status} "
                "successfully."
            ),

            "review_rejected": review_rejected,

            "report": AdminReviewReportSerializer(
                report
            ).data,

        })