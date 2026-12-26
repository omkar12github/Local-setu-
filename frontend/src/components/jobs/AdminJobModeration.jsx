import {districts as areas} from "../../state/districts.js";
import { useCallback, useState } from "react";

import adminJobsApi from "../../services/adminJobsApi";

import JobStatus from "./JobStatus";

import {
  formatJobDate,
  formatJobSalary,
} from "./JobCard";

import {
  useJobData,
  JobError,
  JobEmpty,
  JobPagination,
} from "./JobShared";


const PAGE_SIZE = 12;


function ModerationForm({ job, onSaved, onConflict }) {

  const [decision, setDecision] = useState("");
  const [note, setNote] = useState("");
  const [reviewed, setReviewed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");


  async function submit(event) {
    event.preventDefault();

    if (busy || !reviewed) return;

    if (
      !["approved", "rejected", "pending"].includes(decision) ||
      !note.trim()
    ) {
      setError("Select a decision and enter a moderation note.");
      return;
    }

    if (!window.confirm(`Submit moderation decision: ${decision}?`)) {
      return;
    }

    setBusy(true);
    setError("");

    try {

      await adminJobsApi.moderateJob(
        job.id,
        {
          status: decision,
          moderation_note: note.trim(),
        },
        job.updated_at
      );

      onSaved();

    } catch (err) {

      if (err.status === 409) {
        onConflict();
      } else {
        setError(
          err.message || "Unable to submit moderation decision."
        );
      }

    } finally {
      setBusy(false);
    }
  }


  return (
    <form className="ls-ej-panel" onSubmit={submit}>

      <h3>Moderation Decision</h3>

      <fieldset className="ls-ej-fieldset" disabled={busy}>

        <div className="ls-ej-stack">

          <label className="ls-ej-field">
            Decision

            <select
              value={decision}
              onChange={(event) => {
                setDecision(event.target.value);
                setReviewed(false);
              }}
              required
            >
              <option value="">Select decision</option>
              <option value="approved">Approve Listing</option>
              <option value="rejected">Reject Listing</option>
              <option value="pending">Return to Pending</option>
            </select>

          </label>

          <label className="ls-ej-field">
            Moderation note

            <textarea
              value={note}
              onChange={(event) => setNote(event.target.value)}
              maxLength={1000}
              rows={5}
              required
              placeholder="Explain the moderation decision"
            />

            <small>{note.length}/1000</small>
          </label>

          <div className="ls-ej-notice">
            Review employer legitimacy, listing accuracy,
            eligibility requirements, safety, prohibited
            recruitment fees and privacy concerns.
            Do not approve a suspicious listing.
          </div>

          <label className="ls-ej-checkbox">
            <input
              type="checkbox"
              checked={reviewed}
              onChange={(event) =>
                setReviewed(event.target.checked)
              }
              required
            />
            I have reviewed the listing and its moderation requirements.
          </label>

        </div>

      </fieldset>

      {error && (
        <p className="ls-ej-error" role="alert">
          {error}
        </p>
      )}

      <div className="ls-ej-actions">
        <button
          type="submit"
          className={
            decision === "rejected"
              ? "ls-ej-danger"
              : "ls-ej-primary"
          }
          disabled={busy || !reviewed || !decision || !note.trim()}
        >
          {busy ? "Submitting..." : "Submit Decision"}
        </button>
      </div>

    </form>
  );
}


function JobReview({ jobId, onBack, onChanged }) {

  const [message, setMessage] = useState("");
  const [conflict, setConflict] = useState("");

  const load = useCallback(
    (signal) => adminJobsApi.getJob(jobId, signal),
    [jobId]
  );

  const state = useJobData(load);

  const job = state.data?.job;
  const statistics = state.data?.statistics;


  return (
    <div className="ls-ej-stack">

      <button
        type="button"
        className="ls-ej-secondary"
        onClick={onBack}
      >
        ← Back to Job Listings
      </button>

      {message && (
        <p className="ls-ej-success" role="status">
          {message}
        </p>
      )}

      {conflict && (
        <p className="ls-ej-error" role="alert">
          {conflict}
        </p>
      )}

      {state.loading ? (

        <p>Loading listing for review...</p>

      ) : state.error || !job ? (

        <JobError
          message={state.error || "Listing unavailable."}
          onRetry={state.retry}
        />

      ) : (

        <>

          <section className="ls-ej-panel">

            <div className="ls-ej-panel-heading">

              <div>
                <h3>{job.title}</h3>
                <p>
                  {job.employer_name} · Listing #{job.id}
                </p>
              </div>

              <div className="ls-ej-badges">

                <JobStatus status={job.status} />

                <JobStatus status={job.recruitment_status} />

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

              </div>

            </div>

            <div className="ls-aj-info-grid">

              {[
                ["Category", job.category?.name],
                ["Business approval", job.business_status],
                [
                  "Employer profile",
                  job.employer_active ? "Active" : "Inactive",
                ],
                [
                  "Owner account",
                  state.data?.owner_active ? "Active" : "Inactive",
                ],
                ["District", job.district],
                ["Town", job.town],
                ["Employment type", job.employment_type_label],
                ["Work mode", job.work_mode_label],
                ["Qualification", job.qualification_label],
                ["Experience", job.experience_label],
                ["Salary", formatJobSalary(job)],
                ["Vacancies", job.vacancies],
                ["Minimum age", `${job.minimum_age} years`],
                ["Deadline", formatJobDate(job.application_deadline)],
                ["Created", formatJobDate(job.created_at)],
                ["Last moderated", formatJobDate(job.moderated_at)],
                ["Applications", statistics?.applications],
                ["Pending reports", statistics?.pending_reports],
              ].map(([label, value]) => (

                <div className="ls-aj-info-item" key={label}>
                  <span>{label}</span>
                  <strong>{value ?? "—"}</strong>
                </div>

              ))}

            </div>

            {job.is_expired && (
              <p className="ls-ej-error">
                This listing has expired.
              </p>
            )}

            {[
              ["Description", job.description],
              ["Responsibilities", job.responsibilities],
              ["Requirements", job.requirements],
              ["Skills", job.skills],
              ["Work location", job.work_location],
              ["Benefits", job.benefits],
              ["Previous moderation note", job.moderation_note],
            ].map(([label, value]) => (

              <div className="ls-aj-review-block" key={label}>
                <h4>{label}</h4>
                <p className="ls-ej-copy">
                  {value || "Not provided"}
                </p>
              </div>

            ))}

          </section>

          <ModerationForm
            key={job.updated_at}
            job={job}
            onSaved={() => {
              setMessage("Moderation decision saved.");
              setConflict("");
              state.retry();
              onChanged?.();
            }}
            onConflict={() => {
              setMessage("");
              setConflict(
                "The listing changed during review. Review the refreshed record before submitting again."
              );
              state.retry();
            }}
          />

        </>

      )}

    </div>
  );
}


export default function AdminJobModeration() {

  const [status, setStatus] = useState("pending");
  const [district, setDistrict] = useState("all");
  const [search, setSearch] = useState("");
  const [appliedSearch, setAppliedSearch] = useState("");
  const [page, setPage] = useState(1);
  const [selectedId, setSelectedId] = useState(null);


  const load = useCallback(
    (signal) =>
      adminJobsApi.getJobs({
        status,
        district,
        search: appliedSearch,
        page,
        pageSize: PAGE_SIZE,
        signal,
      }),
    [status, district, appliedSearch, page]
  );

  const state = useJobData(load);

  const jobs = state.data?.jobs || [];


  if (selectedId !== null) {
    return (
      <JobReview
        key={selectedId}
        jobId={selectedId}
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
            <h3>Job Moderation</h3>
            <p>Review and moderate employer-submitted listings.</p>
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
            aria-label="Search listings"
            placeholder="Search listings"
            maxLength={100}
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />

          <select
            aria-label="Moderation status"
            value={status}
            onChange={(event) => {
              setStatus(event.target.value);
              setPage(1);
            }}
          >
            <option value="all">All statuses</option>
            <option value="pending">Pending review</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
          </select>

          <select
            aria-label="District"
            value={district}
            onChange={(event) => {
              setDistrict(event.target.value);
              setPage(1);
            }}
          >
            <option value="all">All districts</option>
            {areas.map(d => <option key={d} value={d}>{d}</option>)}
          </select>

          <button type="submit" className="ls-ej-primary">
            Search
          </button>

        </form>

      </section>

      {state.loading ? (

        <p role="status">Loading moderation queue...</p>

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

      ) : jobs.length ? (

        <>

          {jobs.map((job) => (

            <article className="ls-ej-panel" key={job.id}>

              <div className="ls-ej-panel-heading">

                <div>
                  <h3>{job.title}</h3>
                  <p>
                    {job.employer_name} · {job.district}
                  </p>
                </div>

                <div className="ls-ej-badges">
                  <JobStatus status={job.status} />
                  <JobStatus status={job.recruitment_status} />
                </div>

              </div>

              <div className="ls-ej-record-meta">
                <span>{job.category?.name || "Employment"}</span>
                <span>{formatJobSalary(job)}</span>
                <span>
                  Deadline: {formatJobDate(job.application_deadline)}
                </span>
              </div>

              <div className="ls-ej-actions">
                <button
                  type="button"
                  className="ls-ej-primary"
                  onClick={() => setSelectedId(job.id)}
                >
                  Review Listing →
                </button>
              </div>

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
          title="No listings to review"
          message="No records match your current moderation filters."
        />

      )}

    </div>
  );
}