import { rememberSearch } from "../../services/jobHistory";
import { useAuth as useHistoryAuth } from "../../context/AuthContext.jsx";

import JobQuickFilters from "../../components/jobs/JobQuickFilters";
import { useCallback } from "react";

import {
  Link,
  useSearchParams,
} from "react-router-dom";

import jobsApi from "../../services/jobsApi";

import JobCard from "../../components/jobs/JobCard";

import JobFilters, {
  DEFAULT_JOB_FILTERS,
  JOB_SORT_OPTIONS,
} from "../../components/jobs/JobFilters";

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
import "../../styles/premiumJobStates.css";


const PAGE_SIZE = 12;


function readFilters(params) {
  return Object.fromEntries(
    Object.entries(DEFAULT_JOB_FILTERS).map(
      ([key, defaultValue]) => [
        key,
        params.get(key) ?? defaultValue,
      ]
    )
  );
}


export default function JobListings() {

  const {
    user: historyUser,
    loading: historyLoading
  } = useHistoryAuth();
  const [params, setParams] = useSearchParams();

  const query = params.toString();

  const filters = readFilters(params);

  const rawPage = Number(params.get("page") || 1);

  const page =
    Number.isSafeInteger(rawPage) && rawPage > 0
      ? rawPage
      : 1;


  // ========================================
  // LOAD CATEGORIES
  // ========================================

  const loadCategories = useCallback(
    (signal) => jobsApi.getCategories(signal),
    []
  );

  const categoryState = useJobData(loadCategories);


  // ========================================
  // LOAD FILTERED LISTINGS
  // ========================================

  const loadJobs = useCallback(
    (signal) => {
      const currentParams = new URLSearchParams(query);

      return jobsApi.getJobs({
        ...readFilters(currentParams),
        page,
        pageSize: PAGE_SIZE,
        signal,
      });
    },
    [query, page]
  );

  const {
    data,
    loading,
    error,
    retry,
  } = useJobData(loadJobs);

  const jobs = data?.jobs || [];

  const total = Number(data?.count) || 0;

  const categories =
    categoryState.data?.categories || [];


  // ========================================
  // UPDATE URL FILTERS
  // ========================================

  function updateFilters(values) {

    if (!historyLoading) {
      rememberSearch(historyUser?.id, values);
    }
    const next = new URLSearchParams();

    Object.entries(DEFAULT_JOB_FILTERS).forEach(
      ([key, defaultValue]) => {
        const value = String(
          values[key] ?? defaultValue
        );

        if (value !== defaultValue && value !== "") {
          next.set(key, value);
        }
      }
    );

    setParams(next);
  }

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

  function resetFilters() {
    setParams(new URLSearchParams());
  }


  // ========================================
  // PAGE UI
  // ========================================

  return (
    <main className="ls-jobs-page">

      <section className="ls-job-inner-hero">
        <div className="ls-jobs-container">

          <div className="ls-job-breadcrumb">
            <Link to="/">Home</Link>
            <span>/</span>
            <Link to="/jobs">Jobs</Link>
            <span>/</span>
            <span>Listings</span>
          </div>

          <span className="ls-jobs-eyebrow">
            LOCALSETU EMPLOYMENT DIRECTORY
          </span>

          <h1>Explore Job Listings</h1>

          <p>
            Browse employment information across
            Jharkhand.
          </p>

        </div>
      </section>


      <div className="ls-jobs-container">

        <div className="ls-job-directory-layout">

          {/* FILTER SIDEBAR */}

          <aside className="ls-job-filter-sidebar">

            {categoryState.error && (
              <JobError
                message="Job categories could not be loaded."
                onRetry={categoryState.retry}
              />
            )}

            <JobFilters
              key={query}
              values={filters}
              categories={categories}
              onApply={updateFilters}
              onReset={resetFilters}
            />

          </aside>


          {/* MAIN LISTINGS */}

          <section className="ls-job-directory-main">

            <JobQuickFilters
              filters={filters}
              onChange={updateFilters}
              onReset={resetFilters}
            />

            <div className="ls-job-results-toolbar">

              <div>
                <h2>Job listings</h2>

                <p aria-live="polite">
                  {loading
                    ? "Loading listings..."
                    : error
                      ? "Listings unavailable"
                      : `${total.toLocaleString("en-IN")} listings found`}
                </p>
              </div>

              <label className="ls-job-sort">
                <span>Sort by</span>

                <select
                  value={filters.sort}
                  onChange={(event) =>
                    updateFilters({
                      ...filters,
                      sort: event.target.value,
                    })
                  }
                >
                  {JOB_SORT_OPTIONS.map(
                    ([value, label]) => (
                      <option
                        key={value}
                        value={value}
                      >
                        {label}
                      </option>
                    )
                  )}
                </select>
              </label>

            </div>


            {loading ? (

              <JobLoading count={6} />

            ) : error ? (

              <>
                <JobError
                  message={error}
                  onRetry={retry}
                />

                <button
                  type="button"
                  className="ls-job-secondary-button"
                  onClick={resetFilters}
                >
                  Reset filters
                </button>
              </>

            ) : jobs.length ? (

              <>

                <div className="ls-job-card-grid ls-job-directory-grid">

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

              <JobEmpty message="No published listings match these filters.">

                <button
                  type="button"
                  className="ls-jobs-primary-button"
                  onClick={resetFilters}
                >
                  Clear filters
                </button>

              </JobEmpty>

            )}

          </section>

        </div>

        <JobSafetyNotice />

      </div>

    </main>
  );
}