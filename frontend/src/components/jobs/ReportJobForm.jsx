import { useCallback, useState } from "react";

import { useAuth } from "../../context/AuthContext";

import jobsApi from "../../services/jobsApi";

import JobStatus from "./JobStatus";

import { formatJobDate } from "./JobCard";

import {
  useJobData,
  JobError,
  JobEmpty,
  JobPagination,
} from "./JobShared";


const REPORT_REASONS = [
  ["fake_job", "Suspicious or misleading listing"],
  ["recruitment_fee", "Requests for recruitment fees"],
  ["incorrect_details", "Incorrect listing information"],
  ["unsafe_work", "Unsafe work conditions"],
  ["discrimination", "Discriminatory requirements"],
  ["privacy", "Privacy concerns"],
  ["spam", "Spam or inappropriate content"],
  ["other", "Other moderation concern"],
];


function ReportForm({ jobId }) {
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState("");


  async function submit(event) {
    event.preventDefault();

    if (
      busy ||
      submitted ||
      !REPORT_REASONS.some(([value]) => value === reason)
    ) {
      return;
    }

    setBusy(true);
    setError("");

    try {
      const description = REPORT_REASONS.find(
        ([value]) => value === reason
      )[1];

      await jobsApi.reportJob({
        job_id: jobId,
        reason,
        description,
      });

      setSubmitted(true);

    } catch (error) {
      if (error.status === 409) {
        setError(
          "A report for this listing already exists in your account."
        );
      } else {
        setError(
          error.message || "Unable to submit report."
        );
      }
    } finally {
      setBusy(false);
    }
  }


  return (
    <form
      className="ls-js-report-form"
      onSubmit={submit}
    >

      {submitted ? (

        <div className="ls-ej-success" role="status">
          Report submitted for administrator review.
        </div>

      ) : (

        <>

          <p className="ls-ej-muted">
            Report a concern about this listing.
            Do not include personal information.
          </p>

          <label className="ls-ej-field">

            Reason for reporting

            <select
              value={reason}
              disabled={busy}
              required
              onChange={(event) => {
                setReason(event.target.value);
                setError("");
              }}
            >

              <option value="">
                Select a reason
              </option>

              {REPORT_REASONS.map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}

            </select>

          </label>

          {error && (
            <p className="ls-ej-error" role="alert">
              {error}
            </p>
          )}

          <button
            type="submit"
            className="ls-ej-danger"
            disabled={busy || !reason}
          >
            {busy ? "Submitting..." : "Submit Report"}
          </button>

        </>

      )}

    </form>
  );
}


export default function ReportJobForm({ jobId }) {
  const { user, loading } = useAuth();

  if (loading) {
    return <p>Checking account...</p>;
  }

  if (!user || user.role !== "user") {
    return (
      <p className="ls-ej-muted">
        Listing reporting is available to authenticated
        customer accounts.
      </p>
    );
  }

  return (
    <ReportForm
      key={`${user.id ?? user.email}:${jobId}`}
      jobId={jobId}
    />
  );
}


// ==========================================
// CUSTOMER REPORT HISTORY
// ==========================================

const PAGE_SIZE = 12;


export function MyJobReports() {
  const [status, setStatus] = useState("all");
  const [page, setPage] = useState(1);

  const load = useCallback(
    (signal) =>
      jobsApi.getMyReports({
        status,
        page,
        pageSize: PAGE_SIZE,
        signal,
      }),
    [status, page]
  );

  const state = useJobData(load);

  const reports = state.data?.reports || [];


  return (
    <div className="ls-ej-stack">

      <section className="ls-ej-panel">

        <div className="ls-ej-panel-heading">

          <div>
            <h3>My Reports</h3>
            <p>Track your submitted listing reports.</p>
          </div>

          <button
            type="button"
            className="ls-ej-secondary"
            onClick={state.retry}
          >
            Refresh
          </button>

        </div>

        <label className="ls-ej-field">

          Report status

          <select
            value={status}
            onChange={(event) => {
              setStatus(event.target.value);
              setPage(1);
            }}
          >
            <option value="all">All statuses</option>
            <option value="pending">Pending</option>
            <option value="resolved">Resolved</option>
            <option value="dismissed">Dismissed</option>
          </select>

        </label>

      </section>


      {state.loading ? (

        <p role="status">Loading report history...</p>

      ) : state.error ? (

        <>
          <JobError
            message={state.error}
            onRetry={state.retry}
          />

          {page > 1 && (
            <button
              type="button"
              className="ls-ej-secondary"
              onClick={() => setPage(1)}
            >
              Return to First Page
            </button>
          )}
        </>

      ) : reports.length ? (

        <>

          {reports.map((report) => (

            <article
              className="ls-ej-panel"
              key={report.id}
            >

              <div className="ls-ej-panel-heading">

                <div>
                  <h3>{report.job_title}</h3>
                  <p>Report #{report.id}</p>
                </div>

                <JobStatus
                  status={report.status}
                  label={report.status_label}
                />

              </div>

              <p>
                <strong>Reason:</strong>{" "}
                {report.reason_label || report.reason}
              </p>

              <p className="ls-ej-copy">
                {report.description}
              </p>

              <small className="ls-ej-muted">
                Submitted: {formatJobDate(report.created_at)}
              </small>

              {report.reviewed_at && (

                <p className="ls-ej-muted">
                  Reviewed: {formatJobDate(report.reviewed_at)}
                </p>

              )}

            </article>

          ))}

          <JobPagination
            page={page}
            total={Number(state.data?.count) || 0}
            pageSize={PAGE_SIZE}
            onChange={setPage}
          />

        </>

      ) : (

        <JobEmpty
          title="No reports"
          message="There are no matching report records."
        />

      )}

    </div>
  );
}