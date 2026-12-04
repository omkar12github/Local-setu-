import StarRating from "./StarRating.jsx";

import "../../styles/reviews.css";


// ==========================================
// SAFE NUMERIC VALUE
// ==========================================

function safeNumber(value) {

    const number = Number(value);

    return Number.isFinite(number)
        ? Math.max(0, number)
        : 0;
}


// ==========================================
// RATING DESCRIPTION
// ==========================================

function getRatingLabel(rating) {

    if (rating >= 4.8) {
        return "Excellent";
    }

    if (rating >= 4.0) {
        return "Very good";
    }

    if (rating >= 3.0) {
        return "Good";
    }

    if (rating >= 2.0) {
        return "Fair";
    }

    if (rating > 0) {
        return "Poor";
    }

    return "Not rated yet";
}


// ==========================================
// NORMALIZE RATING DISTRIBUTION
// ==========================================

function normalizeDistribution(
    distribution,
    totalReviews
) {

    const source = Array.isArray(distribution)
        ? distribution
        : [];

    return [5, 4, 3, 2, 1].map((rating) => {

        const item = source.find(
            (entry) =>
                Number(entry?.rating) === rating
        );

        const count = Math.floor(
            safeNumber(item?.count)
        );

        const percentage = totalReviews > 0
            ? Math.min(
                100,
                Math.round(
                    (count / totalReviews) * 1000
                ) / 10
            )
            : 0;

        return {
            rating,
            count,
            percentage,
        };

    });
}


// ==========================================
// RATING SUMMARY LOADING STATE
// ==========================================

function RatingSummarySkeleton() {

    return (

        <section
            className="ls-rating-summary"
            aria-busy="true"
            aria-label="Loading rating summary"
        >

            <div className="ls-rating-summary-header">

                <h2>Ratings & Reviews</h2>

                <p>Loading customer ratings...</p>

            </div>

            <div className="ls-rating-summary-grid">

                <div className="ls-rating-overview">

                    <div className="ls-rating-skeleton ls-rating-skeleton-number" />

                    <div className="ls-rating-skeleton ls-rating-skeleton-stars" />

                    <div className="ls-rating-skeleton ls-rating-skeleton-text" />

                </div>

                <div className="ls-rating-distribution">

                    {[5, 4, 3, 2, 1].map((rating) => (

                        <div
                            className="ls-rating-skeleton ls-rating-skeleton-bar"
                            key={rating}
                        />

                    ))}

                </div>

            </div>

        </section>

    );
}


// ==========================================
// MAIN RATING SUMMARY COMPONENT
// ==========================================

