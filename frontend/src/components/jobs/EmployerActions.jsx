import { useState } from "react";

export function employerInitials(name) {
  return String(name || "Local Setu")
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map(word => word.charAt(0))
    .join("")
    .toUpperCase() || "LS";
}

export default function EmployerActions({
  employer,
  count,
}) {
  const [message, setMessage] = useState("");

  async function shareProfile() {
    const url = new URL(
      `/jobs/employers/${employer.id}`,
      window.location.origin
    ).href;

    try {
      if (navigator.share) {
        await navigator.share({
          title: employer.business_name,
          text: `Explore opportunities at ${employer.business_name}`,
          url,
        });

        return;
      }

      await navigator.clipboard.writeText(url);

      setMessage("Employer profile link copied.");

    } catch (error) {
      if (error.name !== "AbortError") {
        setMessage("Copy this link: " + url);
      }
    }
  }

  function viewJobs() {
    const section = document.getElementById(
      "employer-vacancies"
    );

    if (!section) return;

    section.focus({ preventScroll: true });

    section.scrollIntoView({
      behavior: window.matchMedia(
        "(prefers-reduced-motion: reduce)"
      ).matches ? "auto" : "smooth",
      block: "start",
    });
  }

  return (
    <div className="ls-company-actions">

      <button
        type="button"
        className="ls-company-primary"
        onClick={viewJobs}
      >
        View Jobs
        {count != null ? ` (${count})` : ""}
      </button>

      <button
        type="button"
        className="ls-company-secondary"
        onClick={shareProfile}
      >
        Share Profile
      </button>

      {message && (
        <p className="ls-company-message" role="status">
          {message}
        </p>
      )}

    </div>
  );
}