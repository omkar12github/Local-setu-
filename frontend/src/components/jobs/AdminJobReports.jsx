import { useCallback, useState } from "react";

import adminJobsApi from "../../services/adminJobsApi";

import JobStatus from "./JobStatus";

import { formatJobDate } from "./JobCard";

import {
  useJobData,
  JobError,
  JobEmpty,
  JobPagination,
} from "./JobShared";


const PAGE_SIZE = 12;

const REASONS = [
  ["fake_job", "Suspicious listing"],
  ["recruitment_fee", "Recruitment fee"],
  ["incorrect_details", "Incorrect information"],
  ["unsafe_work", "Unsafe work"],
  ["discrimination", "Discrimination"],
  ["privacy", "Privacy concern"],
  ["spam", "Spam"],
  ["other", "Other"],
];


function ReportResolutionForm({
  report,
  onSaved,
  onConflict,
}) {

  const [decision, setDecision] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");


  async function submit(event) {
    event.preventDefault();

    if (
      busy ||
      report.status !== "pending" ||
      !["resolved", "dismissed"].includes(decision) ||
      !note.trim()
    ) {
      return;
    }

    if (!window.confirm(
      "Finalize this report decision? Finalized reports cannot be reopened through this interface."
    )) {
      return;
    }

    setBusy(true);
    setError("");

    try {

      await adminJobsApi.resolveReport(
        report.id,
        {
          status: decision,
          admin_note: note.trim(),
        },
        report.updated_at
      );

      onSaved();

    } catch (err) {

      if (err.status === 409) {
        onConflict();
      } else {
        setError(
          err.message || "Unable to resolve report."
        );
      }

    } finally {
      setBusy(false);
    }
  }


  if (report.status !== "pending") {
    return (
      <section className="ls-ej-panel">

        <h3>Final Decision</h3>

        <JobStatus status={report.status} />

        <div className="ls-aj-review-block">

          <h4>Administrator Note</h4>

          <p className="ls-ej-copy">
            {report.admin_note || "No note recorded."}
          </p>

          <p className="ls-ej-muted">
            Reviewed: {formatJobDate(report.reviewed_at)}
          </p>

        </div>

      </section>
    );
  }


  return (
    <form className="ls-ej-panel" onSubmit={submit}>

      <h3>Resolve Report</h3>

      <fieldset className="ls-ej-fieldset" disabled={busy}>

        <div className="ls-ej-stack">

          <label className="ls-ej-field">
            Resolution

            <select
              value={decision}
              onChange={(event) => setDecision(event.target.value)}
              required
            >
              <option value="">Select resolution</option>
              <option value="resolved">Mark as Resolved</option>
              <option value="dismissed">Dismiss Report</option>
            </select>

          </label>

          <label className="ls-ej-field">
            Administrator note

            <textarea
              value={note}
              onChange={(event) => setNote(event.target.value)}
              maxLength={1000}
              rows={5}
              required
              placeholder="Record investigation findings"
            />

            <small>{note.length}/1000</small>
          </label>

        </div>

      </fieldset>

      <div className="ls-ej-notice">
        Resolving a report does not automatically hide
        the associated listing. Review the listing
        separately in Job Moderation when action is needed.
      </div>

      {error && (
        <p className="ls-ej-error" role="alert">
          {error}
        </p>
      )}

      <button
        type="submit"
        className="ls-ej-primary"
        disabled={busy || !decision || !note.trim()}
      >
        {busy ? "Submitting..." : "Submit Resolution"}
      </button>

    </form>
  );
}


