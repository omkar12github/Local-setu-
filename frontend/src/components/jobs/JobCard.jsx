import SaveJobButton from "./SaveJobButton";
import JobHighlights from "./JobHighlights";
import { Link } from "react-router-dom";


// ==========================================
// SALARY FORMATTER
// ==========================================

const salaryFormatter = new Intl.NumberFormat(
  "en-IN",
  {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }
);


export function formatJobSalary(job) {

  if (
    job.salary_min === null ||
    job.salary_max === null ||
    job.salary_min === undefined ||
    job.salary_max === undefined ||
    job.salary_min === "" ||
    job.salary_max === ""
  ) {
    return "Salary not disclosed";
  }

  const min = Number(job.salary_min);
  const max = Number(job.salary_max);

  if (
    !Number.isFinite(min) ||
    !Number.isFinite(max)
  ) {
    return "Salary not disclosed";
  }

  const amount =
    min === max
      ? salaryFormatter.format(min)
      : `${salaryFormatter.format(min)} – ${salaryFormatter.format(max)}`;

  const period =
    job.salary_period_label ||
    job.salary_period ||
    "";

  return period
    ? `${amount} / ${period}`
    : amount;

}


// ==========================================
// DATE FORMATTER
// ==========================================

export function formatJobDate(value) {

  if (!value) return "Not specified";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Not specified";
  }

  return new Intl.DateTimeFormat(
    "en-IN",
    {
      day: "numeric",
      month: "short",
      year: "numeric",
      timeZone: "Asia/Kolkata",
    }
  ).format(date);

}


// ==========================================
// EMPLOYER INITIALS
// ==========================================

function employerInitials(name) {

  return (
    String(name ?? "")
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((word) => word[0]?.toUpperCase())
      .join("") || "LS"
  );

}


// ==========================================
// JOB CARD COMPONENT
// ==========================================

export default function JobCard({ job }) {

  if (!job) return null;

  return (

    <article className="ls-job-card">


      {/* ==================================
                  COMPANY INFORMATION
      ================================== */}

      <div className="ls-job-card-header">

        <div
          className="ls-job-company-logo"
          aria-hidden="true"
        >
          {employerInitials(job.employer_name)}
        </div>

        <div className="ls-job-card-company">

          <span className="ls-job-card-category">
            {job.category?.name || "Employment"}
          </span>

          <p>
            {job.employer_name || "Employer"}
          </p>

        </div>

      </div>


      {/* ==================================
                    JOB TITLE
      ================================== */}

      <h3 className="ls-job-card-title">
        {job.title}
      </h3>


      {/* ==================================
                    JOB LOCATION
      ================================== */}

      <div className="ls-job-card-location">

        <span aria-hidden="true">📍</span>

        {[job.town, job.district]
          .filter(Boolean)
          .join(", ")}

      </div>


      {/* ==================================
                    JOB TAGS
      ================================== */}

      <div className="ls-job-card-tags">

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

        {job.experience_label && (
          <span>
            {job.experience_label}
          </span>
        )}

      </div>


      {/* ==================================
                  SALARY INFORMATION
      ================================== */}

      <div className="ls-job-card-salary">

        <small>Advertised salary</small>

        <strong>
          {formatJobSalary(job)}
        </strong>

      </div>


      {/* ==================================
                  JOB REQUIREMENTS
      ================================== */}

      <div className="ls-job-card-meta">

        <div>

          <span>Qualification</span>

          <strong>
            {job.qualification_label || "Not specified"}
          </strong>

        </div>

        <div>

          <span>Minimum age</span>

          <strong>
            {Math.max(
              18,
              Number(job.minimum_age) || 18
            )}+
          </strong>

        </div>

      </div>


      {/* ==================================
                  LISTING SUMMARY
      ================================== */}

      <details className="ls-job-card-details">

        <summary>
          View listing summary
        </summary>

        <div className="ls-job-card-description">

          <p>
            {job.description ||
              "No description available."}
          </p>

          {job.skills && (

            <p>
              <strong>Skills:</strong>{" "}
              {job.skills}
            </p>

          )}

          <p>
            <strong>Vacancies:</strong>{" "}
            {job.vacancies ?? "Not specified"}
          </p>

        </div>

      </details>


      {/* ==================================
                  DEADLINE AND STATUS
      ================================== */}

      <JobHighlights job={job} />

      <SaveJobButton jobId={job.id} />

      <div className="ls-job-card-footer">

        <span>
          Deadline:{" "}
          {formatJobDate(job.application_deadline)}
        </span>

        <span className="ls-job-card-status">
          {job.application_deadline &&
          new Date(job.application_deadline).getTime() <= Date.now()
            ? "Expired"
            : "Open"}
        </span>

      </div>


      {/* ==================================
                VIEW LISTING DETAILS
                STEP 23.18
      ================================== */}

      {job.id != null && (

        <Link
          to={`/jobs/listings/${job.id}`}
          className="ls-job-card-link"
        >

          View Job Details →

        </Link>

      )}

    </article>

  );

}