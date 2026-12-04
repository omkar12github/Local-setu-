import { useCallback, useState } from "react";

import employerJobsApi from "../../services/employerJobsApi";

import JobStatus from "./JobStatus";

import { formatJobDate } from "./JobCard";

import {
  useJobData,
  JobError,
} from "./JobShared";


const TRANSITIONS = {
  submitted: [
    "under_review",
    "shortlisted",
    "rejected",
  ],

  under_review: [
    "shortlisted",
    "interview",
    "rejected",
  ],

  shortlisted: [
    "interview",
    "selected",
    "rejected",
  ],

  interview: [
    "selected",
    "rejected",
  ],

  selected: [],
  rejected: [],
  withdrawn: [],
};


function StatusForm({ application, onSaved }) {
  const options = TRANSITIONS[application.status] || [];

  const [next, setNext] = useState("");
  const [note, setNote] = useState("");

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");


  async function submit(event) {
    event.preventDefault();

    if (busy || !options.includes(next)) return;

    if (next === "rejected" && !note.trim()) {
      setError("A rejection reason is required.");
      return;
    }

    setBusy(true);
    setError("");

    try {
      await employerJobsApi.updateApplicationStatus(
        application.id,
        {
          status: next,
          employer_note: note.trim(),
        },
        application.updated_at
      );

      onSaved();

    } catch (error) {
      setError(
        error.message || "Unable to update application."
      );
    } finally {
      setBusy(false);
    }
  }


  if (!options.length) {
    return (
      <p className="ls-ej-notice">
        No further employer status transitions are available.
      </p>
    );
  }


  return (
    <form onSubmit={submit} className="ls-ej-stack">

      <h3>Update Application Status</h3>

      <label className="ls-ej-field">
        New status

        <select
          value={next}
          onChange={(event) => setNext(event.target.value)}
          disabled={busy}
          required
        >
          <option value="">Select status</option>

          {options.map((item) => (
            <option key={item} value={item}>
              {item.replaceAll("_", " ")}
            </option>
          ))}
        </select>
      </label>

      <label className="ls-ej-field">
        Employer note

        <textarea
          value={note}
          onChange={(event) => setNote(event.target.value)}
          maxLength={1000}
          rows={4}
          disabled={busy}
          required={next === "rejected"}
        />
      </label>

      <small className="ls-ej-muted">
        Do not include contact details, requests for payment
        or sensitive personal information.
      </small>

      {error && (
        <p className="ls-ej-error" role="alert">
          {error}
        </p>
      )}

      <div className="ls-ej-actions">
        <button
          type="submit"
          className="ls-ej-primary"
          disabled={busy || !next}
        >
          {busy ? "Updating..." : "Update Status"}
        </button>
      </div>

    </form>
  );
}


export default function ApplicantDetails({
  applicationId,
  onBack,
  onChanged,
}) {
  const [message, setMessage] = useState("");

  const load = useCallback(
    (signal) =>
      employerJobsApi.getApplication(
        applicationId,
        signal
      ),
    [applicationId]
  );

  const state = useJobData(load);


  if (state.loading) {
    return <p>Loading application record...</p>;
  }

  if (state.error || !state.data?.application) {
    return (
      <>
        <JobError
          message={
            state.error || "Application record unavailable."
          }
          onRetry={state.retry}
        />

        <button
          type="button"
          className="ls-ej-secondary"
          onClick={onBack}
        >
          Back to applications
        </button>
      </>
    );
  }

  const application = state.data.application;


  return (
    <div className="ls-ej-stack">

      <div className="ls-ej-panel-heading">

        <div>
          <h2>Application #{application.id}</h2>
          <p>{application.job_title}</p>
        </div>

        <button
          className="ls-ej-secondary"
          type="button"
          onClick={onBack}
        >
          ← Back
        </button>

      </div>

      {message && (
        <p className="ls-ej-success" role="status">
          {message}
        </p>
      )}

      <section className="ls-ej-panel">

        <div className="ls-ej-panel-heading">
          <h3>Application Overview</h3>
          <JobStatus status={application.status} />
        </div>

        <div className="ls-ej-form-grid">

          <div>
            <small className="ls-ej-muted">
              Qualification
            </small>
            <p>
              {application.qualification_label || "Not specified"}
            </p>
          </div>

          <div>
            <small className="ls-ej-muted">
              Experience
            </small>
            <p>
              {application.experience_months ?? 0} months
            </p>
          </div>

          <div>
            <small className="ls-ej-muted">Submitted</small>
            <p>{formatJobDate(application.submitted_at)}</p>
          </div>

          <div>
            <small className="ls-ej-muted">Last updated</small>
            <p>{formatJobDate(application.updated_at)}</p>
          </div>

        </div>

        <h4>Skills</h4>

        <p className="ls-ej-copy">
          {application.skills || "Not specified"}
        </p>

        <div className="ls-ej-notice">
          Private resume access is not enabled in this interface.
        </div>

      </section>


      <section className="ls-ej-panel">

        <StatusForm
          key={application.updated_at}
          application={application}
          onSaved={() => {
            setMessage("Application status updated.");
            state.retry();
            onChanged?.();
          }}
        />

      </section>


      <section className="ls-ej-panel">

        <h3>Application History</h3>

        <div className="ls-ej-timeline">

          {(application.history || []).map((item) => (

            <div
              key={item.id}
              className="ls-ej-timeline-item"
            >

              <JobStatus status={item.new_status} />

              <small>
                {formatJobDate(item.created_at)}
              </small>

              {item.note && (
                <p className="ls-ej-copy">
                  {item.note}
                </p>
              )}

            </div>

          ))}

          {!application.history?.length && (
            <p className="ls-ej-muted">
              No history records available.
            </p>
          )}

        </div>

      </section>

    </div>
  );
}