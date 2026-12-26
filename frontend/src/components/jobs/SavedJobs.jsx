import {districts as areas} from "../../state/districts.js";
import { useCallback, useState } from "react";

import jobsApi from "../../services/jobsApi";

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


export default function SavedJobs() {
  const [page, setPage] = useState(1);
  const [district, setDistrict] = useState("all");

  const [removingId, setRemovingId] = useState(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");


  const load = useCallback(
    async (signal) => {
      const [list, ids] = await Promise.all([

        jobsApi.getSavedJobs({
          district,
          page,
          pageSize: PAGE_SIZE,
          signal,
        }),

        jobsApi.getSavedJobIds(signal),

      ]);

      return { list, ids };
    },
    [district, page]
  );

  const state = useJobData(load);

  const records = state.data?.list?.saved_jobs || [];

  const unavailableIds =
    state.data?.ids?.unavailable_job_ids || [];

  const total = Number(state.data?.list?.count) || 0;


  async function removeJob(jobId) {
    if (removingId !== null) return;

    setRemovingId(jobId);
    setError("");
    setMessage("");

    try {
      await jobsApi.removeSavedJob(jobId);

      setMessage("Listing removed from saved records.");

      setPage(1);
      state.retry();

    } catch (error) {
      setError(
        error.message || "Unable to remove saved listing."
      );
    } finally {
      setRemovingId(null);
    }
  }


  return (
    <div className="ls-ej-stack">

      <section className="ls-ej-panel">

        <div className="ls-ej-panel-heading">

          <div>
            <h3>Saved Jobs</h3>
            <p>Manage your existing bookmarked records.</p>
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

          Filter by district

          <select
            value={district}
            onChange={(event) => {
              setDistrict(event.target.value);
              setPage(1);
            }}
          >
            <option value="all">All districts</option>
            {areas.map(d => <option key={d} value={d}>{d}</option>)}
          </select>

        </label>

      </section>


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

        <p role="status">Loading saved listings...</p>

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

      ) : (

        <>

          {records.length ? (

            <>

              <div className="ls-js-saved-grid">

                {records.map((record) => {
                  const job = record.job;

                  if (!job) return null;

                  return (

                    <article
                      key={record.id}
                      className="ls-ej-panel"
                    >

                      <div className="ls-ej-panel-heading">

                        <div className="ls-js-feature-icon">
                          🔖
                        </div>

                        <span className="ls-js-saved-label">
                          Saved record
                        </span>

                      </div>

                      <h3>{job.title}</h3>

                      <p className="ls-ej-muted">
                        {job.employer_name}
                        {" · "}
                        {job.district}
                      </p>

                      <div className="ls-js-salary">
                        {formatJobSalary(job)}
                      </div>

                      <div className="ls-ej-record-meta">

                        <span>
                          {job.employment_type_label}
                        </span>

                        <span>
                          {job.work_mode_label}
                        </span>

                      </div>

                      <p className="ls-ej-muted">
                        Saved on: {formatJobDate(record.created_at)}
                      </p>

                      <button
                        type="button"
                        className="ls-ej-danger"
                        disabled={removingId !== null}
                        onClick={() => removeJob(job.id)}
                      >
                        {removingId === job.id
                          ? "Removing..."
                          : "Remove Saved Listing"}
                      </button>

                    </article>

                  );
                })}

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
              title="No available saved listings"
              message="No saved records match your current filters."
            />

          )}


          {unavailableIds.length > 0 && (

            <section className="ls-ej-panel">

              <h3>
                Unavailable Records ({unavailableIds.length})
              </h3>

              <p className="ls-ej-muted">
                These saved listings are no longer publicly
                available. You can remove their bookmarks.
              </p>

              {unavailableIds.map((id) => (

                <div
                  className="ls-js-document"
                  key={id}
                >

                  <div className="ls-js-document-info">
                    <strong>Listing #{id}</strong>
                    <p>Currently unavailable</p>
                  </div>

                  <button
                    type="button"
                    className="ls-ej-danger"
                    disabled={removingId !== null}
                    onClick={() => removeJob(id)}
                  >
                    {removingId === id
                      ? "Removing..."
                      : "Remove"}
                  </button>

                </div>

              ))}

            </section>

          )}

        </>

      )}

    </div>
  );
}