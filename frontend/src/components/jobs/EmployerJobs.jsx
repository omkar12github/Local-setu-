import { useCallback, useState } from "react";

import { useAuth } from "../../context/AuthContext";

import employerJobsApi from "../../services/employerJobsApi";

import EmployerProfile from "./EmployerProfile";
import EmployerJobListings from "./EmployerJobListings";
import EmployerApplications from "./EmployerApplications";

import {
  useJobData,
  JobError,
} from "./JobShared";

import "../../styles/jobs.css";
import "../../styles/jobDetails.css";
import "../../styles/employerDashboard.css";


const TABS = [
  {
    id: "overview",
    label: "Overview",
    icon: "▦",
  },
  {
    id: "profiles",
    label: "Employer Profiles",
    icon: "🏢",
  },
  {
    id: "listings",
    label: "Job Listings",
    icon: "💼",
  },
  {
    id: "applications",
    label: "Applications",
    icon: "📋",
  },
];


function StatCard({ icon, label, value }) {
  return (
    <div className="ls-ej-stat-card">

      <div className="ls-ej-stat-icon" aria-hidden="true">
        {icon}
      </div>

      <div>
        <span>{label}</span>

        <strong>
          {value == null
            ? "—"
            : Number(value).toLocaleString("en-IN")}
        </strong>
      </div>

    </div>
  );
}


function EmployerOverview({ onNavigate }) {
  const load = useCallback(
    (signal) =>
      employerJobsApi.getJobStatistics({ signal }),
    []
  );

  const state = useJobData(load);

  const statistics = state.data?.statistics;


  return (
    <div className="ls-ej-stack">

      <div className="ls-ej-panel-heading">

        <div>
          <h3>Recruitment Overview</h3>
          <p>Monitor your employment directory activity.</p>
        </div>

        <button
          type="button"
          className="ls-ej-secondary"
          disabled={state.loading}
          onClick={state.retry}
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


      <div className="ls-ej-stats-grid">

        {[
          ["💼", "Total listings", "total"],
          ["⏳", "Pending review", "pending"],
          ["✓", "Approved", "approved"],
          ["✕", "Rejected", "rejected"],
          ["📝", "Draft listings", "draft"],
          ["◉", "Open recruitment", "open"],
          ["Ⅱ", "Paused", "paused"],
          ["🔒", "Closed", "closed"],
          ["◷", "Expired", "expired"],
          ["🌐", "Published listings", "published"],
        ].map(([icon, label, key]) => (

          <StatCard
            key={key}
            icon={icon}
            label={label}
            value={statistics?.[key]}
          />

        ))}

      </div>


      <section className="ls-ej-panel">

        <h3>Quick Actions</h3>

        <div className="ls-ej-quick-grid">

          <button
            className="ls-ej-quick-card"
            type="button"
            onClick={() => onNavigate("profiles")}
          >
            <span aria-hidden="true">🏢</span>
            <strong>Employer Profiles</strong>
            <small>Manage your business profiles</small>
          </button>

          <button
            className="ls-ej-quick-card"
            type="button"
            onClick={() => onNavigate("listings")}
          >
            <span aria-hidden="true">💼</span>
            <strong>Job Listings</strong>
            <small>Prepare and manage listing drafts</small>
          </button>

          <button
            className="ls-ej-quick-card"
            type="button"
            onClick={() => onNavigate("applications")}
          >
            <span aria-hidden="true">📋</span>
            <strong>Application Records</strong>
            <small>Review authorized existing records</small>
          </button>

        </div>

      </section>


      <section className="ls-ej-panel">

        <h3>Publication Process</h3>

        <div className="ls-ej-process">

          {[
            ["01", "Employer Profile", "Associate a registered business."],
            ["02", "Job Draft", "Prepare accurate listing information."],
            ["03", "Admin Review", "Wait for a moderation decision."],
            ["04", "Publication", "Meet all publication conditions."],
          ].map(([number, title, description]) => (

            <div className="ls-ej-process-step" key={number}>

              <span>{number}</span>

              <div>
                <strong>{title}</strong>
                <p>{description}</p>
              </div>

            </div>

          ))}

        </div>

      </section>

    </div>
  );
}


function EmployerWorkspace() {
  const [activeTab, setActiveTab] = useState("overview");

  return (
    <section className="ls-employer-jobs">

      <header className="ls-ej-hero">

        <div>
          <span className="ls-ej-eyebrow">
            LOCALSETU BUSINESS PORTAL
          </span>

          <h1>Jobs & Employment</h1>

          <p>
            Manage employer profiles, listings and
            recruitment records from one workspace.
          </p>
        </div>

        <div className="ls-ej-hero-icon" aria-hidden="true">
          💼
        </div>

      </header>


      <nav
        className="ls-ej-tabs"
        aria-label="Employer workspace sections"
      >

        {TABS.map((tab) => (

          <button
            key={tab.id}
            type="button"

            className={
              activeTab === tab.id
                ? "is-selected"
                : ""
            }

            aria-pressed={activeTab === tab.id}

            onClick={() => setActiveTab(tab.id)}
          >
            <span aria-hidden="true">{tab.icon}</span>
            {tab.label}
          </button>

        ))}

      </nav>


      <div className="ls-ej-content">

        {activeTab === "overview" && (
          <EmployerOverview
            onNavigate={setActiveTab}
          />
        )}

        {activeTab === "profiles" && (
          <EmployerProfile />
        )}

        {activeTab === "listings" && (
          <EmployerJobListings />
        )}

        {activeTab === "applications" && (
          <EmployerApplications />
        )}

      </div>

    </section>
  );
}


export default function EmployerJobs() {
  const { user, loading } = useAuth();

  if (loading) {
    return <p>Checking business session...</p>;
  }

  if (!user || user.role !== "business") {
    return (
      <JobError message="Business account access is required." />
    );
  }

  return (
    <EmployerWorkspace key={user.id ?? user.email} />
  );
}