import { useEffect, useRef, useState } from "react";

import { useAuth } from "../../context/AuthContext.jsx";
import adminReviewApi from "../../services/adminReviewApi.js";

import "../../styles/adminReviews.css";

const TABS = [
  { id: "reviews", label: "Customer Reviews" },
  { id: "replies", label: "Owner Replies" },
  { id: "reports", label: "Reported Reviews" },
];

const MODERATION_STATUSES = [
  "pending",
  "approved",
  "rejected",
];

const REPORT_STATUSES = [
  "pending",
  "resolved",
  "dismissed",
];

function formatDate(value) {
  if (!value) return "—";

  const date = new Date(value);

  return Number.isNaN(date.getTime())
    ? "—"
    : date.toLocaleString("en-IN");
}

function StatusBadge({ status }) {
  return (
    <span className={`ar-status ar-status--${status}`}>
      {status || "Unknown"}
    </span>
  );
}

// ==========================================
// STATISTICS
// ==========================================

function ReviewStatistics({ statistics }) {
  const cards = [
    {
      label: "Total Reviews",
      value: statistics?.reviews?.total,
      icon: "★",
      type: "green",
    },
    {
      label: "Pending Reviews",
      value: statistics?.reviews?.pending,
      icon: "◷",
      type: "gold",
    },
    {
      label: "Approved Reviews",
      value: statistics?.reviews?.approved,
      icon: "✓",
      type: "green",
    },
    {
      label: "Rejected Reviews",
      value: statistics?.reviews?.rejected,
      icon: "×",
      type: "red",
    },
    {
      label: "Pending Replies",
      value: statistics?.replies?.pending,
      icon: "↩",
      type: "gold",
    },
    {
      label: "Pending Reports",
      value: statistics?.reports?.pending,
      icon: "⚑",
      type: "red",
    },
  ];

  return (
    <div className="ar-stat-grid">
      {cards.map((item) => (
        <article
          key={item.label}
          className={`ar-stat-card ar-stat-card--${item.type}`}
        >
          <span className="ar-stat-icon">
            {item.icon}
          </span>

          <p>{item.label}</p>

          <strong>
            {item.value == null
              ? "—"
              : Number(item.value).toLocaleString("en-IN")}
          </strong>
        </article>
      ))}
    </div>
  );
}

// ==========================================
// REVIEW MODERATION FORM
// ==========================================

