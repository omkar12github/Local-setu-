import { useCallback, useState } from "react";

import jobsApi from "../../services/jobsApi";

import JobStatus from "./JobStatus";
import ApplicationTimeline from "./ApplicationTimeline";

import { formatJobDate } from "./JobCard";

import {
  useJobData,
  JobError,
  JobEmpty,
  JobPagination,
} from "./JobShared";


const PAGE_SIZE = 12;

const STATUSES = [
  "submitted",
  "under_review",
  "shortlisted",
  "interview",
  "selected",
  "rejected",
  "withdrawn",
];

const WITHDRAWABLE_STATUSES = [
  "submitted",
  "under_review",
  "shortlisted",
  "interview",
  "selected",
];


function ApplicationDetails({
  applicationId,
  onBack,
  onChanged,
}) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const load = useCallback(
    (signal) =>
      jobsApi.getApplication(applicationId, signal),
    [applicationId]
  );

  const state = useJobData(load);

  const application = state.data?.application;


  async function withdraw() {
    if (
      busy ||
      !application ||
      !WITHDRAWABLE_STATUSES.includes(application.status)
    ) {
      return;
    }

    const confirmed = window.confirm(
      "Withdraw this application? This will also revoke its existing resume attachment."
    );

    if (!confirmed) return;

    setBusy(true);
    setError("");
    setMessage("");

    try {
      await jobsApi.withdrawApplication(
        application.id,
        application.updated_at
      );

      setMessage("Application withdrawn successfully.");

      state.retry();
      onChanged?.();

    } catch (error) {
      setError(
        error.status === 409
          ? "The application has changed. Refresh before retrying."
          : error.message || "Unable to withdraw application."
      );

      if (error.status === 409) {
        state.retry();
      }

    } finally {
      setBusy(false);
    }
  }


  return (
    <div className="ls-ej-stack">

      <div className="ls-ej-actions">

        <button
          type="button"
          className="ls-ej-secondary"
          onClick={onBack}
          disabled={busy}
        >
          ← Back to Applications
        </button>

      </div>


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

        <p role="status">Loading application...</p>

      ) : state.error || !application ? (

        <JobError
          message={
            state.error || "Application unavailable."
          }
          onRetry={state.retry}
        />

      ) : (

        <>

          <section className="ls-ej-panel">

            <div className="ls-ej-panel-heading">

              <div>
                <h3>{application.job_title}</h3>

                <p>
                  {application.employer_name}
                  {" · "}
                  Application #{application.id}
                </p>
              </div>

              <JobStatus status={application.status} />

            </div>

            <div className="ls-js-profile-grid">

              <div className="ls-js-profile-field">
                <span>Submitted</span>
                <strong>
                  {formatJobDate(application.submitted_at)}
                </strong>
              </div>

              <div className="ls-js-profile-field">
                <span>Last status update</span>
                <strong>
                  {formatJobDate(application.status_updated_at)}
                </strong>
              </div>

              <div className="ls-js-profile-field">
                <span>Qualification</span>
                <strong>
                  {application.qualification_label || "—"}
                </strong>
              </div>

              <div className="ls-js-profile-field">
                <span>Resume attachment</span>
                <strong>
                  {application.resume_attached
                    ? "Attached"
                    : "Not attached"}
                </strong>
              </div>

            </div>

            {application.employer_note && (

              <div className="ls-ej-notice">
                <strong>Employer Note</strong>
                <p>{application.employer_note}</p>
              </div>

            )}

            {WITHDRAWABLE_STATUSES.includes(
              application.status
            ) && (

              <div className="ls-ej-actions">

                <button
                  type="button"
                  className="ls-ej-danger"
                  disabled={busy}
                  onClick={withdraw}
                >
                  {busy
                    ? "Withdrawing..."
                    : "Withdraw Application"}
                </button>

              </div>

            )}

          </section>


          <section className="ls-ej-panel">

            <h3>Application Timeline</h3>

            <ApplicationTimeline
              history={application.history || []}
            />

          </section>

        </>

      )}

    </div>
  );
}


export default function MyJobApplications() {
  const [status, setStatus] = useState("all");
  const [page, setPage] = useState(1);
  const [selectedId, setSelectedId] = useState(null);


  const load = useCallback(
    (signal) =>
      jobsApi.getMyApplications({
        status,
        page,
        pageSize: PAGE_SIZE,
        signal,
      }),
    [status, page]
  );

  const state = useJobData(load);

  const applications = state.data?.applications || [];


  if (selectedId !== null) {
    return (
      <ApplicationDetails
        key={selectedId}
        applicationId={selectedId}
        onBack={() => setSelectedId(null)}
        onChanged={state.retry}
      />
    );
  }


  return (
    <div className="ls-ej-stack">

      <section className="ls-ej-panel">

        <div className="ls-ej-panel-heading">

          <div>
            <h3>My Applications</h3>
            <p>Track your existing application records.</p>
          </div>

          <button
            type="button"
            className="ls-ej-secondary"
            onClick={state.retry}
          >
            Refresh
          </button>

        </div>

        <div className="ls-ej-notice">
          New application submissions are currently unavailable.
        </div>

        <label className="ls-ej-field">

          Application status

          <select
            value={status}
            onChange={(event) => {
              setStatus(event.target.value);
              setPage(1);
            }}
          >
            <option value="all">All statuses</option>

            {STATUSES.map((item) => (
              <option key={item} value={item}>
                {item.replaceAll("_", " ")}
              </option>
            ))}

          </select>

        </label>

      </section>


      {state.loading ? (

        <p role="status">Loading applications...</p>

      ) : state.error ? (

        <>
          <JobError
            message={state.error}
            onRetry={state.retry}
          />

          {page > 1 && (
            <button
              className="ls-ej-secondary"
              type="button"
              onClick={() => setPage(1)}
            >
              Return to First Page
            </button>
          )}
        </>

      ) : applications.length ? (

        <>

          <section className="ls-ej-panel ls-ej-table-wrapper">

            <table className="ls-ej-table">

              <thead>
                <tr>
                  <th>Reference</th>
                  <th>Job Title</th>
                  <th>Employer</th>
                  <th>Submitted</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>

              <tbody>

                {applications.map((item) => (

                  <tr key={item.id}>

                    <td>#{item.id}</td>
                    <td>{item.job_title}</td>
                    <td>{item.employer_name}</td>

                    <td>
                      {formatJobDate(item.submitted_at)}
                    </td>

                    <td>
                      <JobStatus status={item.status} />
                    </td>

                    <td>

                      <button
                        type="button"
                        className="ls-ej-secondary"
                        onClick={() => setSelectedId(item.id)}
                      >
                        View Record
                      </button>

                    </td>

                  </tr>

                ))}

              </tbody>

            </table>

          </section>

          <JobPagination
            page={page}
            total={Number(state.data?.count) || 0}
            pageSize={PAGE_SIZE}
            onChange={setPage}
          />

        </>

      ) : (

        <JobEmpty
          title="No application records"
          message="No existing applications match the selected status."
        />

      )}

    </div>
  );
}