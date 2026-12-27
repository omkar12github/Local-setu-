import { useEffect, useState } from "react";

export default function JobHighlights({
  job,
  detailed = false,
}) {
  const [now, setNow] = useState(Date.now);
  const [message, setMessage] = useState("");

  useEffect(() => {
    const timer = setInterval(() => {
      setNow(Date.now());
    }, 60000);

    return () => clearInterval(timer);
  }, []);

  if (!job) return null;

  const deadline = job.application_deadline
    ? new Date(job.application_deadline).getTime()
    : NaN;

  const remaining = deadline - now;

  const days = Math.ceil(
    remaining / 86400000
  );

  const expired = Number.isFinite(deadline)
    && remaining <= 0;

  const urgent = !expired
    && days > 0
    && days <= 3;

  const jobUrl = new URL(
    `/jobs/listings/${job.id}`,
    window.location.origin
  ).href;

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(jobUrl);
      setMessage("Job link copied successfully.");
    } catch {
      setMessage("Copy this link: " + jobUrl);
    }
  }

  async function shareJob() {
    try {
      if (navigator.share) {
        await navigator.share({
          title: job.title,
          text: `${job.title} at ${job.employer_name || "LocalSetu"}`,
          url: jobUrl,
        });
      } else {
        await copyLink();
      }
    } catch (error) {
      if (error.name !== "AbortError") {
        await copyLink();
      }
    }
  }

  return (
    <div className="ls-career-highlights">

      <div className="ls-career-highlight-row">

        {Number(job.vacancies) > 0 && (
          <span className="ls-career-vacancy">
            {job.vacancies}
            {Number(job.vacancies) === 1
              ? " Vacancy"
              : " Vacancies"}
          </span>
        )}

        {Number.isFinite(deadline) && (
          <span
            className={
              expired
                ? "ls-career-deadline expired"
                : urgent
                  ? "ls-career-deadline urgent"
                  : "ls-career-deadline"
            }
          >
            {expired
              ? "Deadline passed"
              : days === 1
                ? "Less than 24 hours left"
                : `${days} days remaining`}
          </span>
        )}

      </div>

      {detailed && (
        <div className="ls-career-share-panel">

          <button
            type="button"
            onClick={shareJob}
            className="ls-career-share"
          >
            Share Job
          </button>

          <button
            type="button"
            onClick={copyLink}
            className="ls-career-copy"
          >
            Copy Link
          </button>

        </div>
      )}

      {message && (
        <p
          className="ls-career-message"
          role="status"
        >
          {message}
        </p>
      )}

    </div>
  );
}