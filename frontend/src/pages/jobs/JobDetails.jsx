import { useEffect as useHistoryEffect } from "react";
import { useAuth as useHistoryAuth } from "../../context/AuthContext.jsx";
import { rememberJob } from "../../services/jobHistory";

import SaveJobButton from "../../components/jobs/SaveJobButton";
import JobHighlights from "../../components/jobs/JobHighlights";
import { useCallback } from "react";

import {
  Link,
  useParams,
} from "react-router-dom";


// ==========================================
// API SERVICES
// ==========================================

import jobsApi from "../../services/jobsApi";


// ==========================================
// JOB COMPONENTS
// ==========================================

import JobCard, {
  formatJobSalary,
  formatJobDate,
} from "../../components/jobs/JobCard";

import {
  useJobData,
  JobLoading,
  JobError,
  JobSafetyNotice,
} from "../../components/jobs/JobShared";

import ReportJobForm from "../../components/jobs/ReportJobForm";


// ==========================================
// STYLES
// ==========================================

import "../../styles/jobs.css";
import "../../styles/jobDetails.css";
import "../../styles/premiumJobs.css";
import "../../styles/employerDashboard.css";
import "../../styles/jobSeekerDashboard.css";
import "../../styles/premiumJobStates.css";


// ==========================================
// DETAIL ITEM
// ==========================================

function DetailItem({ label, value }) {
  return (
    <div className="ls-job-detail-item">

      <span>{label}</span>

      <strong>
        {value ?? "Not specified"}
      </strong>

    </div>
  );
}


// ==========================================
// DETAIL SECTION
// ==========================================

function DetailSection({ title, content }) {

  if (!content) {
    return null;
  }

  return (
    <section className="ls-job-detail-panel">

      <h2>{title}</h2>

      <p className="ls-job-detail-description">
        {content}
      </p>

    </section>
  );
}


// ==========================================
// MAIN JOB DETAILS PAGE
// ==========================================

