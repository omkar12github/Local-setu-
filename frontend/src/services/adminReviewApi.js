import { authenticatedRequest } from "./api.js";

import {
    validateReviewId,
    buildReviewQuery,
    validateReviewResponse,
} from "./reviewApi.js";


// ==========================================
// VALIDATE MODERATION TIMESTAMP
// ==========================================

function validateTimestamp(value) {

    if (
        typeof value !== "string" ||
        !value.trim() ||
        Number.isNaN(Date.parse(value))
    ) {

        throw new Error(
            "Missing or invalid record timestamp. " +
            "Refresh the record and try again."
        );
    }

    // Preserve the exact original timestamp.
    // Do not convert it to a JavaScript Date,
    // because microsecond precision may be lost.

    return value;
}


// ==========================================
// VALIDATE MODERATION STATUS
// ==========================================

function validateModerationStatus(value) {

    const allowed = [
        "pending",
        "approved",
        "rejected",
    ];

    if (!allowed.includes(value)) {

        throw new Error(
            "Invalid moderation status."
        );
    }

    return value;
}


// ==========================================
// BUILD MODERATION REQUEST
// ==========================================

function buildModerationBody(data) {

    const status = validateModerationStatus(
        data.status
    );

    const note = String(
        data.moderation_note ?? ""
    ).trim();

    if (
        status === "rejected" &&
        !note
    ) {

        throw new Error(
            "Please provide a reason for rejection."
        );
    }

    if (note.length > 1000) {

        throw new Error(
            "Moderation note cannot exceed 1000 characters."
        );
    }

    return {

        status,

        moderation_note: note,

        expected_updated_at: validateTimestamp(
            data.expected_updated_at
        ),

    };
}


// ==========================================
// ADMIN REVIEW API SERVICES
// ==========================================

export const adminReviewApi = {

    // ======================================
    // GET ADMIN MODERATION STATISTICS
    // ======================================

    async getStatistics() {

        const response = await authenticatedRequest(
            "admin/reviews/statistics/",
            {
                method: "GET",
            }
        );

        return validateReviewResponse(response);
    },


    // ======================================
    // GET ALL CUSTOMER REVIEWS
    // ======================================

    async getReviews(options = {}) {

        const query = buildReviewQuery(options);

        const response = await authenticatedRequest(
            `admin/reviews/${query}`,
            {
                method: "GET",
            }
        );

        return validateReviewResponse(response);
    },


    // ======================================
    // APPROVE OR REJECT REVIEW
    // ======================================

    async moderateReview(reviewId, data) {

        const id = validateReviewId(
            reviewId,
            "review ID"
        );

        const body = buildModerationBody(data);

        const response = await authenticatedRequest(
            `admin/reviews/${id}/moderate/`,
            {
                method: "PATCH",
                body,
            }
        );

        return validateReviewResponse(response);
    },


    // ======================================
    // GET ALL BUSINESS OWNER REPLIES
    // ======================================

    async getReplies(options = {}) {

        const query = buildReviewQuery(options);

        const response = await authenticatedRequest(
            `admin/reviews/replies/${query}`,
            {
                method: "GET",
            }
        );

        return validateReviewResponse(response);
    },


    // ======================================
    // APPROVE OR REJECT OWNER REPLY
    // ======================================

    async moderateReply(replyId, data) {

        const id = validateReviewId(
            replyId,
            "reply ID"
        );

        const body = buildModerationBody(data);

        const response = await authenticatedRequest(
            `admin/reviews/replies/${id}/moderate/`,
            {
                method: "PATCH",
                body,
            }
        );

        return validateReviewResponse(response);
    },


    // ======================================
    // GET ALL REVIEW REPORTS
    // ======================================

    async getReports(options = {}) {

        const query = buildReviewQuery(options);

        const response = await authenticatedRequest(
            `admin/reviews/reports/${query}`,
            {
                method: "GET",
            }
        );

        return validateReviewResponse(response);
    },


    // ======================================
    // RESOLVE OR DISMISS REVIEW REPORT
    // ======================================

    async resolveReport(reportId, data) {

        const id = validateReviewId(
            reportId,
            "report ID"
        );

        if (
            !["resolved", "dismissed"].includes(
                data.status
            )
        ) {

            throw new Error(
                "Invalid report resolution status."
            );
        }

        const note = String(
            data.resolution_note ?? ""
        ).trim();

        if (!note) {

            throw new Error(
                "Please provide a resolution note."
            );
        }

        if (note.length > 1000) {

            throw new Error(
                "Resolution note cannot exceed 1000 characters."
            );
        }

        const rejectReview =
            data.reject_review === true;

        if (
            data.status === "dismissed" &&
            rejectReview
        ) {

            throw new Error(
                "A dismissed report cannot reject the review."
            );
        }

        const body = {

            status: data.status,

            resolution_note: note,

            reject_review: rejectReview,

            expected_updated_at: validateTimestamp(
                data.expected_updated_at
            ),

            review_updated_at: validateTimestamp(
                data.review_updated_at
            ),

        };

        const response = await authenticatedRequest(
            `admin/reviews/reports/${id}/resolve/`,
            {
                method: "PATCH",
                body,
            }
        );

        return validateReviewResponse(response);
    },

};


export default adminReviewApi;