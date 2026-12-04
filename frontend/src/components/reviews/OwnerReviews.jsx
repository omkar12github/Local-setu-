 import { useEffect, useRef, useState } from "react";

import { useAuth } from "../../context/AuthContext.jsx";

import reviewApi from "../../services/reviewApi.js";

import ReviewCard from "./ReviewCard.jsx";
import ReportReviewModal from "./ReportReviewModal.jsx";

import "../../styles/reviews.css";


// ==========================================
// OWNER REVIEW STATISTICS
// ==========================================

function OwnerStatistics({ statistics }) {

    const cards = [
        ["Total reviews", "total", "total"],
        ["Replied", "replied", "approved"],
        ["Unanswered", "unanswered", "pending"],
        ["Approved replies", "approved_replies", "approved"],
        ["Pending replies", "pending_replies", "pending"],
        ["Rejected replies", "rejected_replies", "rejected"],
    ];

    return (
        <div className="ls-owner-review-stats">

            {cards.map(([label, key, color]) => (

                <div
                    key={key}
                    className={`ls-my-review-stat ls-my-review-stat--${color}`}
                >

                    <span>{label}</span>

                    <strong>
                        {statistics
                            ? Number(statistics[key] ?? 0)
                                .toLocaleString("en-IN")
                            : "—"}
                    </strong>

                </div>

            ))}

        </div>
    );
}


// ==========================================
// OWNER REPLY FORM
// ==========================================

function OwnerReplyForm({
    review,
    onSave,
    onCancel,
}) {

    const existingReply = review.owner_reply;

    const [reply, setReply] = useState(
        existingReply?.reply ?? ""
    );

    const [submitting, setSubmitting] = useState(false);

    const [error, setError] = useState("");

    const submittingRef = useRef(false);


    async function handleSubmit(event) {

        event.preventDefault();

        if (submittingRef.current) {
            return;
        }

        setError("");

        const text = reply.trim();

        if (!text) {

            setError("Please write your response.");
            return;

        }

        if (text.length > 2000) {

            setError(
                "Reply cannot exceed 2000 characters."
            );

            return;
        }

        submittingRef.current = true;

        setSubmitting(true);

        try {

            await onSave(review, text);

        } catch (err) {

            setError(
                err?.message ||
                "Unable to save your reply."
            );

        } finally {

            submittingRef.current = false;

            setSubmitting(false);

        }
    }


    return (

        <form
            className="ls-owner-reply-form"
            onSubmit={handleSubmit}
            aria-busy={submitting}
        >

            <div>

                <h4>
                    {existingReply
                        ? "Edit your response"
                        : "Respond to this review"}
                </h4>

                <p className="ls-owner-reply-description">
                    Respond professionally to customer feedback.
                </p>

            </div>


            {error && (

                <div
                    className="ls-review-alert ls-review-alert--error"
                    role="alert"
                >

                    {error}

                </div>

            )}


            <div className="ls-review-field">

                <label htmlFor={`owner-reply-${review.id}`}>

                    Your response *

                </label>

                <textarea
                    id={`owner-reply-${review.id}`}
                    value={reply}
                    maxLength={2000}
                    rows={5}
                    disabled={submitting}
                    onChange={(event) =>
                        setReply(event.target.value)
                    }
                    placeholder="Write your response to the customer..."
                />

                <div className="ls-review-field-footer">

                    <span>
                        Avoid sharing private personal information.
                    </span>

                    <span>
                        {reply.length}/2000
                    </span>

                </div>

            </div>


            <div className="ls-review-notice">

                <span aria-hidden="true">ⓘ</span>

                <p>
                    New and changed replies require administrator
                    approval before appearing publicly.
                </p>

            </div>


            <div className="ls-review-actions">

                <button
                    type="button"
                    className="ls-review-btn ls-review-btn--outline"
                    disabled={submitting}
                    onClick={onCancel}
                >

                    Cancel

                </button>

                <button
                    type="submit"
                    className="ls-review-btn ls-review-btn--primary"
                    disabled={
                        submitting ||
                        !reply.trim()
                    }
                >

                    {submitting
                        ? "Submitting..."
                        : existingReply
                            ? "Update reply"
                            : "Submit reply"}

                </button>

            </div>

        </form>

    );
}


// ==========================================
// OWNER REVIEWS SESSION
// ==========================================