function ModerationForm({
  record,
  type,
  onSubmit,
  onCancel,
}) {
  const isReport = type === "reports";

  const [status, setStatus] = useState(
    isReport ? "resolved" : record.status
  );

  const [note, setNote] = useState(
    isReport ? "" : record.moderation_note || ""
  );

  const [rejectReview, setRejectReview] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const savingRef = useRef(false);

  async function handleSubmit(event) {
    event.preventDefault();

    if (savingRef.current) return;

    setError("");

    const cleanNote = note.trim();

    if (
      (isReport || status === "rejected") &&
      !cleanNote
    ) {
      setError("Please provide a reason for this decision.");
      return;
    }

    if (cleanNote.length > 1000) {
      setError("The moderation note cannot exceed 1000 characters.");
      return;
    }

    if (
      isReport &&
      (!record.updated_at || !record.review?.updated_at)
    ) {
      setError("Record information is incomplete. Refresh and try again.");
      return;
    }

    if (!isReport && !record.updated_at) {
      setError("Refresh the record before moderating.");
      return;
    }

    const payload = isReport
      ? {
          status,
          resolution_note: cleanNote,
          reject_review:
            status === "resolved" && rejectReview,
          expected_updated_at: record.updated_at,
          review_updated_at: record.review.updated_at,
        }
      : {
          status,
          moderation_note: cleanNote,
          expected_updated_at: record.updated_at,
        };

    savingRef.current = true;
    setSaving(true);

    try {
      await onSubmit(record.id, payload);
    } catch (err) {
      setError(
        err?.message ||
        "Unable to save the moderation decision."
      );
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  }

  return (
    <form
      className="ar-moderation-form"
      onSubmit={handleSubmit}
      aria-busy={saving}
    >
      <h3>
        {isReport ? "Resolve Report" : "Moderation Decision"}
      </h3>

      {error && (
        <div className="ar-alert ar-alert--error" role="alert">
          {error}
        </div>
      )}

      <label className="ar-field">
        <span>Decision</span>

        <select
          value={status}
          disabled={saving}
          onChange={(event) => {
            setStatus(event.target.value);

            if (event.target.value === "dismissed") {
              setRejectReview(false);
            }
          }}
        >
          {isReport ? (
            <>
              <option value="resolved">Resolve report</option>
              <option value="dismissed">Dismiss report</option>
            </>
          ) : (
            <>
              <option value="pending">Keep pending</option>
              <option value="approved">Approve</option>
              <option value="rejected">Reject</option>
            </>
          )}
        </select>
      </label>

      <label className="ar-field">
        <span>
          {isReport ? "Resolution reason" : "Moderation note"}
          {(isReport || status === "rejected") && " *"}
        </span>

        <textarea
          value={note}
          rows={4}
          maxLength={1000}
          disabled={saving}
          required={isReport || status === "rejected"}
          placeholder="Explain the moderation decision..."
          onChange={(event) => setNote(event.target.value)}
        />

        <small>{note.length}/1000 characters</small>
      </label>

      {isReport && status === "resolved" && (
        <label className="ar-check-field">
          <input
            type="checkbox"
            checked={rejectReview}
            disabled={saving}
            onChange={(event) =>
              setRejectReview(event.target.checked)
            }
          />

          <span>
            Also reject the reported customer review
            and remove it from public visibility.
          </span>
        </label>
      )}

      <div className="ar-notice">
        Moderate reviews based on policy violations,
        not simply because a customer gave a low rating
        or expressed dissatisfaction.
      </div>

      <div className="ar-actions">
        <button
          type="button"
          className="ar-btn ar-btn--outline"
          onClick={onCancel}
          disabled={saving}
        >
          Cancel
        </button>

        <button
          type="submit"
          className={
            status === "rejected" || rejectReview
              ? "ar-btn ar-btn--danger"
              : "ar-btn ar-btn--primary"
          }
          disabled={saving}
        >
          {saving ? "Saving..." : "Save Decision"}
        </button>
      </div>
    </form>
  );
}

// ==========================================
// CUSTOMER REVIEW CARD
// ==========================================

function CustomerReviewContent({ record }) {
  const rating = Math.max(
    0,
    Math.min(5, Math.round(Number(record.rating) || 0))
  );

  return (
    <>
      <div className="ar-record-title">
        <div>
          <h3>{record.business_name}</h3>
          <p>
            Review #{record.id} · User #{record.user_id}
          </p>
        </div>

        <StatusBadge status={record.status} />
      </div>

      <div
        className="ar-stars"
        aria-label={`${rating} out of 5 stars`}
      >
        {"★".repeat(rating)}
        {"☆".repeat(5 - rating)}

        <span>{rating}/5</span>
      </div>

      <div className="ar-comment">
        {record.comment || "Rating submitted without a comment."}
      </div>

      {record.reviewer_active === false && (
        <div className="ar-notice">
          This reviewer account is inactive.
        </div>
      )}

      {record.moderation_note && (
        <div className="ar-note">
          <strong>Moderation note</strong>
          <p>{record.moderation_note}</p>
        </div>
      )}

      <div className="ar-record-meta">
        Submitted: {formatDate(record.created_at)}
      </div>
    </>
  );
}

// ==========================================
// BUSINESS OWNER REPLY CARD
// ==========================================

function OwnerReplyContent({ record }) {
  return (
    <>
      <div className="ar-record-title">
        <div>
          <h3>{record.business_name}</h3>
          <p>
            Reply #{record.id} · Owner #{record.owner_id}
          </p>
        </div>

        <StatusBadge status={record.status} />
      </div>

      <div className="ar-context">
        <strong>Original customer review</strong>

        <p>
          {record.review_comment || "No review comment."}
        </p>

        <small>Review #{record.review_id}</small>

        <StatusBadge status={record.review_status} />
      </div>

      <div className="ar-reply">
        <strong>Business owner response</strong>
        <p>{record.reply}</p>
      </div>

      {record.moderation_note && (
        <div className="ar-note">
          <strong>Moderation note</strong>
          <p>{record.moderation_note}</p>
        </div>
      )}

      <div className="ar-record-meta">
        Submitted: {formatDate(record.created_at)}
      </div>
    </>
  );
}

// ==========================================
// REPORTED REVIEW CARD
// ==========================================

function ReportContent({ record }) {
  return (
    <>
      <div className="ar-record-title">
        <div>
          <h3>
            {record.review?.business_name || "Reported review"}
          </h3>

          <p>
            Report #{record.id} · Reporter #{record.reporter_id}
          </p>
        </div>

        <StatusBadge status={record.status} />
      </div>

      <div className="ar-report-reason">
        <strong>Report reason</strong>

        <p>{record.reason_label || record.reason}</p>
      </div>

      {record.description && (
        <div className="ar-comment">
          {record.description}
        </div>
      )}

      {record.review && (
        <div className="ar-context">
          <strong>Reported customer review</strong>

          <p>{record.review.comment || "No review comment."}</p>

          <small>
            Review #{record.review.id} · {record.review.rating}/5 stars
          </small>

          <StatusBadge status={record.review.status} />
        </div>
      )}

      {record.resolution_note && (
        <div className="ar-note">
          <strong>Resolution</strong>
          <p>{record.resolution_note}</p>
        </div>
      )}

      <div className="ar-record-meta">
        Reported: {formatDate(record.created_at)}
      </div>

      {record.resolved_at && (
        <div className="ar-record-meta">
          Resolved: {formatDate(record.resolved_at)}
        </div>
      )}
    </>
  );
}

// ==========================================
// ADMIN REVIEW MANAGEMENT SESSION
// ==========================================

function AdminReviewsSession() {
  const [tab, setTab] = useState("reviews");
  const [status, setStatus] = useState("all");
  const [page, setPage] = useState(1);

  const [data, setData] = useState(null);
  const [statistics, setStatistics] = useState(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const [editing, setEditing] = useState(null);
  const [busy, setBusy] = useState(false);
  const [revision, setRevision] = useState(0);

  const activeRef = useRef(true);
  const busyRef = useRef(false);

  useEffect(() => {
    activeRef.current = true;

    return () => {
      activeRef.current = false;
    };
  }, []);

  // ========================================
  // LOAD REVIEWS, REPLIES AND REPORTS
  // ========================================

  useEffect(() => {
    let cancelled = false;

    async function loadRecords() {
      setLoading(true);
      setError("");

      const options = {
        page,
        pageSize: 10,
        status: status === "all" ? undefined : status,
      };

      try {
        const listRequest =
          tab === "reviews"
            ? adminReviewApi.getReviews(options)
            : tab === "replies"
              ? adminReviewApi.getReplies(options)
              : adminReviewApi.getReports(options);

        const [statsResponse, listResponse] =
          await Promise.all([
            adminReviewApi.getStatistics(),
            listRequest,
          ]);

        if (!cancelled) {
          setStatistics(statsResponse.statistics);
          setData(listResponse);
        }
      } catch (err) {
        if (!cancelled) {
          setData(null);
          setStatistics(null);

          setError(
            err?.message ||
            "Unable to load review moderation records."
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadRecords();

    return () => {
      cancelled = true;
    };
  }, [tab, status, page, revision]);

  function refresh(resetPage = false) {
    if (busyRef.current) return;

    setEditing(null);
    setLoading(true);

    if (resetPage) {
      setPage(1);
    }

    setRevision((value) => value + 1);
  }

  function changeTab(nextTab) {
    if (busyRef.current || nextTab === tab) return;

    setEditing(null);
    setMessage("");
    setError("");
    setData(null);
    setLoading(true);
    setStatus("all");
    setPage(1);
    setTab(nextTab);
  }

  function changeStatus(nextStatus) {
    if (busyRef.current || nextStatus === status) return;

    setEditing(null);
    setMessage("");
    setError("");
    setData(null);
    setLoading(true);
    setPage(1);
    setStatus(nextStatus);
  }

  function changePage(nextPage) {
    if (
      busyRef.current ||
      editing ||
      nextPage < 1 ||
      nextPage === page
    ) {
      return;
    }

    setLoading(true);
    setPage(nextPage);
  }

  // ========================================
  // SAVE MODERATION DECISION
  // ========================================

  async function handleModeration(recordId, payload) {
    if (busyRef.current) {
      throw new Error("Another moderation request is in progress.");
    }

    busyRef.current = true;
    setBusy(true);
    setMessage("");

    try {
      let response;

      if (tab === "reviews") {
        response = await adminReviewApi.moderateReview(
          recordId,
          payload
        );
      } else if (tab === "replies") {
        response = await adminReviewApi.moderateReply(
          recordId,
          payload
        );
      } else {
        response = await adminReviewApi.resolveReport(
          recordId,
          payload
        );
      }

      if (activeRef.current) {
        setEditing(null);

        setMessage(
          response.message ||
          "Moderation decision saved successfully."
        );

        setPage(1);
        setLoading(true);
        setRevision((value) => value + 1);
      }

      return response;
    } finally {
      busyRef.current = false;

      if (activeRef.current) {
        setBusy(false);
      }
    }
  }

  const records = Array.isArray(data?.[tab])
    ? data[tab]
    : [];

  const availableStatuses =
    tab === "reports"
      ? REPORT_STATUSES
      : MODERATION_STATUSES;

  const locked = busy || Boolean(editing);

  // ========================================
  // MAIN ADMIN INTERFACE
  // ========================================

  return (
    <section className="ar-dashboard">
      <header className="ar-header">
        <div>
          <span className="ar-eyebrow">
            ADMINISTRATION
          </span>

          <h2>Ratings & Reviews</h2>

          <p>
            Manage customer feedback, business responses
            and reported content.
          </p>
        </div>

        <button
          type="button"
          className="ar-btn ar-btn--outline"
          disabled={loading || locked}
          onClick={() => refresh(true)}
        >
          ↻ Refresh
        </button>
      </header>

      <ReviewStatistics statistics={statistics} />

      {message && (
        <div className="ar-alert ar-alert--success" role="status">
          <span>{message}</span>

          <button
            type="button"
            aria-label="Dismiss message"
            onClick={() => setMessage("")}
          >
            ×
          </button>
        </div>
      )}

      <div className="ar-management-panel">
        {/* MODERATION TABS */}

        <div className="ar-tabs">
          {TABS.map((item) => (
            <button
              type="button"
              key={item.id}
              className={`ar-tab ${
                tab === item.id ? "active" : ""
              }`}
              aria-pressed={tab === item.id}
              disabled={locked}
              onClick={() => changeTab(item.id)}
            >
              {item.label}
            </button>
          ))}
        </div>

        {/* STATUS FILTER */}

        <div className="ar-toolbar">
          <div>
            <h3>
              {TABS.find((item) => item.id === tab)?.label}
            </h3>

            <p>
              {loading
                ? "Loading records..."
                : error
                  ? "Records unavailable"
                  : `${data?.count ?? 0} records found`}
            </p>
          </div>

          <label className="ar-field ar-filter">
            <span>Filter status</span>

            <select
              value={status}
              disabled={locked}
              onChange={(event) =>
                changeStatus(event.target.value)
              }
            >
              <option value="all">All statuses</option>

              {availableStatuses.map((item) => (
                <option key={item} value={item}>
                  {item.charAt(0).toUpperCase() + item.slice(1)}
                </option>
              ))}
            </select>
          </label>
        </div>

        {/* RECORD LIST */}

        {loading ? (
          <div className="ar-empty" role="status">
            <div className="ar-spinner" />
            <p>Loading moderation records...</p>
          </div>
        ) : error ? (
          <div className="ar-empty" role="alert">
            <h3>Unable to load records</h3>
            <p>{error}</p>

            <button
              className="ar-btn ar-btn--primary"
              type="button"
              onClick={() => refresh(true)}
            >
              Try Again
            </button>
          </div>
        ) : records.length === 0 ? (
          <div className="ar-empty">
            <div className="ar-empty-icon">☆</div>
            <h3>No records found</h3>
            <p>No records match the selected status.</p>
          </div>
        ) : (
          <div className="ar-record-list">
            {records.map((record) => (
              <article
                className="ar-record"
                key={`${tab}-${record.id}`}
              >
                {tab === "reviews" && (
                  <CustomerReviewContent record={record} />
                )}

                {tab === "replies" && (
                  <OwnerReplyContent record={record} />
                )}

                {tab === "reports" && (
                  <ReportContent record={record} />
                )}

                {editing?.id === record.id ? (
                  <ModerationForm
                    key={`${tab}-${record.id}-${record.updated_at}`}
                    record={editing}
                    type={tab}
                    onSubmit={handleModeration}
                    onCancel={() => setEditing(null)}
                  />
                ) : (
                  <div className="ar-actions">
                    {(
                      tab !== "reports" ||
                      record.status === "pending"
                    ) && (
                      <button
                        type="button"
                        className="ar-btn ar-btn--primary"
                        disabled={locked}
                        onClick={() => {
                          setMessage("");
                          setEditing(record);
                        }}
                      >
                        {tab === "reports"
                          ? "Investigate Report"
                          : "Moderate"}
                      </button>
                    )}

                    {tab === "reports" &&
                      record.status !== "pending" && (
                        <span className="ar-record-meta">
                          This report has been processed.
                        </span>
                      )}
                  </div>
                )}
              </article>
            ))}
          </div>
        )}

        {/* PAGINATION */}

        {!loading &&
          !error &&
          (data?.next || data?.previous) && (
            <nav
              className="ar-pagination"
              aria-label="Moderation records pagination"
            >
              <button
                type="button"
                className="ar-btn ar-btn--outline"
                disabled={!data.previous || page <= 1 || locked}
                onClick={() => changePage(page - 1)}
              >
                ← Previous
              </button>

              <span>Page {page}</span>

              <button
                type="button"
                className="ar-btn ar-btn--outline"
                disabled={!data.next || locked}
                onClick={() => changePage(page + 1)}
              >
                Next →
              </button>
            </nav>
          )}
      </div>
    </section>
  );
}

// ==========================================
// ADMIN AUTHENTICATION
// ==========================================

export default function AdminReviews() {
  const {
    user,
    loading,
    isAuthenticated,
  } = useAuth();

  if (loading) {
    return (
      <div className="ar-empty">
        Checking administrator account...
      </div>
    );
  }

  if (
    !isAuthenticated ||
    !user ||
    user.role !== "admin" ||
    user.is_active === false ||
    user.is_staff === false
  ) {
    return (
      <div className="ar-empty">
        <h3>Access Denied</h3>
        <p>This section is restricted to authorized administrators.</p>
      </div>
    );
  }

  return <AdminReviewsSession key={user.id} />;
}