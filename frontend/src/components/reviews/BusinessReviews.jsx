import {
    useEffect,
    useRef,
    useState,
} from "react";

import { Link } from "react-router-dom";

import { useAuth } from "../../context/AuthContext.jsx";

import reviewApi from "../../services/reviewApi.js";

import RatingSummary from "./RatingSummary.jsx";
import ReviewForm from "./ReviewForm.jsx";
import ReviewCard from "./ReviewCard.jsx";
import ReviewList from "./ReviewList.jsx";
import ReportReviewModal from "./ReportReviewModal.jsx";

import "../../styles/reviews.css";
import "../../styles/premiumReviews.css";


// ==========================================
// ERROR MESSAGE HELPER
// ==========================================

function getErrorMessage(error) {

    return (
        error?.message ||
        "Something went wrong. Please try again."
    );
}


// ==========================================
// FIND CURRENT USER'S REVIEW
// ==========================================

async function findOwnReview(businessId, isCancelled) {

    let page = 1;

    while (!isCancelled()) {

        const response = await reviewApi.getMyReviews({
            page,
            pageSize: 50,
        });

        if (isCancelled()) {
            return null;
        }

        const reviews = Array.isArray(response.reviews)
            ? response.reviews
            : [];

        const existingReview = reviews.find(
            (review) =>
                String(review.business_id) ===
                String(businessId)
        );

        if (existingReview) {
            return existingReview;
        }

        if (!response.next || reviews.length === 0) {
            return null;
        }

        page += 1;
    }

    return null;
}


// ==========================================
// BUSINESS REVIEWS SESSION
// ==========================================