export default function JobDetails() {

  const { jobId } = useParams();


  // ========================================
  // LOAD JOB DETAILS
  // ========================================

  const loadJob = useCallback(
    (signal) => jobsApi.getJob(jobId, signal),
    [jobId]
  );

  const {
    data,
    loading,
    error,
    retry,
  } = useJobData(loadJob);


  // ========================================
  // RESPONSE DATA
  // ========================================

  const job = data?.job;

  const employer = data?.employer;

  const relatedJobs = data?.related_jobs || [];

  const {
    user: historyUser,
    loading: historyLoading
  } = useHistoryAuth();

  useHistoryEffect(() => {

    if (
      !historyLoading &&
      job?.id &&
      String(job.id) === String(jobId)
    ) {
      rememberJob(historyUser?.id, job);
    }

  }, [
    job,
    jobId,
    historyUser?.id,
    historyLoading
  ]);


  // ========================================
  // LOADING STATE
  // ========================================

  if (
    loading ||
    (job && String(job.id) !== jobId)
  ) {

    return (

      <main className="ls-jobs-page">

        <div className="ls-jobs-container ls-job-inner-content">

          <JobLoading count={2} />

        </div>

      </main>

    );

  }


  // ========================================
  // ERROR STATE
  // ========================================

  if (error || !job) {

    return (

      <main className="ls-jobs-page">

        <div className="ls-jobs-container ls-job-inner-content">

          <JobError
            message={
              error ||
              "This listing is unavailable."
            }
            onRetry={retry}
          />

          <Link
            className="ls-job-secondary-button"
            to="/jobs/listings"
          >

            ← Back to listings

          </Link>

        </div>

      </main>

    );

  }


  const minimumAge = Math.max(
    18,
    Number(job.minimum_age) || 18
  );


  // ========================================
  // PAGE UI
  // ========================================

  return (

    <main className="ls-jobs-page">


      {/* ==================================
                  LISTING HEADER
      ================================== */}

      <section className="ls-job-inner-hero">

        <div className="ls-jobs-container">


          {/* BREADCRUMB */}

          <div className="ls-job-breadcrumb">

            <Link to="/">Home</Link>

            <span>/</span>

            <Link to="/jobs">Jobs</Link>

            <span>/</span>

            <Link to="/jobs/listings">
              Listings
            </Link>

            <span>/</span>

            <span>Details</span>

          </div>


          {/* JOB CATEGORY */}

          <span className="ls-jobs-eyebrow">

            {job.category?.name || "Employment"}

          </span>


          {/* JOB TITLE */}

          <h1>{job.title}</h1>


          {/* EMPLOYER AND LOCATION */}

          <p>

            {job.employer_name || "Employer"}

            {" · "}

            {[job.town, job.district]
              .filter(Boolean)
              .join(", ")}

          </p>


          {/* JOB TAGS */}

          <div className="ls-job-hero-tags">

            {job.employment_type_label && (
              <span>
                {job.employment_type_label}
              </span>
            )}

            {job.work_mode_label && (
              <span>
                {job.work_mode_label}
              </span>
            )}

            <span>
              {minimumAge}+ eligibility
            </span>

          </div>

        </div>

      </section>


      <div className="ls-jobs-container">

        <div className="ls-job-detail-layout">


          {/* ==================================
                      LEFT COLUMN
          ================================== */}

          <div className="ls-job-detail-main">


            {/* JOB OVERVIEW */}

            <section className="ls-job-detail-panel">

              <h2>Job Overview</h2>

              <div className="ls-job-overview-grid">

                <DetailItem
                  label="Employment type"
                  value={job.employment_type_label}
                />

                <DetailItem
                  label="Work mode"
                  value={job.work_mode_label}
                />

                <DetailItem
                  label="Qualification"
                  value={job.qualification_label}
                />

                <DetailItem
                  label="Experience"
                  value={job.experience_label}
                />

                <DetailItem
                  label="Advertised vacancies"
                  value={job.vacancies}
                />

                <DetailItem
                  label="Minimum eligible age"
                  value={`${minimumAge} years`}
                />

                <DetailItem
                  label="Location"
                  value={
                    job.work_location ||
                    job.town ||
                    job.district
                  }
                />

                <DetailItem
                  label="Listing created"
                  value={formatJobDate(job.created_at)}
                />

                <DetailItem
                  label="Application deadline"
                  value={
                    formatJobDate(
                      job.application_deadline
                    )
                  }
                />

                <DetailItem
                  label="Resume requirement"
                  value={
                    job.resume_required
                      ? "Required for future application workflow"
                      : "Not required"
                  }
                />

              </div>

            </section>


            {/* JOB DESCRIPTION */}

            <DetailSection
              title="Job Description"
              content={job.description}
            />


            {/* RESPONSIBILITIES */}

            <DetailSection
              title="Responsibilities"
              content={job.responsibilities}
            />


            {/* REQUIREMENTS */}

            <DetailSection
              title="Requirements"
              content={job.requirements}
            />


            {/* REQUIRED SKILLS */}

            <DetailSection
              title="Required Skills"
              content={job.skills}
            />


            {/* BENEFITS */}

            <DetailSection
              title="Benefits"
              content={job.benefits}
            />

          </div>


          {/* ==================================
                      RIGHT COLUMN
          ================================== */}

          <aside className="ls-job-detail-sidebar">


            {/* ==================================
                        SALARY INFORMATION
            ================================== */}

            <section className="ls-job-detail-panel">

              <span className="ls-jobs-kicker">

                ADVERTISED COMPENSATION

              </span>


              <h2 className="ls-job-detail-salary">

                {formatJobSalary(job)}

              </h2>


              <p className="ls-job-muted">

                Salary information supplied by
                the listing employer.

              </p>


              <JobHighlights
                job={job}
                detailed={true}
              />

              <SaveJobButton jobId={job.id} />

              <Link
                to="/jobs/applications"
                className="ls-job-secondary-button"
              >
                Track My Applications
              </Link>

              {/* APPLICATION AVAILABILITY */}

              <div className="ls-job-access-notice">

                <strong>
                  Applications unavailable
                </strong>

                <p>

                  The application system remains
                  disabled pending eligibility
                  verification and safety checks.

                </p>

              </div>

            </section>


            {/* ==================================
                      EMPLOYER INFORMATION
            ================================== */}

            <section className="ls-job-detail-panel">

              <div
                className="ls-job-employer-symbol"
                aria-hidden="true"
              >

                🏢

              </div>


              <span className="ls-jobs-kicker">

                EMPLOYER INFORMATION

              </span>


              <h2>

                {job.employer_name || "Employer"}

              </h2>


              <p className="ls-job-muted">

                {employer?.industry ||
                  employer?.business_category ||
                  "Local business"}

              </p>


              <p className="ls-job-detail-description">

                {employer?.company_overview ||
                  "Employer profile information."}

              </p>


              {job.employer_id && (

                <Link
                  className="ls-job-secondary-button"
                  to={`/jobs/employers/${job.employer_id}`}
                >

                  View Employer Profile →

                </Link>

              )}

            </section>


            {/* ==================================
                      REPORT THIS LISTING
                      STEP 23.20 - NEW
            ================================== */}

            <section className="ls-job-detail-panel ls-employer-jobs">

              <span className="ls-jobs-kicker">

                COMMUNITY SAFETY

              </span>


              <h2>Report This Listing</h2>


              <p className="ls-job-muted">

                Help maintain a responsible employment
                directory by reporting suspicious,
                misleading or inappropriate listings.

              </p>


              <ReportJobForm
                key={job.id}
                jobId={job.id}
              />

            </section>


            {/* ==================================
                        BACK TO LISTINGS
            ================================== */}

            <section className="ls-job-detail-panel">

              <h2>Employment Directory</h2>

              <p className="ls-job-muted">

                Return to the directory to view
                other published records.

              </p>

              <Link
                to="/jobs/listings"
                className="ls-job-secondary-button"
              >

                ← Back to All Listings

              </Link>

            </section>

          </aside>

        </div>


        {/* ==================================
                    RELATED LISTINGS
        ================================== */}

        {relatedJobs.length > 0 && (

          <section className="ls-jobs-section">

            <div className="ls-jobs-section-heading">

              <div>

                <span className="ls-jobs-kicker">

                  EMPLOYMENT DIRECTORY

                </span>

                <h2>Related Listings</h2>

                <p>
                  Other published listings in the directory.
                </p>

              </div>

            </div>


            <div className="ls-job-card-grid">

              {relatedJobs.map((item) => (

                <JobCard
                  key={item.id}
                  job={item}
                />

              ))}

            </div>

          </section>

        )}


        {/* ==================================
                    SAFETY NOTICE
        ================================== */}

        <JobSafetyNotice />

      </div>

    </main>

  );

}