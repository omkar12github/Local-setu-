import "../styles/businessSkeleton.css";

export default function BusinessSkeleton({
  count = 6,
  label = "Loading businesses"
}) {
  return (
    <div
      className="ls-skeleton-section"
      role="status"
      aria-busy="true"
    >
      <span className="ls-skeleton-accessible">
        {label}
      </span>

      <div className="ls-skeleton-toolbar" aria-hidden="true">
        <div className="ls-skeleton-shine ls-sk-heading" />
        <div className="ls-skeleton-shine ls-sk-toggle" />
      </div>

      <div className="ls-skeleton-grid" aria-hidden="true">
        {Array.from({length: count}, (_, index) => (
          <div
            className="ls-skeleton-card"
            key={index}
          >

            <div className="ls-skeleton-shine ls-sk-cover" />

            <div className="ls-sk-body">

              <div className="ls-sk-identity">
                <div className="ls-skeleton-shine ls-sk-logo" />
                <div className="ls-skeleton-shine ls-sk-badge" />
              </div>

              <div className="ls-skeleton-shine ls-sk-category" />

              <div className="ls-skeleton-shine ls-sk-title" />

              <div className="ls-skeleton-shine ls-sk-rating" />

              <div className="ls-skeleton-shine ls-sk-location" />

              <div className="ls-skeleton-shine ls-sk-hours" />

              <div className="ls-sk-actions">
                <div className="ls-skeleton-shine" />
                <div className="ls-skeleton-shine" />
              </div>

              <div className="ls-skeleton-shine ls-sk-footer" />

            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
