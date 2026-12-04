import ReviewCard from "./ReviewCard.jsx";

import "../../styles/reviews.css";


export default function ReviewList({
    reviews = [],
    count = 0,
    page = 1,
    next = null,
    previous = null,
    loading = false,
    error = "",
    onRetry,
    onPageChange,
    onReport,
    onEdit,
    onDelete,
    showStatus = false,
    showBusinessName = false,
    busyId = null,
    title = "Customer reviews",
}) {
    const items = Array.isArray(reviews)
        ? reviews
        : [];

    const currentPage = Math.max(
        1,
        Math.floor(Number(page) || 1)
    );

    const totalCount = Math.max(
        0,
        Math.floor(Number(count) || 0)
    );

    return (
        <section
            className="ls-review-list"
            aria-busy={loading}
        >

            {/* LIST HEADER */}

            <div className="ls-review-list-header">

                <div>

                    <h3>{title}</h3>

                    <p>
                        {totalCount.toLocaleString("en-IN")}

                        {" "}

                        {totalCount === 1
                            ? "review"
                            : "reviews"}
                    </p>

                </div>

            </div>


            {/* LOADING STATE */}

            {loading ? (

                <div
                    className="ls-review-list-items"
                    role="status"
                >

                    <span className="ls-review-loading-label">
                        Loading reviews...
                    </span>

                    {[1, 2, 3].map((item) => (

                        <div
                            className="ls-review-card"
                            key={item}
                            aria-hidden="true"
                        >

                            <div className="ls-review-skeleton-header">

                                <div className="ls-rating-skeleton ls-review-skeleton-avatar" />

                                <div className="ls-rating-skeleton ls-review-skeleton-name" />

                            </div>

                            <div className="ls-rating-skeleton ls-review-skeleton-stars" />

                            <div className="ls-rating-skeleton ls-review-skeleton-line" />

                            <div className="ls-rating-skeleton ls-review-skeleton-line ls-review-skeleton-short" />

                        </div>

                    ))}

                </div>

            ) : error ? (

                /* ERROR STATE */

                <div
                    className="ls-review-empty-state"
                    role="alert"
                >

                    <span className="ls-review-empty-symbol">
                        !
                    </span>

                    <h4>Unable to load reviews</h4>

                    <p>
                        {typeof error === "string"
                            ? error
                            : error?.message || "Please try again."}
                    </p>

                    {typeof onRetry === "function" && (

                        <button
                            type="button"
                            className="ls-review-btn ls-review-btn--primary"
                            onClick={onRetry}
                        >
                            Try again
                        </button>

                    )}

                </div>

            ) : items.length === 0 ? (

                /* EMPTY STATE */

                <div className="ls-review-empty-state">

                    <span
                        className="ls-review-empty-symbol"
                        aria-hidden="true"
                    >
                        ☆
                    </span>

                    <h4>No reviews to display</h4>

                    <p>
                        Customer feedback will appear here
                        when it is available.
                    </p>

                </div>

            ) : (

                /* CUSTOMER REVIEW CARDS */

                <div className="ls-review-list-items">

                    {items.map((review) => (

                        <ReviewCard
                            key={review.id}
                            review={review}
                            showStatus={showStatus}
                            showBusinessName={showBusinessName}
                            onReport={onReport}
                            onEdit={onEdit}
                            onDelete={onDelete}
                            busy={busyId !== null}
                        />

                    ))}

                </div>

            )}


            {/* PAGINATION */}

            {!loading &&
                !error &&
                typeof onPageChange === "function" &&
                (next || previous) && (

                    <nav
                        className="ls-review-pagination"
                        aria-label="Review pagination"
                    >

                        <button
                            type="button"
                            className="ls-review-btn ls-review-btn--outline"
                            disabled={
                                !previous ||
                                currentPage <= 1 ||
                                busyId !== null
                            }
                            onClick={() =>
                                onPageChange(currentPage - 1)
                            }
                        >
                            ← Previous
                        </button>

                        <span aria-live="polite">
                            Page {currentPage}
                        </span>

                        <button
                            type="button"
                            className="ls-review-btn ls-review-btn--outline"
                            disabled={
                                !next ||
                                busyId !== null
                            }
                            onClick={() =>
                                onPageChange(currentPage + 1)
                            }
                        >
                            Next →
                        </button>

                    </nav>
                )}

        </section>
    );
}