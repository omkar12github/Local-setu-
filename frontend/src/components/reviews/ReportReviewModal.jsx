import { useId, useRef, useState } from "react";

import StarRating from "./StarRating.jsx";
import "../../styles/reviews.css";


export default function ReviewForm({
    initialReview = null,
    onSubmit,
    onCancel,
    disabled = false,
}) {

    const commentId = useId();

    const editing = Boolean(initialReview);

    const [rating, setRating] = useState(
        initialReview?.rating ?? 0
    );

    const [comment, setComment] = useState(
        initialReview?.comment ?? ""
    );

    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState("");
    const [message, setMessage] = useState("");

    const submittingRef = useRef(false);


    async function handleSubmit(event) {

        event.preventDefault();

        if (
            disabled ||
            submittingRef.current ||
            typeof onSubmit !== "function"
        ) {
            return;
        }

        setError("");
        setMessage("");

        if (
            !Number.isInteger(rating) ||
            rating < 1 ||
            rating > 5
        ) {
            setError("Please select a rating from 1 to 5.");
            return;
        }

        if (comment.trim().length > 2000) {
            setError("Review cannot exceed 2000 characters.");
            return;
        }

        submittingRef.current = true;

        setSubmitting(true);

        try {

            const response = await onSubmit({
                rating,
                comment: comment.trim(),
            });

            setMessage(
                response?.message ||
                (
                    editing
                        ? "Review updated successfully."
                        : "Review submitted for approval."
                )
            );

            if (!editing) {
                setRating(0);
                setComment("");
            }

        } catch (err) {

            setError(
                err?.message ||
                "Unable to save your review. Please try again."
            );

        } finally {

            submittingRef.current = false;
            setSubmitting(false);

        }
    }


    return (

        <form
            className="ls-review-form"
            onSubmit={handleSubmit}
            aria-busy={submitting}
        >

            <div className="ls-review-section-heading">

                <span className="ls-review-eyebrow">
                    YOUR EXPERIENCE
                </span>

                <h3>
                    {editing
                        ? "Edit your review"
                        : "Write a review"}
                </h3>

                <p>
                    Share genuine feedback about this business.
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

            {message && (
                <div
                    className="ls-review-alert ls-review-alert--success"
                    role="status"
                >
                    {message}
                </div>
            )}


            <div className="ls-review-field">

                <span className="ls-review-label">
                    Your rating *
                </span>

                <StarRating
                    value={rating}
                    onChange={setRating}
                    disabled={submitting || disabled}
                    size="lg"
                    label="Select your customer rating"
                />

            </div>


            <div className="ls-review-field">

                <label htmlFor={commentId}>
                    Your review (optional)
                </label>

                <textarea
                    id={commentId}
                    value={comment}
                    onChange={(event) =>
                        setComment(event.target.value)
                    }
                    maxLength={2000}
                    rows={5}
                    disabled={submitting || disabled}
                    placeholder="Tell us about your experience..."
                />

                <div className="ls-review-field-footer">

                    <span>
                        Avoid sharing private personal information.
                    </span>

                    <span>
                        {comment.length}/2000
                    </span>

                </div>

            </div>


            <div className="ls-review-notice">

                <span aria-hidden="true">ⓘ</span>

                <p>
                    New and edited reviews require administrator
                    approval before appearing publicly.
                </p>

            </div>


            <div className="ls-review-actions">

                {typeof onCancel === "function" && (

                    <button
                        type="button"
                        className="ls-review-btn ls-review-btn--outline"
                        onClick={onCancel}
                        disabled={submitting}
                    >
                        Cancel
                    </button>

                )}

                <button
                    type="submit"
                    className="ls-review-btn ls-review-btn--primary"
                    disabled={
                        submitting ||
                        disabled ||
                        rating < 1 ||
                        typeof onSubmit !== "function"
                    }
                >

                    {submitting
                        ? "Submitting..."
                        : editing
                            ? "Update review"
                            : "Submit review"}

                </button>

            </div>

        </form>

    );
}