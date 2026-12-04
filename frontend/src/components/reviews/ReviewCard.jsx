import StarRating from "./StarRating.jsx";

import "../../styles/reviews.css";


// ==========================================
// DATE FORMATTER
// ==========================================

export function formatReviewDate(value) {
    if (!value) {
        return "";
    }

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        return "";
    }

    return date.toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
    });
}


// ==========================================
// REVIEW STATUS
// ==========================================

export function ReviewStatus({ status }) {
    const labels = {
        pending: "Pending approval",
        approved: "Approved",
        rejected: "Rejected",
        resolved: "Resolved",
        dismissed: "Dismissed",
    };

    if (!labels[status]) {
        return null;
    }

    return (
        <span
            className={`ls-review-status ls-review-status--${status}`}
        >
            {labels[status]}
        </span>
    );
}


// ==========================================
// REVIEW CARD
// ==========================================

export default function ReviewCard({
    review,
    showStatus = false,
    showBusinessName = false,
    onReport,
    onEdit,
    onDelete,
    busy = false,
}) {
    if (!review) {
        return null;
    }

    const reviewerName =
        review.reviewer_name || "LocalSetu Member";

    const reply = review.owner_reply;

    const reviewDate = formatReviewDate(
        review.created_at
    );

    return (
        <article className="ls-review-card">

            {/* REVIEW HEADER */}

            <div className="ls-review-card-header">

                <div className="ls-review-author">

                    <div
                        className="ls-review-avatar"
                        aria-hidden="true"
                    >
                        {reviewerName.charAt(0).toUpperCase()}
                    </div>

                    <div className="ls-review-author-info">

                        <h4>{reviewerName}</h4>

                        {showBusinessName &&
                            review.business_name && (
                                <span className="ls-review-business-name">
                                    {review.business_name}
                                </span>
                            )}

                        {reviewDate && (
                            <time dateTime={review.created_at}>
                                {reviewDate}
                            </time>
                        )}

                    </div>
                </div>

                {showStatus && (
                    <ReviewStatus status={review.status} />
                )}

            </div>


            {/* CUSTOMER RATING */}

            <StarRating
                value={review.rating}
                readOnly
                size="sm"
                label="Customer rating"
            />


            {/* CUSTOMER COMMENT */}

            <p className="ls-review-comment">
                {review.comment?.trim()
                    ? review.comment
                    : "Rating submitted without a written comment."}
            </p>


            {/* MODERATION FEEDBACK */}

            {showStatus &&
                review.status === "rejected" &&
                review.moderation_note && (

                    <div className="ls-review-alert ls-review-alert--error">

                        <strong>
                            Moderation feedback
                        </strong>

                        <p>
                            {review.moderation_note}
                        </p>

                    </div>
                )}


            {/* BUSINESS AVAILABILITY */}

            {showStatus &&
                review.business_available === false && (

                    <div className="ls-review-notice">

                        <span aria-hidden="true">ⓘ</span>

                        <p>
                            This business is currently unavailable.
                            You can still delete your review.
                        </p>

                    </div>
                )}


            {/* BUSINESS OWNER REPLY */}

            {reply && (

                <div className="ls-review-owner-reply">

                    <div className="ls-review-reply-header">

                        <div className="ls-review-reply-icon">

                            <svg
                                width="19"
                                height="19"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="1.7"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                aria-hidden="true"
                            >
                                <path d="M9 10 4 15l5 5" />

                                <path d="M4 15h11a5 5 0 0 0 0-10h-2" />
                            </svg>

                        </div>

                        <div>

                            <strong>
                                Business owner response
                            </strong>

                            {reply.created_at && (
                                <time dateTime={reply.created_at}>
                                    {formatReviewDate(
                                        reply.created_at
                                    )}
                                </time>
                            )}

                        </div>

                        {showStatus && reply.status && (
                            <ReviewStatus status={reply.status} />
                        )}

                    </div>

                    <p>{reply.reply}</p>

                    {showStatus &&
                        reply.status === "rejected" &&
                        reply.moderation_note && (

                            <div className="ls-review-alert ls-review-alert--error">

                                <strong>
                                    Reply moderation feedback
                                </strong>

                                <p>
                                    {reply.moderation_note}
                                </p>

                            </div>
                        )}

                </div>
            )}


            {/* REVIEW ACTIONS */}

            {(
                typeof onReport === "function" ||
                typeof onEdit === "function" ||
                typeof onDelete === "function"
            ) && (

                <div className="ls-review-card-actions">

                    {typeof onReport === "function" && (

                        <button
                            type="button"
                            className="ls-review-text-btn"
                            onClick={() => onReport(review)}
                            disabled={busy}
                        >
                            ⚑ Report review
                        </button>

                    )}

                    {typeof onEdit === "function" && (

                        <button
                            type="button"
                            className="ls-review-text-btn"
                            onClick={() => onEdit(review)}
                            disabled={
                                busy ||
                                review.business_available === false
                            }
                        >
                            Edit review
                        </button>

                    )}

                    {typeof onDelete === "function" && (

                        <button
                            type="button"
                            className="ls-review-text-btn ls-review-text-btn--danger"
                            onClick={() => onDelete(review)}
                            disabled={busy}
                        >
                            {busy
                                ? "Please wait..."
                                : "Delete review"}
                        </button>

                    )}

                </div>
            )}

        </article>
    );
}