function BusinessReviewSession({

    businessId,

    authLoading,

    isAuthenticated,

    user,

}) {

    const activeAccount = Boolean(
        isAuthenticated &&
        user &&
        user.is_active !== false
    );

    const canReview =
        activeAccount &&
        user.role === "user";

    const canReport =
        activeAccount &&
        ["user", "business"].includes(user.role);


    // ======================================
    // COMPONENT STATE
    // ======================================

    const [summary, setSummary] = useState(null);

    const [summaryLoading, setSummaryLoading] =
        useState(true);

    const [summaryError, setSummaryError] =
        useState("");

    const [reviews, setReviews] = useState([]);

    const [reviewsLoading, setReviewsLoading] =
        useState(true);

    const [reviewsError, setReviewsError] =
        useState("");

    const [count, setCount] = useState(0);

    const [page, setPage] = useState(1);

    const [next, setNext] = useState(null);

    const [previous, setPrevious] = useState(null);

    const [ownReview, setOwnReview] = useState(null);

    const [ownLoading, setOwnLoading] =
        useState(canReview);

    const [ownError, setOwnError] = useState("");

    const [editing, setEditing] = useState(false);

    const [deleting, setDeleting] = useState(false);

    const [reportTarget, setReportTarget] =
        useState(null);

    const [message, setMessage] = useState("");

    const [actionError, setActionError] =
        useState("");

    const [refreshVersion, setRefreshVersion] =
        useState(0);

    const [ownVersion, setOwnVersion] =
        useState(0);

    const activeRef = useRef(true);

    const deletingRef = useRef(false);


    // ======================================
    // TRACK ACTIVE COMPONENT
    // ======================================

    useEffect(() => {

        activeRef.current = true;

        return () => {

            activeRef.current = false;

        };

    }, []);


    // ======================================
    // LOAD PUBLIC RATING SUMMARY
    // ======================================

    useEffect(() => {

        const controller = new AbortController();

        let cancelled = false;

        async function loadSummary() {

            setSummaryLoading(true);
            setSummaryError("");

            try {

                const response =
                    await reviewApi.getRatingSummary(
                        businessId,
                        controller.signal
                    );

                if (!cancelled) {

                    setSummary(response.summary);

                }

            } catch (error) {

                if (!cancelled) {

                    setSummary(null);

                    setSummaryError(
                        getErrorMessage(error)
                    );

                }

            } finally {

                if (!cancelled) {

                    setSummaryLoading(false);

                }

            }

        }

        loadSummary();

        return () => {

            cancelled = true;

            controller.abort();

        };

    }, [businessId, refreshVersion]);


    // ======================================
    // LOAD PUBLIC CUSTOMER REVIEWS
    // ======================================

    useEffect(() => {

        const controller = new AbortController();

        let cancelled = false;

        async function loadReviews() {

            setReviewsLoading(true);
            setReviewsError("");

            try {

                const response =
                    await reviewApi.getPublicReviews(
                        businessId,
                        {
                            page,
                            pageSize: 10,
                            signal: controller.signal,
                        }
                    );

                if (cancelled) {
                    return;
                }

                setReviews(
                    Array.isArray(response.reviews)
                        ? response.reviews
                        : []
                );

                setCount(response.count ?? 0);

                setNext(response.next ?? null);

                setPrevious(response.previous ?? null);

            } catch (error) {

                if (!cancelled) {

                    setReviews([]);

                    setCount(0);

                    setNext(null);

                    setPrevious(null);

                    setReviewsError(
                        getErrorMessage(error)
                    );

                }

            } finally {

                if (!cancelled) {

                    setReviewsLoading(false);

                }

            }

        }

        loadReviews();

        return () => {

            cancelled = true;

            controller.abort();

        };

    }, [businessId, page, refreshVersion]);


    // ======================================
    // LOAD CURRENT USER'S EXISTING REVIEW
    // ======================================

    useEffect(() => {

        let cancelled = false;

        if (!canReview) {

            setOwnReview(null);

            setOwnLoading(false);

            setOwnError("");

            return;

        }

        async function loadOwnReview() {

            setOwnLoading(true);

            setOwnError("");

            try {

                const result = await findOwnReview(
                    businessId,
                    () => cancelled
                );

                if (!cancelled) {

                    setOwnReview(result);

                }

            } catch (error) {

                if (!cancelled) {

                    setOwnReview(null);

                    setOwnError(
                        getErrorMessage(error)
                    );

                }

            } finally {

                if (!cancelled) {

                    setOwnLoading(false);

                }

            }

        }

        loadOwnReview();

        return () => {

            cancelled = true;

        };

    }, [businessId, canReview, ownVersion]);


    // ======================================
    // REFRESH PUBLIC REVIEW INFORMATION
    // ======================================

    function refreshReviews(resetPage = false) {

        if (resetPage) {
            setPage(1);
        }

        setRefreshVersion(
            (previousVersion) => previousVersion + 1
        );

    }


    // ======================================
    // CREATE OR UPDATE CUSTOMER REVIEW
    // ======================================

    async function handleSaveReview(data) {

        if (!canReview || ownLoading || ownError) {

            throw new Error(
                "Review submission is currently unavailable."
            );

        }

        setMessage("");

        setActionError("");

        const response = ownReview

            ? await reviewApi.updateReview(
                ownReview.id,
                data
            )

            : await reviewApi.createReview(
                businessId,
                data
            );

        if (!activeRef.current) {
            return response;
        }

        setOwnReview(response.review);

        setEditing(false);

        setMessage(
            response.message ||
            "Your review has been saved."
        );

        refreshReviews(true);

        return response;

    }


    // ======================================
    // DELETE CURRENT USER'S REVIEW
    // ======================================

    async function handleDeleteReview() {

        if (
            !canReview ||
            !ownReview ||
            deletingRef.current
        ) {
            return;
        }

        const confirmed = window.confirm(
            "Delete your review? The associated owner " +
            "reply and reports will also be removed."
        );

        if (!confirmed) {
            return;
        }

        deletingRef.current = true;

        setDeleting(true);

        setMessage("");

        setActionError("");

        try {

            const response =
                await reviewApi.deleteReview(
                    ownReview.id
                );

            if (!activeRef.current) {
                return;
            }

            setOwnReview(null);

            setEditing(false);

            setMessage(
                response.message ||
                "Your review has been deleted."
            );

            refreshReviews(true);

        } catch (error) {

            if (activeRef.current) {

                setActionError(
                    getErrorMessage(error)
                );

            }

        } finally {

            deletingRef.current = false;

            if (activeRef.current) {

                setDeleting(false);

            }

        }

    }


    // ======================================
    // OPEN REPORT REVIEW DIALOG
    // ======================================

    function handleOpenReport(review) {

        if (!canReport) {
            return;
        }

        setMessage("");

        setActionError("");

        if (
            ownReview &&
            String(ownReview.id) === String(review.id)
        ) {

            setActionError(
                "You cannot report your own review."
            );

            return;

        }

        setReportTarget(review);

    }


    // ======================================
    // SUBMIT REVIEW REPORT
    // ======================================

    async function handleSubmitReport(
        reviewId,
        data
    ) {

        if (!canReport) {

            throw new Error(
                "You must be signed in to report a review."
            );

        }

        const response = await reviewApi.reportReview(
            reviewId,
            data
        );

        if (activeRef.current) {

            setMessage(
                response.message ||
                "Your report has been submitted."
            );

        }

        return response;

    }


    // ======================================
    // REVIEW PAGE NAVIGATION
    // ======================================

    function handlePageChange(newPage) {

        if (
            Number.isInteger(newPage) &&
            newPage >= 1 &&
            newPage !== page
        ) {

            setPage(newPage);

        }

    }


    // ======================================
    // MAIN COMPONENT UI
    // ======================================

    return (

        <section

            className="ls-business-reviews"

            id="business-reviews"

            aria-label="Business ratings and reviews"

        >

            {/* LIVE RATING SUMMARY */}

            <RatingSummary

                summary={summary}

                loading={summaryLoading}

                error={summaryError}

                onRetry={() => refreshReviews()}

            />


            {/* SUCCESS MESSAGE */}

            {message && (

                <div
                    className="ls-review-alert ls-review-alert--success ls-business-review-message"
                    role="status"
                >

                    <span>{message}</span>

                    <button
                        type="button"
                        onClick={() => setMessage("")}
                        aria-label="Dismiss success message"
                    >
                        ×
                    </button>

                </div>

            )}


            {/* ERROR MESSAGE */}

            {actionError && (

                <div
                    className="ls-review-alert ls-review-alert--error ls-business-review-message"
                    role="alert"
                >

                    <span>{actionError}</span>

                    <button
                        type="button"
                        onClick={() => setActionError("")}
                        aria-label="Dismiss error message"
                    >
                        ×
                    </button>

                </div>

            )}


            {/* REVIEW SUBMISSION SECTION */}

            {authLoading ? (

                <div className="ls-business-review-access">

                    <p>Checking your account...</p>

                </div>

            ) : !isAuthenticated ? (

                /* GUEST LOGIN NOTICE */

                <div className="ls-business-review-access">

                    <div>

                        <span className="ls-review-eyebrow">

                            JOIN THE COMMUNITY

                        </span>

                        <h3>Share your experience</h3>

                        <p>

                            Sign in with your individual
                            LocalSetu account to write
                            a customer review.

                        </p>

                    </div>

                    <Link

                        to="/login"

                        className="ls-review-btn ls-review-btn--primary"

                    >

                        Sign in to review

                    </Link>

                </div>

            ) : !canReview ? (

                /* NON-INDIVIDUAL ACCOUNT */

                <div className="ls-business-review-access">

                    <div>

                        <h3>Customer reviews</h3>

                        <p>

                            Only active individual accounts
                            can submit customer reviews.

                        </p>

                    </div>

                </div>

            ) : ownLoading ? (

                <div className="ls-business-review-access">

                    <p>Checking your existing review...</p>

                </div>

            ) : ownError ? (

                <div className="ls-business-review-access">

                    <div>

                        <h3>Unable to load your review</h3>

                        <p>{ownError}</p>

                    </div>

                    <button
                        type="button"
                        className="ls-review-btn ls-review-btn--outline"
                        onClick={() =>
                            setOwnVersion(
                                (version) => version + 1
                            )
                        }
                    >

                        Try again

                    </button>

                </div>

            ) : ownReview ? (

                /* EXISTING USER REVIEW */

                <div className="ls-business-own-review">

                    <div className="ls-business-own-heading">

                        <span className="ls-review-eyebrow">

                            YOUR FEEDBACK

                        </span>

                        <h3>Your review</h3>

                        <p>

                            Manage the feedback you have
                            submitted for this business.

                        </p>

                    </div>

                    {editing ? (

                        <ReviewForm

                            key={`edit-${ownReview.id}-${ownReview.updated_at}`}

                            initialReview={ownReview}

                            onSubmit={handleSaveReview}

                            onCancel={() => setEditing(false)}

                        />

                    ) : (

                        <>

                            <ReviewCard

                                review={ownReview}

                                showStatus

                                onEdit={() => {

                                    setMessage("");

                                    setActionError("");

                                    setEditing(true);

                                }}

                                onDelete={handleDeleteReview}

                                busy={deleting}

                            />

                            {ownReview.status === "pending" && (

                                <div className="ls-review-notice">

                                    <span aria-hidden="true">ⓘ</span>

                                    <p>

                                        Your review is waiting
                                        for administrator approval.

                                    </p>

                                </div>

                            )}

                        </>

                    )}

                </div>

            ) : (

                /* CREATE NEW REVIEW */

                <ReviewForm

                    key={`new-${businessId}`}

                    onSubmit={handleSaveReview}

                />

            )}


            {/* PUBLIC CUSTOMER REVIEW LIST */}

            <ReviewList

                reviews={reviews}

                count={count}

                page={page}

                next={next}

                previous={previous}

                loading={reviewsLoading}

                error={reviewsError}

                onRetry={() => refreshReviews(true)}

                onPageChange={handlePageChange}

                onReport={
                    canReport
                        ? handleOpenReport
                        : undefined
                }

                title="Customer reviews"

            />


            {/* REPORT MODAL */}

            {reportTarget && canReport && (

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
// ACCOUNT AND BUSINESS ISOLATION WRAPPER
// ==========================================

export default function BusinessReviews({
    businessId,
}) {

    const {

        user,

        loading,

        isAuthenticated,

    } = useAuth();

    const id = Number(businessId);

    if (
        !Number.isSafeInteger(id) ||
        id <= 0
    ) {
        return null;
    }

    const accountKey = loading

        ? "loading"

        : isAuthenticated && user

            ? `${user.id}-${user.role}-${user.is_active}`

            : "guest";

    return (

        <BusinessReviewSession

            key={`${id}-${accountKey}`}

            businessId={id}

            authLoading={loading}

            isAuthenticated={isAuthenticated}

            user={user}

        />

    );

}
