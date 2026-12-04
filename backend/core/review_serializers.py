from django.db.models import Avg, Count, Q

from rest_framework import serializers

from .models import (
    BusinessReview,
    ReviewReply,
    ReviewReport,
)


# ==========================================
# CREATE BUSINESS REVIEW SERIALIZER
# ==========================================

class ReviewCreateSerializer(serializers.Serializer):

    rating = serializers.IntegerField(
        min_value=1,
        max_value=5,
        required=True,
        error_messages={
            "required": "Please select a rating.",
            "min_value": "Rating must be at least 1.",
            "max_value": "Rating cannot exceed 5.",
            "invalid": "Please enter a valid rating.",
        },
    )

    comment = serializers.CharField(
        max_length=2000,
        required=False,
        allow_blank=True,
        trim_whitespace=True,
        default="",
        error_messages={
            "max_length": (
                "Review cannot exceed 2000 characters."
            ),
        },
    )


# ==========================================
# UPDATE BUSINESS REVIEW SERIALIZER
# ==========================================

class ReviewUpdateSerializer(serializers.Serializer):

    rating = serializers.IntegerField(
        min_value=1,
        max_value=5,
        required=False,
    )

    comment = serializers.CharField(
        max_length=2000,
        required=False,
        allow_blank=True,
        trim_whitespace=True,
    )

    def validate(self, attrs):

        if not attrs:
            raise serializers.ValidationError(
                "Provide a rating or review comment to update."
            )

        return attrs


# ==========================================
# PUBLIC OWNER REPLY SERIALIZER
# ==========================================

class PublicReviewReplySerializer(
    serializers.ModelSerializer
):

    business_name = serializers.CharField(
        source="review.business.business_name",
        read_only=True,
    )

    class Meta:

        model = ReviewReply

        fields = [
            "id",
            "business_name",
            "reply",
            "created_at",
            "updated_at",
        ]

        read_only_fields = fields


# ==========================================
# APPROVED PUBLIC OWNER REPLY HELPER
# ==========================================

def get_public_owner_reply(review):

    if review.status != BusinessReview.Status.APPROVED:
        return None

    try:

        reply = review.owner_reply

    except ReviewReply.DoesNotExist:

        return None

    if (
        reply.status != ReviewReply.Status.APPROVED
        or not reply.owner.is_active
        or reply.owner.role != "business"
        or reply.owner_id != review.business.owner_id
    ):
        return None

    return PublicReviewReplySerializer(reply).data


# ==========================================
# PUBLIC BUSINESS REVIEW SERIALIZER
# ==========================================

class PublicBusinessReviewSerializer(
    serializers.ModelSerializer
):

    reviewer_name = serializers.SerializerMethodField()

    owner_reply = serializers.SerializerMethodField()

    class Meta:

        model = BusinessReview

        fields = [
            "id",
            "reviewer_name",
            "rating",
            "comment",
            "owner_reply",
            "created_at",
            "updated_at",
        ]

        read_only_fields = fields

    def get_reviewer_name(self, obj):

        return "LocalSetu Member"

    def get_owner_reply(self, obj):

        return get_public_owner_reply(obj)


# ==========================================
# INDIVIDUAL USER - MY REVIEWS SERIALIZER
# ==========================================

class MyReviewSerializer(
    serializers.ModelSerializer
):

    business_id = serializers.IntegerField(
        read_only=True
    )

    business_name = serializers.CharField(
        source="business.business_name",
        read_only=True,
    )

    category = serializers.CharField(
        source="business.category",
        read_only=True,
    )

    district = serializers.CharField(
        source="business.district",
        read_only=True,
    )

    town = serializers.CharField(
        source="business.town",
        read_only=True,
    )

    business_status = serializers.CharField(
        source="business.status",
        read_only=True,
    )

    business_available = serializers.SerializerMethodField()

    owner_reply = serializers.SerializerMethodField()

    class Meta:

        model = BusinessReview

        fields = [
            "id",
            "business_id",
            "business_name",
            "category",
            "district",
            "town",
            "business_status",
            "business_available",
            "rating",
            "comment",
            "status",
            "moderation_note",
            "owner_reply",
            "created_at",
            "updated_at",
        ]

        read_only_fields = fields

    def get_business_available(self, obj):

        return bool(
            obj.business.status == "approved"
            and obj.business.owner.is_active
        )

    def get_owner_reply(self, obj):

        if not self.get_business_available(obj):
            return None

        return get_public_owner_reply(obj)


# ==========================================
# CREATE OR UPDATE OWNER REPLY SERIALIZER
# ==========================================

class ReviewReplyWriteSerializer(
    serializers.Serializer
):

    reply = serializers.CharField(
        max_length=2000,
        required=True,
        allow_blank=False,
        trim_whitespace=True,
        error_messages={
            "required": "Please enter a reply.",
            "blank": "Reply cannot be empty.",
            "max_length": (
                "Reply cannot exceed 2000 characters."
            ),
        },
    )


# ==========================================
# PRIVATE OWNER REPLY SERIALIZER
# ==========================================

class OwnerReviewReplySerializer(
    serializers.ModelSerializer
):

    review_id = serializers.IntegerField(
        read_only=True
    )

    class Meta:

        model = ReviewReply

        fields = [
            "id",
            "review_id",
            "reply",
            "status",
            "moderation_note",
            "created_at",
            "updated_at",
        ]

        read_only_fields = fields


