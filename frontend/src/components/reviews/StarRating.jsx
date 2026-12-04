import { useId, useState } from "react";

import "../../styles/reviews.css";


// ==========================================
// RATING LABELS
// ==========================================

const RATING_LABELS = {
    0: "Select your rating",
    1: "Very poor",
    2: "Poor",
    3: "Average",
    4: "Good",
    5: "Excellent",
};


// ==========================================
// NORMALIZE RATING VALUE
// ==========================================

function normalizeRating(value) {

    const rating = Number(value);

    if (!Number.isFinite(rating)) {
        return 0;
    }

    return Math.min(5, Math.max(0, rating));
}


// ==========================================
// STAR ICON
// ==========================================

function StarIcon({ fill = 0 }) {

    const percentage = Math.min(
        100,
        Math.max(0, fill * 100)
    );

    const starPath =
        "M12 2L15.1 8.3L22 9.3L17 14.2L18.2 21.1L12 17.8L5.8 21.1L7 14.2L2 9.3L8.9 8.3Z";

    return (

        <span
            className="ls-star-icon"
            aria-hidden="true"
        >

            {/* EMPTY STAR */}

            <svg
                className="ls-star-empty"
                viewBox="0 0 24 24"
                fill="currentColor"
            >
                <path d={starPath} />
            </svg>


            {/* FILLED STAR */}

            <span
                className="ls-star-filled"
                style={{
                    width: `${percentage}%`,
                }}
            >

                <svg
                    viewBox="0 0 24 24"
                    fill="currentColor"
                >
                    <path d={starPath} />
                </svg>

            </span>

        </span>
    );
}


// ==========================================
// REUSABLE STAR RATING COMPONENT
// ==========================================

export default function StarRating({

    value = 0,

    onChange,

    readOnly = false,

    disabled = false,

    size = "md",

    showValue = true,

    label = "Business rating",

    className = "",

}) {

    const inputName = useId();

    const [hoverRating, setHoverRating] =
        useState(null);

    const interactive =
        !readOnly &&
        typeof onChange === "function";

    const normalizedRating = normalizeRating(
        value
    );

    const currentRating = interactive
        ? Math.round(normalizedRating)
        : normalizedRating;

    const displayRating =
        interactive &&
        !disabled &&
        hoverRating !== null
            ? hoverRating
            : currentRating;

    const validSize = [
        "sm",
        "md",
        "lg",
    ].includes(size)
        ? size
        : "md";


    // ======================================
    // SELECT RATING
    // ======================================

    function handleRatingChange(rating) {

        if (!interactive || disabled) {
            return;
        }

        if (
            Number.isInteger(rating) &&
            rating >= 1 &&
            rating <= 5
        ) {
            onChange(rating);
        }
    }


    // ======================================
    // RENDER COMPONENT
    // ======================================

    return (

        <div
            className={[
                "ls-star-rating",
                `ls-star-rating--${validSize}`,
                interactive
                    ? "ls-star-rating--interactive"
                    : "ls-star-rating--readonly",
                disabled
                    ? "ls-star-rating--disabled"
                    : "",
                className,
            ].filter(Boolean).join(" ")}
        >

            <div

                className="ls-star-group"

                role={
                    interactive
                        ? "radiogroup"
                        : "img"
                }

                aria-label={
                    interactive
                        ? label
                        : `${label}: ${currentRating.toFixed(1)} out of 5 stars`
                }

                onMouseLeave={() =>
                    setHoverRating(null)
                }

            >

                {[1, 2, 3, 4, 5].map(
                    (star) => {

                        const fill = Math.min(
                            1,
                            Math.max(
                                0,
                                displayRating - star + 1
                            )
                        );

                        if (!interactive) {

                            return (

                                <StarIcon
                                    key={star}
                                    fill={fill}
                                />

                            );
                        }

                        return (

                            <label

                                key={star}

                                className="ls-star-option"

                                onMouseEnter={() => {

                                    if (!disabled) {
                                        setHoverRating(
                                            star
                                        );
                                    }

                                }}

                            >

                                <input

                                    type="radio"

                                    name={inputName}

                                    value={star}

                                    checked={
                                        currentRating === star
                                    }

                                    disabled={disabled}

                                    aria-label={
                                        `${star} out of 5 stars — ${RATING_LABELS[star]}`
                                    }

                                    onChange={() =>
                                        handleRatingChange(
                                            star
                                        )
                                    }

                                    className="ls-star-input"

                                />

                                <StarIcon fill={fill} />

                            </label>
                        );
                    }
                )}

            </div>


            {/* RATING VALUE AND DESCRIPTION */}

            {showValue && (

                <span
                    className="ls-star-value"
                    aria-hidden="true"
                >

                    {interactive ? (

                        <>

                            {displayRating > 0 && (

                                <strong>
                                    {displayRating}/5
                                </strong>

                            )}

                            <span>
                                {RATING_LABELS[displayRating]}
                            </span>

                        </>

                    ) : (

                        <strong>
                            {currentRating.toFixed(1)}
                            <span className="ls-star-max">
                                /5
                            </span>
                        </strong>

                    )}

                </span>
            )}

        </div>
    );
}
