import EmployerActions, {
  employerInitials,
} from "../../components/jobs/EmployerActions";

import { useCallback } from "react";

import {
  Link,
  useParams,
  useSearchParams,
} from "react-router-dom";

import jobsApi from "../../services/jobsApi";

import JobCard from "../../components/jobs/JobCard";

import {
  useJobData,
  JobLoading,
  JobError,
  JobEmpty,
  JobPagination,
  JobSafetyNotice,
} from "../../components/jobs/JobShared";

import "../../styles/jobs.css";
import "../../styles/jobDetails.css";
import "../../styles/premiumJobs.css";
import "../../styles/premiumEmployer.css";
import "../../styles/premiumJobStates.css";


const PAGE_SIZE = 12;


export default function EmployerDetails() {
  const { employerId } = useParams();

  const [params, setParams] = useSearchParams();

  const sortOptions = [
    "newest",
    "oldest",
    "salary_high",
    "salary_low",
    "deadline",
    "title_asc",
  ];

  const requestedSort = params.get("sort");

  const jobSort = sortOptions.includes(requestedSort)
    ? requestedSort
    : "newest";

  function changeJobSort(event) {
    const next = new URLSearchParams(params);

    next.set("sort", event.target.value);
    next.delete("page");

    setParams(next);
  }

  const rawPage = Number(params.get("page") || 1);

  const page =
    Number.isSafeInteger(rawPage) && rawPage > 0
      ? rawPage
      : 1;


  // ========================================
  // LOAD EMPLOYER PROFILE
  // ========================================

  const loadEmployer = useCallback(
    (signal) =>
      jobsApi.getEmployer(employerId, signal),
    [employerId]
  );

  const employerState = useJobData(loadEmployer);


  // ========================================
  // LOAD EMPLOYER JOBS
  // ========================================

  const loadJobs = useCallback(
    (signal) =>
      jobsApi.getEmployerJobs(employerId, {
        page,
        pageSize: PAGE_SIZE,
        sort: jobSort,
        signal,
      }),
    [employerId, page, jobSort]
  );

  const jobsState = useJobData(loadJobs);

  const employer = employerState.data?.employer;

  const jobs = jobsState.data?.jobs || [];

  const total = Number(jobsState.data?.count) || 0;


  function changePage(nextPage) {
    const next = new URLSearchParams(params);

    if (nextPage === 1) {
      next.delete("page");
    } else {
      next.set("page", String(nextPage));
    }

    setParams(next);

    window.scrollTo({
      top: 0,
      behavior: "auto",
    });
  }


  if (
    employerState.loading ||
    (employer && String(employer.id) !== employerId)
  ) {
    return (
      <main className="ls-jobs-page ls-employer-premium">
        <div className="ls-jobs-container ls-job-inner-content">
          <JobLoading count={2} />
        </div>
      </main>
    );
  }


  if (employerState.error || !employer) {
    return (
      <main className="ls-jobs-page ls-employer-premium">
        <div className="ls-jobs-container ls-job-inner-content">

          <JobError
            message={
              employerState.error ||
              "This employer is unavailable."
            }
            onRetry={employerState.retry}
          />

          <Link
            to="/jobs/listings"
            className="ls-job-secondary-button"
          >
            ← Back to directory
          </Link>

        </div>
      </main>
    );
  }


  return (
    <main className="ls-jobs-page ls-employer-premium">

      <section className="ls-job-inner-hero">
        <div className="ls-jobs-container">

          <div className="ls-job-breadcrumb">
            <Link to="/jobs">Jobs</Link>
            <span>/</span>
            <Link to="/jobs/listings">Listings</Link>
            <span>/</span>
            <span>Employer</span>
          </div>

          <div className="ls-job-employer-hero">

            <div className="ls-job-employer-symbol">{employerInitials(employer.business_name)}</div>

            <div>
              <span className="ls-jobs-eyebrow">
                EMPLOYER PROFILE
              </span>

              <h1>{employer.business_name}</h1>

              <p>
                {[employer.town, employer.district]
                  .filter(Boolean)
                  .join(", ")}
              </p>
            </div>

          </div>

        </div>
      </section>


      <div className="ls-jobs-container">

        <div className="ls-job-detail-layout">

          <section className="ls-job-detail-panel">

            <h2>About the Company</h2>

            <p className="ls-job-detail-description">
              {employer.company_overview ||
                "Company overview is not available."}
            </p>

            <div className="ls-job-overview-grid">

              <div className="ls-job-detail-item">
                <span>Industry</span>

                <strong>
                  {employer.industry || "Not specified"}
                </strong>
              </div>

              <div className="ls-job-detail-item">
                <span>Company size</span>

                <strong>
                  {employer.company_size || "Not specified"}
                </strong>
              </div>

              <div className="ls-job-detail-item">
                <span>Established</span>

                <strong>
                  {employer.established_year ||
                    "Not specified"}
                </strong>
              </div>

              <div className="ls-job-detail-item">
                <span>District</span>

                <strong>
                  {employer.district}
                </strong>
              </div>

            </div>

          </section>


          <aside className="ls-job-detail-panel">

            <span className="ls-jobs-kicker">
              CAREER OPPORTUNITIES
            </span>

            <div className="ls-job-employer-count">
              {employerState.data?.open_job_count ?? "—"}
            </div>

            <h3>Published listings</h3>

            <EmployerActions
              employer={employer}
              count={employerState.data?.open_job_count}
            />

            <p className="ls-job-muted">
              Currently available records in
              the LocalSetu directory.
            </p>

          </aside>

        </div>


        <section
          className="ls-jobs-section"
          id="employer-vacancies"
          tabIndex={-1}
        >

          <div className="ls-employer-sort">

            <label htmlFor="employer-job-sort">
              Sort opportunities
            </label>

            <select
              id="employer-job-sort"
              value={jobSort}
              onChange={changeJobSort}
            >
              <option value="newest">
                Newest First
              </option>

              <option value="oldest">
                Oldest First
              </option>

              <option value="salary_high">
                Salary: High to Low
              </option>

              <option value="salary_low">
                Salary: Low to High
              </option>

              <option value="deadline">
                Application Deadline
              </option>

              <option value="title_asc">
                Job Title: A to Z
              </option>
            </select>

          </div>

          <div className="ls-jobs-section-heading">
            <div>
              <span className="ls-jobs-kicker">
                COMPANY LISTINGS
              </span>

              <h2>Current Job Opportunities</h2>

              <p>
                {jobsState.loading
                  ? "Loading..."
                  : jobsState.error
                    ? "Listings unavailable"
                    : `${total} listings`}
              </p>
            </div>
          </div>


          {jobsState.loading ? (

            <JobLoading />

          ) : jobsState.error ? (

            <>
              <JobError
                message={jobsState.error}
                onRetry={jobsState.retry}
              />

              {page > 1 && (
                <button
                  type="button"
                  className="ls-job-secondary-button"
                  onClick={() => changePage(1)}
                >
                  Return to first page
                </button>
              )}
            </>

          ) : jobs.length ? (

            <>

              <div className="ls-job-card-grid">

                {jobs.map((job) => (
                  <JobCard
                    key={job.id}
                    job={job}
                  />
                ))}

              </div>

              <JobPagination
                page={page}
                total={total}
                pageSize={PAGE_SIZE}
                onChange={changePage}
              />

            </>

          ) : (

            <JobEmpty
              title="No published vacancies"
              message="This employer has no available listings."
            />

          )}

        </section>

        <JobSafetyNotice />

      </div>

    </main>
  );
}