export default function RatingSummary({

    summary = null,

    loading = false,

    error = "",

    onRetry,

    className = "",

}) {

    // ======================================
    // LOADING STATE
    // ======================================

    if (loading) {

        return <RatingSummarySkeleton />;

    }


    // ======================================
    // ERROR STATE
    // ======================================

    if (error) {

        return (

            <section
                className="ls-rating-summary"
            >

                <div className="ls-rating-summary-header">

                    <h2>Ratings & Reviews</h2>

                </div>

                <div
                    className="ls-rating-error"
                    role="alert"
                >

                    <span className="ls-rating-error-icon">
                        !
                    </span>

                    <h3>Unable to load ratings</h3>

                    <p>

                        {typeof error === "string"
                            ? error
                            : error?.message ||
                              "Please try again."}

                    </p>

                    {typeof onRetry === "function" && (

                        <button
                            type="button"
                            className="ls-rating-retry"
                            onClick={onRetry}
                        >
                            Try again
                        </button>

                    )}

                </div>

            </section>

        );

    }


    // ======================================
    // DATA NOT LOADED
    // ======================================

    if (!summary) {

        return (

            <section className="ls-rating-summary">

                <div className="ls-rating-summary-header">

                    <h2>Ratings & Reviews</h2>

                    <p>Rating information is unavailable.</p>

                </div>

            </section>

        );

    }


    // ======================================
    // NORMALIZE API DATA
    // ======================================

    const totalReviews = Math.floor(

        safeNumber(summary.total_reviews)

    );

    const averageRating = totalReviews > 0

        ? Math.min(
            5,
            safeNumber(summary.average_rating)
        )

        : 0;

    const distribution = normalizeDistribution(

        summary.distribution,

        totalReviews,

    );

    const ratingLabel = getRatingLabel(
        averageRating
    );


    // ======================================
    // MAIN UI
    // ======================================

    return (

        <section

            className={[
                "ls-rating-summary",
                className,
            ].filter(Boolean).join(" ")}

            aria-label="Business rating summary"

        >

            {/* HEADER */}

            <div className="ls-rating-summary-header">

                <div>

                    <span className="ls-rating-eyebrow">
                        CUSTOMER EXPERIENCE
                    </span>

                    <h2>Ratings & Reviews</h2>

                    <p>
                        Discover what customers say
                        about this business.
                    </p>

                </div>

                <span className="ls-rating-header-icon"
                    aria-hidden="true"
                >
                    ★
                </span>

            </div>


            {/* RATING OVERVIEW */}

            <div className="ls-rating-summary-grid">

                <div className="ls-rating-overview">

                    <div className="ls-rating-average">

                        {totalReviews > 0 ? (

                            <>

                                <strong>
                                    {averageRating.toFixed(1)}
                                </strong>

                                <span>/5</span>

                            </>

                        ) : (

                            <strong>—</strong>

                        )}

                    </div>

                    <StarRating

                        value={averageRating}

                        readOnly

                        size="lg"

                        showValue={false}

                        label={
                            totalReviews > 0
                                ? "Average customer rating"
                                : "No customer ratings yet"
                        }

                    />

                    <h3 className="ls-rating-label">

                        {ratingLabel}

                    </h3>

                    <p className="ls-rating-total">

                        {totalReviews > 0 ? (

                            <>

                                Based on{" "}

                                <strong>

                                    {totalReviews.toLocaleString("en-IN")}

                                </strong>

                                {" "}

                                {totalReviews === 1
                                    ? "review"
                                    : "reviews"}

                            </>

                        ) : (

                            "No approved reviews yet"

                        )}

                    </p>

                </div>


                {/* STAR DISTRIBUTION */}

                <div className="ls-rating-distribution">

                    <h3>Rating breakdown</h3>

                    {distribution.map((item) => (

                        <div

                            className="ls-rating-row"

                            key={item.rating}

                            aria-label={
                                `${item.rating} stars: ` +
                                `${item.count} reviews, ` +
                                `${item.percentage} percent`
                            }

                        >

                            <div className="ls-rating-row-label">

                                <span>{item.rating}</span>

                                <span
                                    className="ls-rating-small-star"
                                    aria-hidden="true"
                                >
                                    ★
                                </span>

                            </div>


                            <div
                                className="ls-rating-track"
                                aria-hidden="true"
                            >

                                <div

                                    className="ls-rating-fill"

                                    style={{
                                        width:
                                            `${item.percentage}%`,
                                    }}

                                />

                            </div>


                            <span className="ls-rating-percentage">

                                {item.percentage}%

                            </span>


                            <span className="ls-rating-count">

                                ({item.count.toLocaleString("en-IN")})

                            </span>

                        </div>

                    ))}

                </div>

            </div>


            {/* EMPTY REVIEW NOTICE */}

            {totalReviews === 0 && (

                <div className="ls-rating-empty">

                    <span
                        className="ls-rating-empty-icon"
                        aria-hidden="true"
                    >
                        ☆
                    </span>

                    <div>

                        <strong>
                            Be the first to review
                        </strong>

                        <p>

                            Share your experience and help
                            others discover local businesses.

                        </p>

                    </div>

                </div>

            )}


            {/* FOOTER */}

            <div className="ls-rating-summary-footer">

                <svg

                    width="20"

                    height="20"

                    viewBox="0 0 24 24"

                    fill="none"

                    stroke="currentColor"

                    strokeWidth="1.7"

                    strokeLinecap="round"

                    strokeLinejoin="round"

                    aria-hidden="true"

                >

                    <path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11z" />

                    <path d="m9 12 2 2 4-4" />

                </svg>

                <span>

                    Ratings are calculated from
                    approved customer reviews.

                </span>

            </div>

        </section>

    );
}