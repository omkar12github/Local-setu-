import "../styles/businessRatings.css";

export default function BusinessRating({
  average,
  count
}) {
  const total = Number(count);
  const value = Number(average);

  if (
    !Number.isFinite(total) ||
    total <= 0 ||
    !Number.isFinite(value) ||
    value < 1 ||
    value > 5
  ) {
    return (
      <div className="ls-rating-empty">
        <span aria-hidden="true">&#9734;</span>
        No reviews yet
      </div>
    );
  }

  const score = Math.min(5, Math.max(0, value));

  return (
    <div
      className="ls-rating"
      role="img"
      aria-label={`${score.toFixed(1)} out of 5, ${total} reviews`}
    >
      <span className="ls-rating-score">
        {score.toFixed(1)}
      </span>

      <span className="ls-rating-stars" aria-hidden="true">
        {[0, 1, 2, 3, 4].map(index => {
          const fill = Math.min(
            100,
            Math.max(0, (score - index) * 100)
          );

          return (
            <span
              className="ls-rating-star"
              key={index}
            >
              <span>&#9733;</span>

              <span
                className="ls-rating-fill"
                style={{ width: `${fill}%` }}
              >
                &#9733;
              </span>
            </span>
          );
        })}
      </span>

      <span className="ls-rating-count">
        ({total.toLocaleString("en-IN")}{" "}
        {total === 1 ? "review" : "reviews"})
      </span>
    </div>
  );
}
