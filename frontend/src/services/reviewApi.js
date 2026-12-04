import { authenticatedRequest } from "./api.js";
import { publicRequest } from "./publicApi.js";


// ==========================================
// VALIDATE DATABASE ID
// ==========================================

export function validateReviewId(value, label = "ID") {

    const validType =
        typeof value === "number" ||
        (
            typeof value === "string" &&
            /^\d+$/.test(value.trim())
        );

    const id = Number(value);

    if (
        !validType ||
        !Number.isSafeInteger(id) ||
        id <= 0
    ) {
        throw new Error(`Invalid ${label}.`);
    }

    return id;
}


// ==========================================
// BUILD QUERY PARAMETERS
// ==========================================

export function buildReviewQuery(options = {}) {

    const params = new URLSearchParams();

    if (options.page !== undefined) {

        params.set(
            "page",
            validateReviewId(options.page, "page")
        );
    }

    if (options.pageSize !== undefined) {

        const pageSize = validateReviewId(
            options.pageSize,
            "page size"
        );

        params.set(
            "page_size",
            Math.min(pageSize, 50)
        );
    }

    if (
        options.status &&
        options.status !== "all"
    ) {
        params.set("status", options.status);
    }

    if (
        options.businessId !== undefined &&
        options.businessId !== null &&
        options.businessId !== ""
    ) {

        params.set(
            "business_id",
            validateReviewId(
                options.businessId,
                "business ID"
            )
        );
    }

    const query = params.toString();

    return query ? `?${query}` : "";
}


// ==========================================
// VALIDATE API RESPONSE
// ==========================================

export function validateReviewResponse(response) {

    if (
        !response ||
        response.success !== true
    ) {

        throw new Error(
            response?.message ||
            "Unable to complete the review request."
        );
    }

    return response;
}


// ==========================================
// PUBLIC REVIEW APIs
// ==========================================

