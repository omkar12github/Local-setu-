import {districts as areas} from "../../state/districts.js";
import { useCallback, useState } from "react";

import adminJobsApi from "../../services/adminJobsApi";

import JobStatus from "./JobStatus";

import {
  useJobData,
  JobError,
  JobEmpty,
  JobPagination,
} from "./JobShared";


const PAGE_SIZE = 12;


function EmployerRecord({ employerId, onBack }) {

  const load = useCallback(
    (signal) =>
      adminJobsApi.getEmployer(employerId, signal),
    [employerId]
  );

  const state = useJobData(load);

  const employer = state.data?.employer;
  const statistics = state.data?.statistics;

  return (
    <div className="ls-ej-stack">

      <button
        type="button"
        className="ls-ej-secondary"
        onClick={onBack}
      >
        ← Back to Employers
      </button>

      {state.loading ? (

        <p>Loading employer details...</p>

      ) : state.error || !employer ? (

        <JobError
          message={state.error || "Employer unavailable."}
          onRetry={state.retry}
        />

      ) : (

        <>

          <section className="ls-ej-panel">

            <div className="ls-ej-panel-heading">
              <div>
                <h3>{employer.business_name}</h3>
                <p>Employer #{employer.id}</p>
              </div>

              <JobStatus status={employer.business_status} />
            </div>

            <div className="ls-aj-info-grid">

              {[
                ["Industry", employer.industry],
                ["Business category", employer.business_category],
                ["District", employer.district],
                ["Town", employer.town],
                ["Company size", employer.company_size],
                ["Established year", employer.established_year],
                ["Business ID", employer.business_id],
                ["Owner ID", employer.owner_id],
                [
                  "Employer profile",
                  employer.is_active ? "Active" : "Inactive",
                ],
                [
                  "Owner account",
                  state.data?.owner_active ? "Active" : "Inactive",
                ],
              ].map(([label, value]) => (

                <div key={label} className="ls-aj-info-item">
                  <span>{label}</span>
                  <strong>{value || "Not specified"}</strong>
                </div>

              ))}

            </div>

            <h4>Company Overview</h4>

            <p className="ls-ej-copy">
              {employer.company_overview || "Not provided"}
            </p>

            {employer.business_review_note && (
              <div className="ls-ej-notice">
                <strong>Business Review Note</strong>
                <p>{employer.business_review_note}</p>
              </div>
            )}

          </section>

          <section className="ls-ej-panel">

            <h3>Employer Statistics</h3>

            <div className="ls-aj-info-grid">

              {[
                ["Total jobs", "total"],
                ["Pending jobs", "pending"],
                ["Approved jobs", "approved"],
                ["Rejected jobs", "rejected"],
                ["Published jobs", "published"],
                ["Applications", "applications"],
                ["Reports", "reports"],
              ].map(([label, key]) => (

                <div key={key} className="ls-aj-info-item">
                  <span>{label}</span>
                  <strong>{statistics?.[key] ?? "—"}</strong>
                </div>

              ))}

            </div>

          </section>

          <div className="ls-ej-notice">
            Employer monitoring is read-only here. Use the
            existing Business Management section for
            business approval decisions.
          </div>

        </>

      )}

    </div>
  );
}


export default function AdminJobEmployers() {

  const [search, setSearch] = useState("");
  const [appliedSearch, setAppliedSearch] = useState("");
  const [district, setDistrict] = useState("all");
  const [status, setStatus] = useState("all");
  const [page, setPage] = useState(1);
  const [selectedId, setSelectedId] = useState(null);


  const load = useCallback(
    (signal) =>
      adminJobsApi.getEmployers({
        search: appliedSearch,
        district,
        business_status: status,
        page,
        pageSize: PAGE_SIZE,
        signal,
      }),
    [appliedSearch, district, status, page]
  );

  const state = useJobData(load);

  const employers = state.data?.employers || [];


  if (selectedId !== null) {
    return (
      <EmployerRecord
        key={selectedId}
        employerId={selectedId}
        onBack={() => {
          setSelectedId(null);
          state.retry();
        }}
      />
    );
  }


  return (
    <div className="ls-ej-stack">

      <section className="ls-ej-panel">

        <div className="ls-ej-panel-heading">
          <div>
            <h3>Employer Management</h3>
            <p>Monitor registered employer profiles.</p>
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
            aria-label="Search employers"
            placeholder="Search employers"
            value={search}
            maxLength={100}
            onChange={(event) =>
              setSearch(event.target.value)
            }
          />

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

          <select
            aria-label="Business approval status"
            value={status}
            onChange={(event) => {
              setStatus(event.target.value);
              setPage(1);
            }}
          >
            <option value="all">All approval statuses</option>
            <option value="pending">Pending</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
          </select>

          <button type="submit" className="ls-ej-primary">
            Search
          </button>

        </form>

      </section>


      {state.loading ? (

        <p role="status">Loading employers...</p>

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

      ) : employers.length ? (

        <>

          <section className="ls-ej-panel ls-ej-table-wrapper">

            <table className="ls-ej-table">

              <thead>
                <tr>
                  <th>Employer</th>
                  <th>Industry</th>
                  <th>District</th>
                  <th>Business Status</th>
                  <th>Profile Status</th>
                  <th>Action</th>
                </tr>
              </thead>

              <tbody>

                {employers.map((item) => (

                  <tr key={item.id}>

                    <td>
                      <strong>{item.business_name}</strong>
                    </td>

                    <td>{item.industry || "—"}</td>

                    <td>{item.district}</td>

                    <td>
                      <JobStatus status={item.business_status} />
                    </td>

                    <td>
                      <JobStatus
                        status={
                          item.is_active ? "active" : "inactive"
                        }
                      />
                    </td>

                    <td>
                      <button
                        type="button"
                        className="ls-ej-secondary"
                        onClick={() => setSelectedId(item.id)}
                      >
                        View Details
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
          title="No employers found"
          message="No employer profiles match your filters."
        />

      )}

    </div>
  );
}