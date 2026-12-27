import JobRecommendations from "../../components/jobs/JobRecommendations";
import { rememberSearch } from "../../services/jobHistory";
import { useAuth as useHistoryAuth } from "../../context/AuthContext.jsx";

import {districts as areas} from "../../state/districts.js";
import {
  useEffect,
  useRef,
  useState,
} from "react";

import { Link } from "react-router-dom";

import jobsApi from "../../services/jobsApi";

import JobCategories from "../../components/jobs/JobCategories";
import JobCard from "../../components/jobs/JobCard";

import "../../styles/jobs.css";
import "../../styles/jobDetails.css";
import "../../styles/premiumJobs.css";
import "../../styles/premiumJobStates.css";


// ==========================================
// DEFAULT CONFIGURATION
// ==========================================

const INITIAL_FILTERS = {
  search: "",
  district: "all",
  category: "",
};

const PAGE_SIZE = 6;


// ==========================================
// FORMAT STATISTICS
// ==========================================

function formatCount(value) {
  if (
    value === null ||
    value === undefined ||
    !Number.isFinite(Number(value))
  ) {
    return "—";
  }

  return Number(value).toLocaleString("en-IN");
}


// ==========================================
// STATISTICS CARD
// ==========================================

function StatCard({ icon, label, value }) {
  return (
    <div className="ls-job-stat-card">

      <span
        className="ls-job-stat-icon"
        aria-hidden="true"
      >
        {icon}
      </span>

      <div>
        <strong>{formatCount(value)}</strong>
        <p>{label}</p>
      </div>

    </div>
  );
}


// ==========================================
// MAIN JOBS HOMEPAGE
// ==========================================

