import { useCallback, useState } from "react";

import jobsApi from "../../services/jobsApi";
import employerJobsApi from "../../services/employerJobsApi";

import JobStatus from "./JobStatus";
import JobPostingForm from "./JobPostingForm";

import {
  formatJobSalary,
  formatJobDate,
} from "./JobCard";

import {
  useJobData,
  JobError,
  JobEmpty,
  JobPagination,
} from "./JobShared";


const PAGE_SIZE = 12;


function EditJob({
  jobId,
  employers,
  categories,
  onSaved,
  onCancel,
}) {
  const load = useCallback(
    (signal) => employerJobsApi.getJob(jobId, signal),
    [jobId]
  );

  const state = useJobData(load);

  if (state.loading) {
    return <p>Loading listing...</p>;
  }

  if (state.error || !state.data?.job) {
    return (
      <>
        <JobError
          message={state.error || "Listing unavailable."}
          onRetry={state.retry}
        />

        <button
          className="ls-ej-secondary"
          onClick={onCancel}
          type="button"
        >
          Back to listings
        </button>
      </>
    );
  }

  return (
    <JobPostingForm
      job={state.data.job}
      employers={employers}
      categories={categories}
      onSaved={onSaved}
      onCancel={onCancel}
    />
  );
}


export default function EmployerJobListings() {
  const [search, setSearch] = useState("");
  const [appliedSearch, setAppliedSearch] = useState("");
  const [moderation, setModeration] = useState("all");
  const [recruitment, setRecruitment] = useState("all");

  const [page, setPage] = useState(1);

  const [editor, setEditor] = useState(null);

  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [actionError, setActionError] = useState("");


  const loadReferenceData = useCallback(
    async (signal) => {
      const [businesses, categories] = await Promise.all([
        employerJobsApi.getBusinesses(signal),
        jobsApi.getCategories(signal),
      ]);

      return {
        employers: (businesses.businesses || [])
          .filter((item) => item.employer_id)
          .map((item) => ({
            id: item.employer_id,
            business_name: item.business_name,
          })),

        categories: categories.categories || [],
      };
    },
    []
  );

  const referenceState = useJobData(loadReferenceData);


  const loadJobs = useCallback(
    (signal) =>
      employerJobsApi.getJobs({
        search: appliedSearch,
        status: moderation,
        recruitment_status: recruitment,
        page,
        pageSize: PAGE_SIZE,
        signal,
      }),
    [appliedSearch, moderation, recruitment, page]
  );

  const state = useJobData(loadJobs);


  const employers =
    referenceState.data?.employers || [];

  const categories =
    referenceState.data?.categories || [];

  const jobs = state.data?.jobs || [];

  const total = Number(state.data?.count) || 0;


  function saved() {
    setEditor(null);
    setMessage("Listing saved successfully.");
    setPage(1);
    state.retry();
  }


  async function updateRecruitment(job, next) {
    if (busy) return;

    if (
      next === "closed" &&
      !window.confirm(
        "Close this recruitment permanently? Closed listings cannot be reopened."
      )
    ) {
      return;
    }

    setBusy(true);
    setActionError("");
    setMessage("");

    try {
      await employerJobsApi.updateRecruitmentStatus(
        job.id,
        next,
        job.updated_at
      );

      setMessage("Recruitment status updated.");
      state.retry();

    } catch (error) {
      setActionError(
        error.message || "Unable to update recruitment."
      );

      if (error.status === 409) {
        state.retry();
      }

    } finally {
      setBusy(false);
    }
  }


  async function deleteDraft(job) {
    if (
      busy ||
      !window.confirm("Delete this unused job draft?")
    ) {
      return;
    }

    setBusy(true);
    setActionError("");
    setMessage("");

    try {
      await employerJobsApi.deleteJob(
        job.id,
        job.updated_at
      );

      setMessage("Draft deleted.");
      setPage(1);
      state.retry();

    } catch (error) {
      setActionError(
        error.message || "Unable to delete draft."
      );

    } finally {
      setBusy(false);
    }
  }


  if (referenceState.error) {
    return (
      <JobError
        message={referenceState.error}
        onRetry={referenceState.retry}
      />
    );
  }

  if (referenceState.loading) {
    return <p>Loading employer information...</p>;
  }


  if (editor === "new") {
    return (
      <JobPostingForm
        employers={employers}
        categories={categories}
        onSaved={saved}
        onCancel={() => setEditor(null)}
      />
    );
  }

  if (editor !== null) {
    return (
      <EditJob
        key={editor}
        jobId={editor}
        employers={employers}
        categories={categories}
        onSaved={saved}
        onCancel={() => setEditor(null)}
      />
    );
  }


  return (
    <div className="ls-ej-stack">

      <section className="ls-ej-panel">

        <div className="ls-ej-panel-heading">

          <div>
            <h3>Job Listings</h3>
            <p>Manage drafts and moderation decisions.</p>
          </div>

          <button
            type="button"
            className="ls-ej-primary"
            disabled={
              busy ||
              !employers.length ||
              !categories.length
            }
            onClick={() => setEditor("new")}
          >
            + Create Job Draft
          </button>

        </div>

        {!employers.length && (
          <p className="ls-ej-notice">
            Create an employer profile before preparing listings.
          </p>
        )}

        {!categories.length && (
          <p className="ls-ej-notice">
            No active job categories are available.
          </p>
        )}

        <form
          className="ls-ej-toolbar"
          onSubmit={(event) => {
            event.preventDefault();
            setPage(1);
            setAppliedSearch(search.trim());
          }}
        >
          <input
            type="search"
            placeholder="Search your listings"
            maxLength={100}
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />

          <select
            aria-label="Moderation status"
            value={moderation}
            onChange={(event) => {
              setModeration(event.target.value);
              setPage(1);
            }}
          >
            <option value="all">All moderation statuses</option>
            <option value="pending">Pending review</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
          </select>

          <select
            aria-label="Recruitment status"
            value={recruitment}
            onChange={(event) => {
              setRecruitment(event.target.value);
              setPage(1);
            }}
          >
            <option value="all">All recruitment statuses</option>
            <option value="draft">Draft</option>
            <option value="open">Open</option>
            <option value="paused">Paused</option>
            <option value="closed">Closed</option>
          </select>

          <button className="ls-ej-primary" type="submit">
            Search
          </button>

        </form>

      </section>


      {message && (
        <p className="ls-ej-success" role="status">
          {message}
        </p>
      )}

      {actionError && (
        <p className="ls-ej-error" role="alert">
          {actionError}
        </p>
      )}


      {state.loading ? (

        <p role="status">Loading job listings...</p>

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
              Return to first page
            </button>
          )}
        </>

      ) : jobs.length ? (

        <>
          <div className="ls-ej-list">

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

                    {job.is_expired && (
                      <JobStatus status="expired" />
                    )}
                  </div>

                </div>

                <div className="ls-ej-record-meta">
                  <span>{formatJobSalary(job)}</span>
                  <span>{job.vacancies} vacancies</span>

                  <span>
                    Deadline: {formatJobDate(job.application_deadline)}
                  </span>
                </div>

                {job.moderation_note && (
                  <div className="ls-ej-notice">
                    <strong>Moderator's note</strong>
                    <p>{job.moderation_note}</p>
                  </div>
                )}

                <div className="ls-ej-actions">

                  {job.recruitment_status !== "closed" && (
                    <button
                      type="button"
                      className="ls-ej-secondary"
                      disabled={busy}
                      onClick={() => setEditor(job.id)}
                    >
                      Edit Listing
                    </button>
                  )}

                  {["draft", "paused"].includes(
                    job.recruitment_status
                  ) &&
                  job.status !== "rejected" &&
                  !job.is_expired && (

                    <button
                      type="button"
                      className="ls-ej-primary"
                      disabled={busy}
                      onClick={() =>
                        updateRecruitment(job, "open")
                      }
                    >
                      Open Recruitment
                    </button>

                  )}

                  {job.recruitment_status === "open" && (
                    <button
                      type="button"
                      className="ls-ej-secondary"
                      disabled={busy}
                      onClick={() =>
                        updateRecruitment(job, "paused")
                      }
                    >
                      Pause
                    </button>
                  )}

                  {job.recruitment_status !== "closed" && (
                    <button
                      type="button"
                      className="ls-ej-secondary"
                      disabled={busy}
                      onClick={() =>
                        updateRecruitment(job, "closed")
                      }
                    >
                      Close
                    </button>
                  )}

                  {job.recruitment_status === "draft" && (
                    <button
                      type="button"
                      className="ls-ej-danger"
                      disabled={busy}
                      onClick={() => deleteDraft(job)}
                    >
                      Delete Draft
                    </button>
                  )}

                </div>

              </article>

            ))}

          </div>

          <JobPagination
            page={page}
            total={total}
            pageSize={PAGE_SIZE}
            onChange={setPage}
          />

        </>

      ) : (

        <JobEmpty
          title="No job listings"
          message="No records match the selected filters."
        />

      )}

    </div>
  );
}