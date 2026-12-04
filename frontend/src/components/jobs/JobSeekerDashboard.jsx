import { useCallback, useState } from "react";

import { useAuth } from "../../context/AuthContext";

import jobsApi from "../../services/jobsApi";

import JobSeekerProfile from "./JobSeekerProfile";
import ResumeManager from "./ResumeManager";
import SavedJobs from "./SavedJobs";
import MyJobApplications from "./MyJobApplications";

import { MyJobReports } from "./ReportJobForm";

import {
  useJobData,
  JobError,
} from "./JobShared";

import "../../styles/jobs.css";
import "../../styles/jobDetails.css";
import "../../styles/employerDashboard.css";
import "../../styles/jobSeekerDashboard.css";


const TABS = [
  ["overview", "▦", "Overview"],
  ["profile", "👤", "Career Profile"],
  ["saved", "🔖", "Saved Jobs"],
  ["applications", "📋", "My Applications"],
  ["resumes", "📄", "Resume Manager"],
  ["reports", "⚑", "My Reports"],
];


function StatCard({ icon, label, value }) {
  return (
    <article className="ls-ej-stat-card">

      <div
        className="ls-ej-stat-icon"
        aria-hidden="true"
      >
        {icon}
      </div>

      <div>

        <span>{label}</span>

        <strong>
          {value == null ||
          !Number.isFinite(Number(value))
            ? "—"
            : Number(value).toLocaleString("en-IN")}
        </strong>

      </div>

    </article>
  );
}


function CareerOverview({ onNavigate }) {
  const load = useCallback(
    async (signal) => {

      const results = await Promise.allSettled([

        jobsApi.getProfile(signal),

        jobsApi.getSavedJobStatistics(signal),

        jobsApi.getApplicationStatistics(signal),

      ]);

      return {
        profile:
          results[0].status === "fulfilled"
            ? results[0].value?.profile
            : null,

        saved:
          results[1].status === "fulfilled"
            ? results[1].value?.statistics
            : null,

        applications:
          results[2].status === "fulfilled"
            ? results[2].value?.statistics
            : null,

        errors: results
          .map((result, index) =>
            result.status === "rejected"
              ? ["Career profile", "Saved jobs", "Applications"][index]
              : null
          )
          .filter(Boolean),
      };

    },
    []
  );

  const state = useJobData(load);

  const profile = state.data?.profile;
  const saved = state.data?.saved;
  const applications = state.data?.applications;


  return (
    <div className="ls-ej-stack">

      <div className="ls-ej-panel-heading">

        <div>
          <h3>Career Overview</h3>
          <p>Your personal career workspace.</p>
        </div>

        <button
          type="button"
          className="ls-ej-secondary"
          onClick={state.retry}
          disabled={state.loading}
        >
          Refresh
        </button>

      </div>

      {state.error && (
        <JobError
          message={state.error}
          onRetry={state.retry}
        />
      )}

      {state.data?.errors?.length > 0 && (

        <div className="ls-ej-error" role="alert">
          Unable to load: {state.data.errors.join(", ")}.
          Use Refresh to retry.
        </div>

      )}


      <div className="ls-ej-stats-grid">

        <StatCard
          icon="🔖"
          label="Saved listings"
          value={saved?.total}
        />

        <StatCard
          icon="📋"
          label="Total applications"
          value={applications?.total}
        />

        <StatCard
          icon="◷"
          label="Under review"
          value={applications?.under_review}
        />

        <StatCard
          icon="✓"
          label="Selected"
          value={applications?.selected}
        />

        <StatCard
          icon="◉"
          label="Active applications"
          value={applications?.active}
        />

        <StatCard
          icon="↩"
          label="Withdrawn"
          value={applications?.withdrawn}
        />

      </div>


      <section className="ls-ej-panel">

        <div className="ls-js-eligibility">

          <div className="ls-js-feature-icon">
            🛡️
          </div>

          <div>

            <h3>Privacy & Eligibility</h3>

            <p>

              {state.loading

                ? "Checking eligibility status..."

                : state.data?.errors?.includes("Career profile")

                  ? "Eligibility information could not be loaded."

                  : profile?.eligibility_verified &&
                    profile?.is_active

                    ? "Your existing profile has a verified eligibility status."

                    : "Your employment eligibility is not confirmed."}

            </p>

            <p>
              New application submissions and resume uploads
              are currently unavailable.
            </p>

            <button
              type="button"
              className="ls-ej-secondary"
              onClick={() => onNavigate("profile")}
            >
              View Profile Privacy
            </button>

          </div>

        </div>

      </section>


      <section className="ls-ej-panel">

        <h3>Quick Actions</h3>

        <div className="ls-ej-quick-grid">

          {[
            [
              "profile",
              "👤",
              "Career Profile",
              "Review existing profile information",
            ],
            [
              "saved",
              "🔖",
              "Saved Jobs",
              "Manage bookmarked records",
            ],
            [
              "applications",
              "📋",
              "My Applications",
              "View existing application history",
            ],
            [
              "resumes",
              "📄",
              "Private Documents",
              "Manage stored document records",
            ],
            [
              "reports",
              "⚑",
              "My Reports",
              "Review submitted safety reports",
            ],
          ].map(([id, icon, label, description]) => (

            <button
              key={id}
              className="ls-ej-quick-card"
              type="button"
              onClick={() => onNavigate(id)}
            >

              <span aria-hidden="true">{icon}</span>

              <strong>{label}</strong>

              <small>{description}</small>

            </button>

          ))}

        </div>

      </section>

    </div>
  );
}


function CareerWorkspace() {
  const [activeTab, setActiveTab] = useState("overview");


  return (
    <section className="ls-employer-jobs ls-seeker-workspace">

      <header className="ls-ej-hero ls-js-hero">

        <div>

          <span className="ls-ej-eyebrow">
            LOCALSETU CUSTOMER PORTAL
          </span>

          <h1>My Careers</h1>

          <p>
            Manage your existing career records,
            application history and privacy settings.
          </p>

        </div>

        <div
          className="ls-ej-hero-icon"
          aria-hidden="true"
        >
          💼
        </div>

      </header>


      <nav
        className="ls-ej-tabs"
        aria-label="Career workspace sections"
      >

        {TABS.map(([id, icon, label]) => (

          <button
            type="button"
            key={id}
            className={
              activeTab === id ? "is-selected" : ""
            }
            aria-pressed={activeTab === id}
            onClick={() => setActiveTab(id)}
          >

            <span aria-hidden="true">{icon}</span>

            {label}

          </button>

        ))}

      </nav>


      <div className="ls-ej-content">

        {activeTab === "overview" && (
          <CareerOverview onNavigate={setActiveTab} />
        )}

        {activeTab === "profile" && (
          <JobSeekerProfile />
        )}

        {activeTab === "saved" && (
          <SavedJobs />
        )}

        {activeTab === "applications" && (
          <MyJobApplications />
        )}

        {activeTab === "resumes" && (
          <ResumeManager />
        )}

        {activeTab === "reports" && (
          <MyJobReports />
        )}

      </div>

    </section>
  );
}


// ==========================================
// AUTHENTICATED CUSTOMER WORKSPACE
// ==========================================

export default function JobSeekerDashboard() {
  const { user, loading } = useAuth();

  if (loading) {
    return <p>Checking customer session...</p>;
  }

  if (!user || user.role !== "user") {
    return (
      <JobError message="Customer account access is required." />
    );
  }

  return (
    <CareerWorkspace key={user.id ?? user.email} />
  );
}