function ReportDetails({ reportId, onBack, onChanged }) {

  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const load = useCallback(
    (signal) => adminJobsApi.getReport(reportId, signal),
    [reportId]
  );

  const state = useJobData(load);

  const report = state.data?.report;
  const job = state.data?.job;


  return (
    <div className="ls-ej-stack">

      <button
        type="button"
        className="ls-ej-secondary"
        onClick={onBack}
      >
        ← Back to Reports
      </button>

      {message && (
        <p className="ls-ej-success" role="status">
          {message}
        </p>
      )}

      {error && (
        <p className="ls-ej-error" role="alert">
          {error}
        </p>
      )}

      {state.loading ? (

        <p>Loading report details...</p>

      ) : state.error || !report ? (

        <JobError
          message={state.error || "Report unavailable."}
          onRetry={state.retry}
        />

      ) : (

        <>

          <section className="ls-ej-panel">

            <div className="ls-ej-panel-heading">

              <div>
                <h3>Report #{report.id}</h3>
                <p>{report.job_title}</p>
              </div>

              <JobStatus status={report.status} />

            </div>

            <div className="ls-aj-info-grid">

              {[
                ["Report reason", report.reason_label || report.reason],
                ["Listing reference", report.job_id],
                ["Submitted", formatJobDate(report.created_at)],
                [
                  "Pending reports for listing",
                  state.data?.statistics?.pending_reports,
                ],
              ].map(([label, value]) => (

                <div className="ls-aj-info-item" key={label}>
                  <span>{label}</span>
                  <strong>{value ?? "—"}</strong>
                </div>

              ))}

            </div>

            <div className="ls-aj-review-block">
              <h4>Report Description</h4>
              <p className="ls-ej-copy">
                {report.description || "No description provided."}
              </p>
            </div>

          </section>

          {job && (

            <section className="ls-ej-panel">

              <div className="ls-ej-panel-heading">

                <div>
                  <h3>Associated Listing</h3>
                  <p>{job.title}</p>
                </div>

                <JobStatus status={job.status} />

              </div>

              <p className="ls-ej-muted">
                {job.employer_name} · {job.district}
              </p>

              <p className="ls-ej-copy">
                {job.description}
              </p>

              <JobStatus
                status={
                  state.data?.is_published ? "active" : "inactive"
                }
                label={
                  state.data?.is_published
                    ? "Publicly visible"
                    : "Not published"
                }
              />

            </section>

          )}

          <ReportResolutionForm
            key={report.updated_at}
            report={report}
            onSaved={() => {
              setError("");
              setMessage("Report resolution saved successfully.");
              state.retry();
              onChanged?.();
            }}
            onConflict={() => {
              setMessage("");
              setError(
                "Report changed during review. Check the refreshed record."
              );
              state.retry();
            }}
          />

        </>

      )}

    </div>
  );
}


export default function AdminJobReports() {

  const [status, setStatus] = useState("pending");
  const [reason, setReason] = useState("all");
  const [search, setSearch] = useState("");
  const [appliedSearch, setAppliedSearch] = useState("");
  const [page, setPage] = useState(1);
  const [selectedId, setSelectedId] = useState(null);


  const load = useCallback(
    (signal) =>
      adminJobsApi.getReports({
        status,
        reason,
        search: appliedSearch,
        page,
        pageSize: PAGE_SIZE,
        signal,
      }),
    [status, reason, appliedSearch, page]
  );

  const state = useJobData(load);

  const reports = state.data?.reports || [];


  if (selectedId !== null) {
    return (
      <ReportDetails
        key={selectedId}
        reportId={selectedId}
        onBack={() => {
          setSelectedId(null);
          state.retry();
        }}
        onChanged={state.retry}
      />
    );
  }


  return (
    <div className="ls-ej-stack">

      <section className="ls-ej-panel">

        <div className="ls-ej-panel-heading">
          <div>
            <h3>Job Reports</h3>
            <p>Investigate community safety concerns.</p>
          </div>

          <button
            type="button"
            className="ls-ej-secondary"
            onClick={state.retry}
          >
            Refresh
          </button>
        </div>

        <form
          className="ls-ej-toolbar"
          onSubmit={(event) => {
            event.preventDefault();
            setAppliedSearch(search.trim());
            setPage(1);
          }}
        >

          <input
            type="search"
            aria-label="Search reports"
            placeholder="Search reports"
            maxLength={100}
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />

          <select
            aria-label="Report status"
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

          <select
            aria-label="Report reason"
            value={reason}
            onChange={(event) => {
              setReason(event.target.value);
              setPage(1);
            }}
          >
            <option value="all">All reasons</option>

            {REASONS.map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}

          </select>

          <button className="ls-ej-primary" type="submit">
            Search
          </button>

        </form>

      </section>


      {state.loading ? (

        <p role="status">Loading reports...</p>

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

            <article key={report.id} className="ls-ej-panel">

              <div className="ls-ej-panel-heading">

                <div>
                  <h3>{report.job_title}</h3>
                  <p>Report #{report.id}</p>
                </div>

                <JobStatus status={report.status} />

              </div>

              <p>
                <strong>Reason:</strong>{" "}
                {report.reason_label || report.reason}
              </p>

              <p className="ls-ej-muted">
                Submitted: {formatJobDate(report.created_at)}
              </p>

              <button
                type="button"
                className="ls-ej-secondary"
                onClick={() => setSelectedId(report.id)}
              >
                Investigate Report →
              </button>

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
          title="No matching reports"
          message="There are no reports matching the selected filters."
        />

      )}

    </div>
  );
}