# ==========================================
# BUSINESS OWNER REVIEWS SERIALIZER
# ==========================================

class OwnerBusinessReviewSerializer(
    serializers.ModelSerializer
):

    business_id = serializers.IntegerField(
        read_only=True
    )

    business_name = serializers.CharField(
        source="business.business_name",
        read_only=True,
    )

    reviewer_name = serializers.SerializerMethodField()

    owner_reply = serializers.SerializerMethodField()

    class Meta:

        model = BusinessReview

        fields = [
            "id",
            "business_id",
            "business_name",
            "reviewer_name",
            "rating",
            "comment",
            "status",
            "owner_reply",
            "created_at",
            "updated_at",
        ]

        read_only_fields = fields

    def get_reviewer_name(self, obj):

        return "LocalSetu Member"

    def get_owner_reply(self, obj):

        request = self.context.get("request")

        if not request:
            return None

        user = request.user

        if (
            not user.is_authenticated
            or not user.is_active
            or user.role != "business"
            or obj.business.owner_id != user.pk
        ):
            return None

        try:

            reply = obj.owner_reply

        except ReviewReply.DoesNotExist:

            return None

        if reply.owner_id != user.pk:
            return None

        return OwnerReviewReplySerializer(reply).data


# ==========================================
# CREATE REVIEW REPORT SERIALIZER
# ==========================================

class ReviewReportCreateSerializer(
    serializers.Serializer
):

    reason = serializers.ChoiceField(
        choices=ReviewReport.Reason.choices,
        required=True,
        error_messages={
            "required": "Please select a report reason.",
            "invalid_choice": (
                "Please select a valid report reason."
            ),
        },
    )

    description = serializers.CharField(
        max_length=1000,
        required=False,
        allow_blank=True,
        trim_whitespace=True,
        default="",
    )

    def validate(self, attrs):

        reason = attrs.get("reason")

        description = attrs.get("description", "")

        if (
            reason == ReviewReport.Reason.OTHER
            and not description
        ):
            raise serializers.ValidationError({
                "description": (
                    "Please explain why you are "
                    "reporting this review."
                )
            })

        return attrs


# ==========================================
# USER'S SUBMITTED REVIEW REPORT SERIALIZER
# ==========================================

class MyReviewReportSerializer(
    serializers.ModelSerializer
):

    review_id = serializers.IntegerField(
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

    reason_label = serializers.CharField(
        source="get_reason_display",
        read_only=True,
    )

    class Meta:

        model = ReviewReport

        fields = [
            "id",
            "review_id",
            "business_id",
            "business_name",
            "reason",
            "reason_label",
            "description",
            "status",
            "resolved_at",
            "created_at",
            "updated_at",
        ]

        read_only_fields = fields


# ==========================================
# PUBLIC APPROVED REVIEWS QUERYSET
# ==========================================

def get_public_review_queryset(business_id):

    return (
        BusinessReview.objects.filter(
            business_id=business_id,
            business__status="approved",
            business__owner__is_active=True,
            user__is_active=True,
            user__role="user",
            status=BusinessReview.Status.APPROVED,
        )
        .select_related(
            "business",
            "owner_reply",
            "owner_reply__owner",
            "owner_reply__review",
            "owner_reply__review__business",
        )
        .order_by("-created_at", "-id")
    )


# ==========================================
# RATING DISTRIBUTION SERIALIZER
# ==========================================

class RatingDistributionSerializer(
    serializers.Serializer
):

    rating = serializers.IntegerField(
        min_value=1,
        max_value=5
    )

    count = serializers.IntegerField(
        min_value=0
    )

    percentage = serializers.FloatField(
        min_value=0,
        max_value=100
    )


# ==========================================
# BUSINESS RATING SUMMARY SERIALIZER
# ==========================================

class RatingSummarySerializer(
    serializers.Serializer
):

    average_rating = serializers.FloatField(
        min_value=0,
        max_value=5
    )

    total_reviews = serializers.IntegerField(
        min_value=0
    )

    distribution = RatingDistributionSerializer(
        many=True
    )


# ==========================================
# BUILD BUSINESS RATING SUMMARY
# ==========================================

def build_rating_summary(business_id):

    queryset = get_public_review_queryset(
        business_id
    )

    statistics = queryset.aggregate(

        average_rating=Avg("rating"),

        total_reviews=Count("id"),

        five_star=Count(
            "id",
            filter=Q(rating=5)
        ),

        four_star=Count(
            "id",
            filter=Q(rating=4)
        ),

        three_star=Count(
            "id",
            filter=Q(rating=3)
        ),

        two_star=Count(
            "id",
            filter=Q(rating=2)
        ),

        one_star=Count(
            "id",
            filter=Q(rating=1)
        ),
    )

    total_reviews = statistics["total_reviews"] or 0

    average_rating = round(
        float(statistics["average_rating"] or 0),
        1,
    )

    rating_counts = [
        (5, statistics["five_star"]),
        (4, statistics["four_star"]),
        (3, statistics["three_star"]),
        (2, statistics["two_star"]),
        (1, statistics["one_star"]),
    ]

    distribution = []

    for rating, count in rating_counts:

        count = count or 0

        percentage = (
            round((count / total_reviews) * 100, 1)
            if total_reviews > 0
            else 0.0
        )

        distribution.append({
            "rating": rating,
            "count": count,
            "percentage": percentage,
        })

    return {
        "average_rating": average_rating,
        "total_reviews": total_reviews,
        "distribution": distribution,
    }