export const reviewApi = {

    // ======================================
    // GET PUBLIC BUSINESS REVIEWS
    // ======================================

    async getPublicReviews(
        businessId,
        options = {}
    ) {

        const id = validateReviewId(
            businessId,
            "business ID"
        );

        const query = buildReviewQuery(options);

        const response = await publicRequest(
            `reviews/business/${id}/${query}`,
            options.signal
        );

        return validateReviewResponse(response);
    },


    // ======================================
    // GET BUSINESS RATING SUMMARY
    // ======================================

    async getRatingSummary(
        businessId,
        signal
    ) {

        const id = validateReviewId(
            businessId,
            "business ID"
        );

        const response = await publicRequest(
            `reviews/business/${id}/summary/`,
            signal
        );

        return validateReviewResponse(response);
    },


    // ======================================
    // CREATE CUSTOMER REVIEW
    // ======================================

    async createReview(
        businessId,
        data
    ) {

        const id = validateReviewId(
            businessId,
            "business ID"
        );

        const response = await authenticatedRequest(
            `reviews/business/${id}/create/`,
            {
                method: "POST",
                body: {
                    rating: data.rating,
                    comment: data.comment ?? "",
                },
            }
        );

        return validateReviewResponse(response);
    },


    // ======================================
    // GET MY REVIEWS
    // ======================================

    async getMyReviews(options = {}) {

        const query = buildReviewQuery(options);

        const response = await authenticatedRequest(
            `reviews/my/${query}`,
            {
                method: "GET",
            }
        );

        return validateReviewResponse(response);
    },


    // ======================================
    // GET SINGLE OWN REVIEW
    // ======================================

    async getMyReview(reviewId) {

        const id = validateReviewId(
            reviewId,
            "review ID"
        );

        const response = await authenticatedRequest(
            `reviews/my/${id}/`,
            {
                method: "GET",
            }
        );

        return validateReviewResponse(response);
    },


    // ======================================
    // UPDATE OWN REVIEW
    // ======================================

    async updateReview(reviewId, data) {

        const id = validateReviewId(
            reviewId,
            "review ID"
        );

        const body = {};

        if (data.rating !== undefined) {
            body.rating = data.rating;
        }

        if (data.comment !== undefined) {
            body.comment = data.comment;
        }

        const response = await authenticatedRequest(
            `reviews/my/${id}/`,
            {
                method: "PATCH",
                body,
            }
        );

        return validateReviewResponse(response);
    },


    // ======================================
    // DELETE OWN REVIEW
    // ======================================

    async deleteReview(reviewId) {

        const id = validateReviewId(
            reviewId,
            "review ID"
        );

        const response = await authenticatedRequest(
            `reviews/my/${id}/`,
            {
                method: "DELETE",
            }
        );

        return validateReviewResponse(response);
    },


    // ======================================
    // BUSINESS OWNER - RECEIVED REVIEWS
    // ======================================

    async getOwnerReviews(options = {}) {

        const query = buildReviewQuery(options);

        const response = await authenticatedRequest(
            `reviews/owner/${query}`,
            {
                method: "GET",
            }
        );

        return validateReviewResponse(response);
    },


    // ======================================
    // GET BUSINESS OWNER REPLY
    // ======================================

    async getOwnerReply(reviewId) {

        const id = validateReviewId(
            reviewId,
            "review ID"
        );

        const response = await authenticatedRequest(
            `reviews/owner/${id}/reply/`,
            {
                method: "GET",
            }
        );

        return validateReviewResponse(response);
    },


    // ======================================
    // CREATE BUSINESS OWNER REPLY
    // ======================================

    async createOwnerReply(reviewId, reply) {

        const id = validateReviewId(
            reviewId,
            "review ID"
        );

        const response = await authenticatedRequest(
            `reviews/owner/${id}/reply/`,
            {
                method: "POST",
                body: {
                    reply,
                },
            }
        );

        return validateReviewResponse(response);
    },


    // ======================================
    // UPDATE BUSINESS OWNER REPLY
    // ======================================

    async updateOwnerReply(reviewId, reply) {

        const id = validateReviewId(
            reviewId,
            "review ID"
        );

        const response = await authenticatedRequest(
            `reviews/owner/${id}/reply/`,
            {
                method: "PATCH",
                body: {
                    reply,
                },
            }
        );

        return validateReviewResponse(response);
    },


    // ======================================
    // DELETE BUSINESS OWNER REPLY
    // ======================================

    async deleteOwnerReply(reviewId) {

        const id = validateReviewId(
            reviewId,
            "review ID"
        );

        const response = await authenticatedRequest(
            `reviews/owner/${id}/reply/`,
            {
                method: "DELETE",
            }
        );

        return validateReviewResponse(response);
    },


    // ======================================
    // REPORT INAPPROPRIATE REVIEW
    // ======================================

    async reportReview(reviewId, data) {

        const id = validateReviewId(
            reviewId,
            "review ID"
        );

        const response = await authenticatedRequest(
            `reviews/${id}/report/`,
            {
                method: "POST",
                body: {
                    reason: data.reason,
                    description: data.description ?? "",
                },
            }
        );

        return validateReviewResponse(response);
    },


    // ======================================
    // GET MY SUBMITTED REVIEW REPORTS
    // ======================================

    async getMyReports(options = {}) {

        const query = buildReviewQuery(options);

        const response = await authenticatedRequest(
            `reviews/reports/my/${query}`,
            {
                method: "GET",
            }
        );

        return validateReviewResponse(response);
    },


    // ======================================
    // GET SINGLE REVIEW REPORT
    // ======================================

    async getMyReport(reportId) {

        const id = validateReviewId(
            reportId,
            "report ID"
        );

        const response = await authenticatedRequest(
            `reviews/reports/my/${id}/`,
            {
                method: "GET",
            }
        );

        return validateReviewResponse(response);
    },

};


export default reviewApi;