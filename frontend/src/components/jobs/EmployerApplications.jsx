import { useCallback, useState } from "react";

import employerJobsApi from "../../services/employerJobsApi";

import ApplicantDetails from "./ApplicantDetails";
import JobStatus from "./JobStatus";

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


export default function EmployerApplications() {
  const [status, setStatus] = useState("all");
  const [page, setPage] = useState(1);

  const [selectedId, setSelectedId] = useState(null);


  const load = useCallback(
    (signal) =>
      employerJobsApi.getApplications({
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
      <ApplicantDetails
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
            <h3>Application Records</h3>

            <p>
              Authorized records associated with your listings.
            </p>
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
          New application submissions and resume-sharing
          features remain disabled.
        </div>

        <label className="ls-ej-field">
          Filter by status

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

        <p role="status">Loading application records...</p>

      ) : state.error ? (

        <JobError
          message={state.error}
          onRetry={state.retry}
        />

      ) : applications.length ? (

        <>

          <section className="ls-ej-panel ls-ej-table-wrapper">

            <table className="ls-ej-table">

              <thead>
                <tr>
                  <th>Reference</th>
                  <th>Job Title</th>
                  <th>Qualification</th>
                  <th>Experience</th>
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

                    <td>
                      {item.qualification_label || "—"}
                    </td>

                    <td>
                      {item.experience_months ?? 0} months
                    </td>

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
          message="There are no matching records available."
        />

      )}

    </div>
  );
}