function OwnerReviewsSession({
    businesses = [],
}) {

    const [businessId, setBusinessId] = useState("");

    const [page, setPage] = useState(1);

    const [data, setData] = useState(null);

    const [loading, setLoading] = useState(true);

    const [error, setError] = useState("");

    const [message, setMessage] = useState("");

    const [actionError, setActionError] = useState("");

    const [replyTarget, setReplyTarget] = useState(null);

    const [reportTarget, setReportTarget] = useState(null);

    const [busyId, setBusyId] = useState(null);

    const [refreshVersion, setRefreshVersion] = useState(0);

    const activeRef = useRef(true);

    const busyRef = useRef(false);


    const businessOptions = Array.isArray(businesses)

        ? businesses.filter(
            (business) =>
                business?.id &&
                business.status === "approved"
        )

        : [];


    const locked =
        busyId !== null ||
        Boolean(replyTarget) ||
        Boolean(reportTarget);


    // ======================================
    // TRACK COMPONENT LIFECYCLE
    // ======================================

    useEffect(() => {

        activeRef.current = true;

        return () => {

            activeRef.current = false;

        };

    }, []);


    // ======================================
    // LOAD RECEIVED REVIEWS
    // ======================================

    useEffect(() => {

        let cancelled = false;

        async function loadReviews() {

            setLoading(true);
            setError("");

            try {

                const response =
                    await reviewApi.getOwnerReviews({

                        page,

                        pageSize: 10,

                        businessId: businessId || undefined,

                    });

                if (!cancelled) {

                    setData(response);

                }

            } catch (err) {

                if (!cancelled) {

                    setData(null);

                    setError(
                        err?.message ||
                        "Unable to load customer reviews."
                    );

                }

            } finally {

                if (!cancelled) {

                    setLoading(false);

                }

            }
        }

        loadReviews();

        return () => {

            cancelled = true;

        };

    }, [
        businessId,
        page,
        refreshVersion,
    ]);


    // ======================================
    // REFRESH REVIEW INFORMATION
    // ======================================

    function refreshReviews(resetPage = false) {

        if (resetPage) {

            setPage(1);

        }

        setLoading(true);

        setRefreshVersion(
            (version) => version + 1
        );

    }


    // ======================================
    // CHANGE BUSINESS FILTER
    // ======================================

    function handleBusinessChange(event) {

        if (locked || busyRef.current) {
            return;
        }

        setBusinessId(event.target.value);

        setPage(1);

        setData(null);

        setLoading(true);

        setError("");

        setMessage("");

        setActionError("");

    }


    // ======================================
    // CHANGE PAGE
    // ======================================

    function handlePageChange(newPage) {

        if (
            locked ||
            busyRef.current ||
            !Number.isInteger(newPage) ||
            newPage < 1 ||
            newPage === page
        ) {

            return;

        }

        setLoading(true);

        setPage(newPage);

    }


    // ======================================
    // OPEN REPLY FORM
    // ======================================

    function handleOpenReply(review) {

        if (locked || busyRef.current) {
            return;
        }

        setMessage("");

        setActionError("");

        setReplyTarget(review);

    }


    // ======================================
    // CREATE OR UPDATE OWNER REPLY
    // ======================================

    async function handleSaveReply(review, text) {

        if (busyRef.current) {

            throw new Error(
                "Another request is already in progress."
            );

        }

        busyRef.current = true;

        setBusyId(review.id);

        setMessage("");

        setActionError("");

        try {

            const response = review.owner_reply

                ? await reviewApi.updateOwnerReply(
                    review.id,
                    text
                )

                : await reviewApi.createOwnerReply(
                    review.id,
                    text
                );

            if (activeRef.current) {

                setReplyTarget(null);

                setMessage(
                    response.message ||
                    "Your reply has been saved."
                );

                refreshReviews();

            }

            return response;

        } finally {

            busyRef.current = false;

            if (activeRef.current) {

                setBusyId(null);

            }

        }
    }


    // ======================================
    // DELETE OWNER REPLY
    // ======================================

    async function handleDeleteReply(review) {

        if (
            locked ||
            busyRef.current ||
            !review.owner_reply
        ) {

            return;

        }

        const confirmed = window.confirm(
            "Are you sure you want to delete your reply?"
        );

        if (!confirmed) {
            return;
        }

        busyRef.current = true;

        setBusyId(review.id);

        setMessage("");

        setActionError("");

        try {

            const response =
                await reviewApi.deleteOwnerReply(
                    review.id
                );

            if (activeRef.current) {

                setMessage(
                    response.message ||
                    "Your reply has been deleted."
                );

                refreshReviews();

            }

        } catch (err) {

            if (activeRef.current) {

                setActionError(
                    err?.message ||
                    "Unable to delete your reply."
                );

            }

        } finally {

            busyRef.current = false;

            if (activeRef.current) {

                setBusyId(null);

            }

        }
    }


    // ======================================
    // OPEN REVIEW REPORT DIALOG
    // ======================================

    function handleOpenReport(review) {

        if (locked || busyRef.current) {
            return;
        }

        setMessage("");

        setActionError("");

        setReportTarget(review);

    }


    // ======================================
    // SUBMIT REVIEW REPORT
    // ======================================

    async function handleSubmitReport(reviewId, values) {

        if (busyRef.current) {

            throw new Error(
                "Another request is already in progress."
            );

        }

        busyRef.current = true;

        setBusyId(reviewId);

        try {

            const response =
                await reviewApi.reportReview(
                    reviewId,
                    values
                );

            if (activeRef.current) {

                setMessage(
                    response.message ||
                    "Your report has been submitted."
                );

            }

            return response;

        } finally {

            busyRef.current = false;

            if (activeRef.current) {

                setBusyId(null);

            }

        }
    }


    const reviews = Array.isArray(data?.reviews)

        ? data.reviews

        : [];


    // ======================================
    // MAIN DASHBOARD
    // ======================================

    return (

        <section className="ls-my-reviews ls-owner-reviews">

            {/* DASHBOARD HEADER */}

            <div className="ls-my-reviews-header">

                <div>

                    <span className="ls-review-eyebrow">

                        BUSINESS MANAGEMENT

                    </span>

                    <h2>Customer Reviews</h2>

                    <p>

                        Manage customer feedback, respond to
                        reviews and track reply moderation.

                    </p>

                </div>

                <button
                    type="button"
                    className="ls-review-btn ls-review-btn--outline"
                    disabled={loading || locked}
                    onClick={() => refreshReviews(true)}
                >

                    ↻ Refresh

                </button>

            </div>


            {/* BUSINESS FILTER */}

            <div className="ls-owner-review-toolbar">

                <div>

                    <h3>Review management</h3>

                    <p>

                        Select a business to view its customer feedback.

                    </p>

                </div>

                <label className="ls-my-report-filter">

                    <span>Filter by business</span>

                    <select
                        value={businessId}
                        disabled={locked}
                        onChange={handleBusinessChange}
                    >

                        <option value="">

                            All businesses

                        </option>

                        {businessOptions.map((business) => (

                            <option
                                key={business.id}
                                value={business.id}
                            >

                                {business.business_name}

                            </option>

                        ))}

                    </select>

                </label>

            </div>


            {/* REVIEW STATISTICS */}

            <OwnerStatistics
                statistics={data?.statistics}
            />


            {/* SUCCESS NOTIFICATION */}

            {message && (

                <div
                    className="ls-review-alert ls-review-alert--success ls-business-review-message"
                    role="status"
                >

                    <span>{message}</span>

                    <button
                        type="button"
                        aria-label="Dismiss notification"
                        onClick={() => setMessage("")}
                    >

                        ×

                    </button>

                </div>

            )}


            {/* ERROR NOTIFICATION */}

            {actionError && (

                <div
                    className="ls-review-alert ls-review-alert--error"
                    role="alert"
                >

                    {actionError}

                </div>

            )}


            {/* CUSTOMER REVIEWS */}

            <section
                className="ls-owner-review-list"
                aria-busy={loading}
            >

                <div className="ls-review-list-header">

                    <div>

                        <h3>Received reviews</h3>

                        <p>

                            {Number(data?.count ?? 0)
                                .toLocaleString("en-IN")}

                            {" "}customer reviews

                        </p>

                    </div>

                </div>


                {loading ? (

                    <div
                        className="ls-review-empty-state"
                        role="status"
                    >

                        Loading customer reviews...

                    </div>

                ) : error ? (

                    <div
                        className="ls-review-empty-state"
                        role="alert"
                    >

                        <h4>Unable to load reviews</h4>

                        <p>{error}</p>

                        <button
                            type="button"
                            className="ls-review-btn ls-review-btn--primary"
                            onClick={() => refreshReviews(true)}
                        >

                            Try again

                        </button>

                    </div>

                ) : reviews.length === 0 ? (

                    <div className="ls-review-empty-state">

                        <span
                            className="ls-review-empty-symbol"
                            aria-hidden="true"
                        >

                            ☆

                        </span>

                        <h4>No customer reviews yet</h4>

                        <p>

                            Approved customer reviews for your
                            businesses will appear here.

                        </p>

                    </div>

                ) : (

                    <div className="ls-review-list-items">

                        {reviews.map((review) => (

                            <div
                                className="ls-owner-review-item"
                                key={review.id}
                            >

                                <ReviewCard

                                    review={review}

                                    showStatus

                                    showBusinessName

                                    onReport={handleOpenReport}

                                    busy={locked}

                                />


                                {/* REPLY FORM */}

                                {replyTarget?.id === review.id ? (

                                    <OwnerReplyForm

                                        key={`reply-${review.id}`}

                                        review={replyTarget}

                                        onSave={handleSaveReply}

                                        onCancel={() =>
                                            setReplyTarget(null)
                                        }

                                    />

                                ) : (

                                    <div className="ls-owner-review-actions">

                                        {review.owner_reply ? (

                                            <>

                                                <button
                                                    type="button"
                                                    className="ls-review-btn ls-review-btn--outline"
                                                    disabled={locked}
                                                    onClick={() =>
                                                        handleOpenReply(review)
                                                    }
                                                >

                                                    Edit response

                                                </button>

                                                <button
                                                    type="button"
                                                    className="ls-review-btn ls-owner-delete-btn"
                                                    disabled={locked}
                                                    onClick={() =>
                                                        handleDeleteReply(review)
                                                    }
                                                >

                                                    {busyId === review.id
                                                        ? "Please wait..."
                                                        : "Delete reply"}

                                                </button>

                                            </>

                                        ) : (

                                            <button
                                                type="button"
                                                className="ls-review-btn ls-review-btn--primary"
                                                disabled={locked}
                                                onClick={() =>
                                                    handleOpenReply(review)
                                                }
                                            >

                                                Write a response

                                            </button>

                                        )}

                                    </div>

                                )}

                            </div>

                        ))}

                    </div>

                )}


                {/* PAGINATION */}

                {!loading &&
                    !error &&
                    (data?.next || data?.previous) && (

                        <nav
                            className="ls-review-pagination"
                            aria-label="Customer review pagination"
                        >

                            <button
                                type="button"
                                className="ls-review-btn ls-review-btn--outline"
                                disabled={
                                    !data.previous ||
                                    page <= 1 ||
                                    locked
                                }
                                onClick={() =>
                                    handlePageChange(page - 1)
                                }
                            >

                                ← Previous

                            </button>

                            <span>Page {page}</span>

                            <button
                                type="button"
                                className="ls-review-btn ls-review-btn--outline"
                                disabled={
                                    !data.next ||
                                    locked
                                }
                                onClick={() =>
                                    handlePageChange(page + 1)
                                }
                            >

                                Next →

                            </button>

                        </nav>

                    )}

            </section>


            {/* REPORT REVIEW MODAL */}

            {reportTarget && (

                <ReportReviewModal

                    key={reportTarget.id}

                    review={reportTarget}

                    onClose={() => setReportTarget(null)}

                    onSubmit={handleSubmitReport}

                />

            )}

        </section>

    );
}


// ==========================================
// AUTHENTICATION AND ACCOUNT ISOLATION
// ==========================================

export default function OwnerReviews({
    businesses = [],
}) {

    const {
        user,
        loading,
        isAuthenticated,
    } = useAuth();


    if (loading) {

        return (

            <div className="ls-review-empty-state">

                Checking your business account...

            </div>

        );

    }


    if (
        !isAuthenticated ||
        !user ||
        user.role !== "business" ||
        user.is_active === false
    ) {

        return (

            <div className="ls-review-empty-state">

                <h4>Access unavailable</h4>

                <p>

                    Sign in with an active business owner account.

                </p>

            </div>

        );

    }


    return (

        <OwnerReviewsSession

            key={user.id}

            businesses={businesses}

        />

    );

}