export default function JobsHome() {

  const {
    user: historyUser,
    loading: historyLoading
  } = useHistoryAuth();

  // ========================================
  // PAGE DATA
  // ========================================

  const [categories, setCategories] = useState([]);
  const [statistics, setStatistics] = useState(null);

  const [jobs, setJobs] = useState([]);
  const [totalJobs, setTotalJobs] = useState(0);

  const [directoryLoading, setDirectoryLoading] =
    useState(true);

  const [jobsLoading, setJobsLoading] =
    useState(true);

  const [directoryError, setDirectoryError] =
    useState("");

  const [jobsError, setJobsError] =
    useState("");


  // ========================================
  // SEARCH AND FILTERS
  // ========================================

  const [search, setSearch] = useState("");

  const [district, setDistrict] = useState("all");

  const [filters, setFilters] = useState({
    ...INITIAL_FILTERS,
  });

  const [page, setPage] = useState(1);

  const [directoryRetry, setDirectoryRetry] =
    useState(0);

  const [jobsRetry, setJobsRetry] =
    useState(0);

  const resultsRef = useRef(null);


  // ========================================
  // LOAD CATEGORIES AND STATISTICS
  // ========================================

  useEffect(() => {

    const controller = new AbortController();

    let active = true;

    async function loadDirectory() {

      setDirectoryLoading(true);
      setDirectoryError("");

      const results = await Promise.allSettled([

        jobsApi.getCategories(
          controller.signal
        ),

        jobsApi.getStatistics(
          controller.signal
        ),

      ]);

      if (!active) return;

      const [
        categoryResult,
        statisticsResult,
      ] = results;

      const errors = [];

      if (categoryResult.status === "fulfilled") {

        setCategories(
          categoryResult.value?.categories || []
        );

      } else {

        errors.push("Job categories");

      }

      if (statisticsResult.status === "fulfilled") {

        setStatistics(
          statisticsResult.value?.statistics || null
        );

      } else {

        errors.push("Directory statistics");

      }

      if (errors.length) {

        setDirectoryError(
          `${errors.join(" and ")} could not be loaded.`
        );

      }

      setDirectoryLoading(false);

    }

    loadDirectory();

    return () => {
      active = false;
      controller.abort();
    };

  }, [directoryRetry]);


  // ========================================
  // LOAD JOB LISTINGS
  // ========================================

  useEffect(() => {

    const controller = new AbortController();

    let active = true;

    async function loadJobs() {

      setJobsLoading(true);
      setJobsError("");
      setJobs([]);

      try {

        const response = await jobsApi.getJobs({

          ...filters,

          page,

          pageSize: PAGE_SIZE,

          sort: "newest",

          signal: controller.signal,

        });

        if (!active) return;

        setJobs(response?.jobs || []);

        setTotalJobs(
          Number(response?.count) || 0
        );

      } catch (error) {

        if (
          !active ||
          error.name === "AbortError"
        ) {
          return;
        }

        setJobs([]);
        setTotalJobs(0);

        setJobsError(
          error.message ||
          "Unable to load job listings."
        );

      } finally {

        if (active) {
          setJobsLoading(false);
        }

      }

    }

    loadJobs();

    return () => {
      active = false;
      controller.abort();
    };

  }, [filters, page, jobsRetry]);


  // ========================================
  // SCROLL TO RESULTS
  // ========================================

  function scrollToResults() {

    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    resultsRef.current?.scrollIntoView({
      behavior: reduceMotion ? "auto" : "smooth",
      block: "start",
    });

  }


  // ========================================
  // SEARCH HANDLER
  // ========================================

  function handleSearch(event) {

    if (!historyLoading) {
      rememberSearch(historyUser?.id, {
        search: search.trim(),
        district,
        category: filters.category,
      });
    }

    event.preventDefault();

    setPage(1);

    setFilters((previous) => ({
      ...previous,
      search: search.trim(),
      district,
    }));

    scrollToResults();

  }


  // ========================================
  // CATEGORY FILTER
  // ========================================

  function handleCategorySelect(category) {

    setPage(1);

    setFilters((previous) => ({
      ...previous,
      category,
    }));

    scrollToResults();

  }


  // ========================================
  // DISTRICT FILTER
  // ========================================

  function handleDistrictSelect(value) {

    setDistrict(value);

    setPage(1);

    setFilters((previous) => ({
      ...previous,
      district: value,
    }));

    scrollToResults();

  }


  // ========================================
  // CLEAR FILTERS
  // ========================================

  function clearFilters() {

    setSearch("");

    setDistrict("all");

    setFilters({
      ...INITIAL_FILTERS,
    });

    setPage(1);

  }


  // ========================================
  // DISTRICT STATISTICS
  // ========================================

  function getDistrictCount(name) {

    const districts = statistics?.districts;

    if (Array.isArray(districts)) {

      return districts.find(
        (entry) =>
          entry.district === name ||
          entry.name === name ||
          entry.value === name ||
          entry.label === name
      )?.count;

    }

    return districts?.[name];

  }


  // ========================================
  // DERIVED VALUES
  // ========================================

  const activeCategory = categories.find(
    (category) =>
      category.slug === filters.category
  );

  const hasFilters = Boolean(
    filters.search ||
    filters.category ||
    filters.district !== "all"
  );

  const totalPages = Math.max(
    1,
    Math.ceil(totalJobs / PAGE_SIZE)
  );


  // ========================================
  // ADVANCED LISTINGS URL
  // STEP 23.18
  // ========================================

  const advancedParams = new URLSearchParams();

  if (filters.search) {
    advancedParams.set(
      "search",
      filters.search
    );
  }

  if (filters.district !== "all") {
    advancedParams.set(
      "district",
      filters.district
    );
  }

  if (filters.category) {
    advancedParams.set(
      "category",
      filters.category
    );
  }

  const advancedQuery = advancedParams.toString();

  const advancedListingsUrl = advancedQuery
    ? `/jobs/listings?${advancedQuery}`
    : "/jobs/listings";


  // ========================================
  // PAGE UI
  // ========================================

  return (

    <main className="ls-jobs-page">


      {/* ===================================
          HERO SECTION
      =================================== */}

      <section className="ls-jobs-hero">

        <div className="ls-jobs-container ls-jobs-hero-grid">

          <div className="ls-jobs-hero-content">

            <div className="ls-jobs-eyebrow">

              <span aria-hidden="true">✦</span>

              LOCALSETU CAREER DIRECTORY

            </div>


            <h1>

              Find Your Next Job

              <span> In Jharkhand.</span>

            </h1>


            <p className="ls-jobs-hero-description">

              Explore employment listings across
              Jharkhand, organized by
              location, industry and skills.

            </p>


            {/* ===============================
                SEARCH FORM
            =============================== */}

            <form

              className="ls-jobs-search"

              onSubmit={handleSearch}

            >

              <div className="ls-jobs-search-field">

                <label htmlFor="ls-job-search">

                  What are you looking for?

                </label>

                <input

                  id="ls-job-search"

                  type="search"

                  placeholder="Job title, skills or company"

                  value={search}

                  maxLength={150}

                  onChange={(event) =>
                    setSearch(event.target.value)
                  }

                />

              </div>


              <div className="ls-jobs-search-field ls-jobs-district-field">

                <label htmlFor="ls-job-district">

                  Location

                </label>

                <select

                  id="ls-job-district"

                  value={district}

                  onChange={(event) =>
                    setDistrict(event.target.value)
                  }

                >

                  <option value="all">
                    All districts
                  </option>

                  {areas.map(d => <option key={d} value={d}>{d}</option>)}

                </select>

              </div>


              <button

                className="ls-jobs-search-button"

                type="submit"

              >

                Search Jobs

                <span aria-hidden="true">→</span>

              </button>

            </form>


            <div className="ls-jobs-hero-features">

              <span>✓ Moderated listings</span>

              <span>✓ Local businesses</span>

              <span>✓ Privacy-focused platform</span>

            </div>

          </div>


          {/* ===============================
              HERO DISTRICT PANEL
          =============================== */}

          <aside className="ls-jobs-hero-panel">

            <div className="ls-jobs-panel-top">

              <div className="ls-jobs-panel-icon">

                💼

              </div>

              <span>

                LOCAL CAREER NETWORK

              </span>

            </div>


            <h2>

              Explore your district

            </h2>


            <p>

              Browse employment information
              from the LocalSetu directory.

            </p>


            <div style={{maxHeight:320,overflowY:"auto"}}>
            {areas.map((item) => (

              <button

                key={item}

                type="button"

                className={
                  `ls-jobs-region-row ${
                    filters.district === item
                      ? "is-selected"
                      : ""
                  }`
                }

                aria-pressed={
                  filters.district === item
                }

                onClick={() =>
                  handleDistrictSelect(item)
                }

              >

                <span

                  className="ls-jobs-region-icon"

                  aria-hidden="true"

                >

                  📍

                </span>


                <span className="ls-jobs-region-text">

                  <strong>{item}</strong>

                  <small>Jharkhand</small>

                </span>


                <strong>

                  {formatCount(
                    getDistrictCount(item)
                  )}

                </strong>

              </button>

            ))}</div>

          </aside>

        </div>

      </section>

      <JobRecommendations />



      <div className="ls-jobs-container">


        {/* =================================
            STATISTICS
        ================================= */}

        <section

          className="ls-job-stat-grid"

          aria-label="Employment directory statistics"

        >

          <StatCard

            icon="💼"

            label="Open listings"

            value={statistics?.total_jobs}

          />


          <StatCard

            icon="🏢"

            label="Employers"

            value={statistics?.total_employers}

          />


          <StatCard

            icon="🗂️"

            label="Job categories"

            value={statistics?.total_categories}

          />


          <StatCard

            icon="📍"

            label="Supported districts"

            value={areas.length}

          />

        </section>


        {/* =================================
            DIRECTORY ERROR
        ================================= */}

        {directoryError && (

          <div

            className="ls-job-error"

            role="alert"

          >

            <span>{directoryError}</span>

            <button

              type="button"

              onClick={() =>
                setDirectoryRetry(
                  (previous) => previous + 1
                )
              }

            >

              Retry

            </button>

          </div>

        )}


        {/* =================================
            JOB CATEGORIES
        ================================= */}

        <section className="ls-jobs-section">

          <div className="ls-jobs-section-heading">

            <div>

              <span className="ls-jobs-kicker">

                FIND YOUR INTEREST

              </span>


              <h2>Explore job categories</h2>


              <p>

                Discover listings organized by industry.

              </p>


              {/* NEW BROWSE ALL LISTINGS BUTTON */}

              <Link

                to="/jobs/listings"

                className="ls-job-secondary-button"

              >

                Browse All Listings →

              </Link>

            </div>


            <span className="ls-jobs-section-count">

              {directoryLoading
                ? "Loading..."
                : `${categories.length} categories`}

            </span>

          </div>


          <JobCategories

            categories={categories}

            statistics={
              Array.isArray(statistics?.categories)
                ? statistics.categories
                : []
            }

            selectedCategory={filters.category}

            onSelect={handleCategorySelect}

            loading={directoryLoading}

          />

        </section>


        {/* =================================
            JOB LISTINGS
        ================================= */}

        <section

          className="ls-jobs-section ls-jobs-results"

          ref={resultsRef}

        >

          <div className="ls-jobs-section-heading">

            <div>

              <span className="ls-jobs-kicker">

                EMPLOYMENT DIRECTORY

              </span>


              <h2>

                {hasFilters
                  ? "Search results"
                  : "Recent job listings"}

              </h2>


              <p aria-live="polite">

                {jobsLoading

                  ? "Loading listings..."

                  : jobsError

                    ? "Listings are temporarily unavailable."

                    : `${formatCount(totalJobs)} listings found`

                }

              </p>


              {/* NEW ADVANCED FILTERS BUTTON */}

              <Link

                to={advancedListingsUrl}

                className="ls-job-secondary-button"

              >

                Advanced Filters →

              </Link>

            </div>


            {/* DISTRICT TABS */}

            <div className="ls-jobs-district-tabs">

              <select aria-label="Filter jobs by district" value={filters.district}
                onChange={e=>handleDistrictSelect(e.target.value)}>
                <option value="all">All districts</option>
                {areas.map(d=><option key={d}>{d}</option>)}
              </select>
            </div>

          </div>


          {/* ===============================
              ACTIVE FILTERS
          =============================== */}

          {hasFilters && (

            <div className="ls-jobs-active-filters">

              {filters.search && (

                <span>

                  Search: {filters.search}

                </span>

              )}


              {filters.district !== "all" && (

                <span>

                  {filters.district}

                </span>

              )}


              {filters.category && (

                <span>

                  {activeCategory?.name ||
                    filters.category}

                </span>

              )}


              <button

                type="button"

                onClick={clearFilters}

              >

                Clear filters ×

              </button>

            </div>

          )}


          {/* ===============================
              LOADING STATE
          =============================== */}

          {jobsLoading ? (

            <div

              className="ls-job-card-grid"

              role="status"

              aria-label="Loading job listings"

            >

              {Array.from(
                { length: PAGE_SIZE },
                (_, index) => (

                  <div

                    key={index}

                    className="ls-job-card-skeleton ls-job-skeleton"

                  />

                )
              )}

            </div>


          ) : jobsError ? (


            /* =============================
                ERROR STATE
            ============================= */

            <div

              className="ls-job-empty"

              role="alert"

            >

              <div className="ls-job-empty-icon">

                ⚠

              </div>


              <h3>Unable to load listings</h3>


              <p>{jobsError}</p>


              <button

                className="ls-jobs-primary-button"

                type="button"

                onClick={() =>
                  setJobsRetry(
                    (previous) => previous + 1
                  )
                }

              >

                Try again

              </button>


              {page > 1 && (

                <button

                  type="button"

                  className="ls-job-secondary-button"

                  onClick={() => setPage(1)}

                >

                  Return to first page

                </button>

              )}

            </div>


          ) : jobs.length ? (


            /* =============================
                JOB CARDS
            ============================= */

            <>

              <div className="ls-job-card-grid">

                {jobs.map((job) => (

                  <JobCard

                    key={job.id}

                    job={job}

                  />

                ))}

              </div>


              {/* ===========================
                  PAGINATION
              =========================== */}

              {totalPages > 1 && (

                <nav

                  className="ls-jobs-pagination"

                  aria-label="Job listings pagination"

                >

                  <button

                    type="button"

                    disabled={page <= 1}

                    onClick={() => {

                      setPage(
                        (previous) =>
                          Math.max(1, previous - 1)
                      );

                      scrollToResults();

                    }}

                  >

                    ← Previous

                  </button>


                  <span>

                    Page {page} of {totalPages}

                  </span>


                  <button

                    type="button"

                    disabled={page >= totalPages}

                    onClick={() => {

                      setPage(
                        (previous) =>
                          Math.min(
                            totalPages,
                            previous + 1
                          )
                      );

                      scrollToResults();

                    }}

                  >

                    Next →

                  </button>

                </nav>

              )}

            </>


          ) : (


            /* =============================
                EMPTY STATE
            ============================= */

            <div className="ls-job-empty">

              <div className="ls-job-empty-icon">

                💼

              </div>


              <h3>No listings found</h3>


              <p>

                {hasFilters

                  ? "Try changing your search or district."

                  : "Published vacancies will appear here when available."

                }

              </p>


              {hasFilters && (

                <button

                  className="ls-jobs-primary-button"

                  type="button"

                  onClick={clearFilters}

                >

                  Clear filters

                </button>

              )}

            </div>

          )}


        </section>


        {/* =================================
            EMPLOYMENT SAFETY NOTICE
        ================================= */}

        <section className="ls-jobs-safety">

          <div

            className="ls-jobs-safety-icon"

            aria-hidden="true"

          >

            🛡️

          </div>


          <div>

            <h3>Safe and responsible recruitment</h3>


            <p>

              Never pay recruitment fees or share banking
              credentials with an employer. Directory
              moderation does not guarantee an employer's
              legitimacy. Employment application and
              resume-sharing features remain unavailable
              until eligibility verification and safety
              systems are ready.

            </p>

          </div>

        </section>

      </div>

    </main>

  );

}