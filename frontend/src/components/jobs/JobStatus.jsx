const STATUS_LABELS = {
  pending: "Pending review",
  approved: "Approved",
  rejected: "Rejected",
  draft: "Draft",
  open: "Open",
  paused: "Paused",
  closed: "Closed",
  expired: "Expired",
  submitted: "Submitted",
  under_review: "Under review",
  shortlisted: "Shortlisted",
  interview: "Interview",
  selected: "Selected",
  withdrawn: "Withdrawn",
  resolved: "Resolved",
  dismissed: "Dismissed",
  active: "Active",
  inactive: "Inactive",
};


export default function JobStatus({ status, label }) {
  const value = String(status || "unknown");

  const safeStatus = Object.hasOwn(
    STATUS_LABELS,
    value
  )
    ? value
    : "unknown";

  return (
    <span className={`ls-ej-status ls-ej-status-${safeStatus}`}>
      <span className="ls-ej-status-dot" aria-hidden="true" />

      {label ||
        STATUS_LABELS[safeStatus] ||
        "Unknown"}
    </span>
  );
}