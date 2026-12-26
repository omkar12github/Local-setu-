import {districts as areas} from "../../state/districts.js";
import { useCallback, useState } from "react";

import { useAuth } from "../../context/AuthContext";

import adminJobsApi from "../../services/adminJobsApi";

import AdminJobCategories from "./AdminJobCategories";
import AdminJobEmployers from "./AdminJobEmployers";
import AdminJobModeration from "./AdminJobModeration";
import AdminJobReports from "./AdminJobReports";

import {
  useJobData,
  JobError,
} from "./JobShared";

import "../../styles/jobs.css";
import "../../styles/jobDetails.css";
import "../../styles/employerDashboard.css";
import "../../styles/adminJobs.css";


// ==========================================
// ADMIN WORKSPACE TABS
// ==========================================

const TABS = [
  ["overview", "▦", "Overview"],
  ["categories", "🗂️", "Categories"],
  ["employers", "🏢", "Employers"],
  ["moderation", "💼", "Job Moderation"],
  ["reports", "⚑", "Reports"],
];


// ==========================================
// STATISTICS CARD
// ==========================================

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


// ==========================================
// STATISTICS BREAKDOWN
// ==========================================

function StatisticsPanel({ title, items }) {

  return (
    <section className="ls-ej-panel">

      <h3>{title}</h3>

      <div className="ls-aj-stat-breakdown">

        {items.map(([label, value]) => (

          <div
            className="ls-aj-stat-row"
            key={label}
          >
            <span>{label}</span>

            <strong>
              {value == null
                ? "—"
                : Number(value).toLocaleString("en-IN")}
            </strong>
          </div>

        ))}

      </div>

    </section>
  );

}


// ==========================================
// DISTRICT STATISTICS
// ==========================================

function DistrictStatistics({ districts }) {

  function countFor(name) {

    if (Array.isArray(districts)) {
      return districts.find(
        (item) =>
          item.district === name ||
          item.name === name ||
          item.value === name
      )?.count ?? 0;
    }

    return districts?.[name] ?? 0;

  }

  const rows = areas.map((name) => ({
    name,
    count: Number(countFor(name)) || 0,
  }));

  const total = rows.reduce(
    (sum, item) => sum + item.count,
    0
  );


  return (
    <section className="ls-ej-panel">

      <h3>Published Jobs by District</h3>

      {districts == null ? (

        <p className="ls-ej-muted">
          District statistics are unavailable.
        </p>

      ) : (

        <div className="ls-aj-district-list">

          {rows.map(({ name, count }) => {

            const percent = total
              ? Math.round((count / total) * 100)
              : 0;

            return (
              <div className="ls-aj-district-item" key={name}>

                <div className="ls-aj-district-label">

                  <strong>📍 {name}</strong>

                  <span>{count} listings</span>

                </div>

                <div
                  className="ls-aj-progress-track"
                  role="progressbar"
                  aria-label={`${name} share of published jobs`}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={percent}
                >

                  <div
                    className="ls-aj-progress-fill"
                    style={{ width: `${percent}%` }}
                  />

                </div>

                <small>{percent}% of published jobs</small>

              </div>
            );

          })}

        </div>

      )}

    </section>
  );

}


// ==========================================
// ADMIN OVERVIEW
// ==========================================

function AdminJobsOverview({ onNavigate }) {

  const load = useCallback(
    (signal) => adminJobsApi.getStatistics(signal),
    []
  );

  const state = useJobData(load);

  const statistics = state.data?.statistics;

  const jobs = statistics?.jobs;
  const employers = statistics?.employers;
  const reports = statistics?.reports;
  const categories = statistics?.categories;


  return (
    <div className="ls-ej-stack">

      <div className="ls-ej-panel-heading">

        <div>
          <h3>Employment Overview</h3>

          <p>
            Monitor employment directory activity and moderation.
          </p>
        </div>

        <button
          type="button"
          className="ls-ej-secondary"
          disabled={state.loading}
          onClick={state.retry}
        >
          {state.loading ? "Loading..." : "Refresh"}
        </button>

      </div>

      {state.error && (
        <JobError
          message={state.error}
          onRetry={state.retry}
        />
      )}


      {/* MAIN STATISTICS */}

      <div className="ls-ej-stats-grid">

        {[
          ["💼", "Total Jobs", jobs?.total],
          ["◷", "Pending Approval", jobs?.pending],
          ["✓", "Approved Jobs", jobs?.approved],
          ["🌐", "Published Jobs", jobs?.published],
          ["🏢", "Total Employers", employers?.total],
          ["🗂️", "Categories", categories?.total],
          ["📋", "Applications", statistics?.total_applications],
          ["⚑", "Pending Reports", reports?.pending],
        ].map(([icon, label, value]) => (

          <StatCard
            key={label}
            icon={icon}
            label={label}
            value={value}
          />

        ))}

      </div>


      {/* MODERATION QUEUE */}

      <section className="ls-ej-panel">

        <h3>Administration Quick Actions</h3>

        <div className="ls-ej-quick-grid">

          {[
            [
              "categories",
              "🗂️",
              "Job Categories",
              "Manage categories and activation status.",
            ],
            [
              "employers",
              "🏢",
              "Employers",
              "Monitor registered employer profiles.",
            ],
            [
              "moderation",
              "💼",
              "Job Moderation",
              "Review pending listings and decisions.",
            ],
            [
              "reports",
              "⚑",
              "Community Reports",
              "Investigate reported listings.",
            ],
          ].map(([id, icon, label, description]) => (

            <button
              type="button"
              key={id}
              className="ls-ej-quick-card"
              onClick={() => onNavigate(id)}
            >

              <span aria-hidden="true">{icon}</span>

              <strong>{label}</strong>

              <small>{description}</small>

            </button>

          ))}

        </div>

      </section>


      {/* DETAILED STATISTICS */}

      <div className="ls-aj-dashboard-grid">

        <StatisticsPanel
          title="Job Moderation"
          items={[
            ["Total jobs", jobs?.total],
            ["Pending", jobs?.pending],
            ["Approved", jobs?.approved],
            ["Rejected", jobs?.rejected],
            ["Published", jobs?.published],
          ]}
        />

        <StatisticsPanel
          title="Recruitment Status"
          items={[
            ["Draft", jobs?.draft],
            ["Open", jobs?.open],
            ["Paused", jobs?.paused],
            ["Closed", jobs?.closed],
            ["Expired", jobs?.expired],
          ]}
        />

        <StatisticsPanel
          title="Employer Overview"
          items={[
            ["Active profiles", employers?.active],
            ["Inactive profiles", employers?.inactive],
            ["Pending businesses", employers?.pending_businesses],
            ["Approved businesses", employers?.approved_businesses],
            ["Rejected businesses", employers?.rejected_businesses],
            ["Public employers", employers?.public],
          ]}
        />

        <StatisticsPanel
          title="Report Overview"
          items={[
            ["Total reports", reports?.total],
            ["Pending", reports?.pending],
            ["Resolved", reports?.resolved],
            ["Dismissed", reports?.dismissed],
          ]}
        />

        <StatisticsPanel
          title="Category Overview"
          items={[
            ["Total categories", categories?.total],
            ["Active categories", categories?.active],
            ["Inactive categories", categories?.inactive],
          ]}
        />

        <StatisticsPanel
          title="Career Records"
          items={[
            ["Career profiles", statistics?.total_job_seekers],
            ["Application records", statistics?.total_applications],
            ["Saved records", statistics?.total_saved_jobs],
          ]}
        />

      </div>

      <DistrictStatistics
        districts={statistics?.published_jobs_by_district}
      />


      {/* PLATFORM SAFETY */}

      <section className="ls-ej-panel">

        <h3>Platform Safety & Privacy</h3>

        <div className="ls-ej-notice">
          Application submissions and new resume uploads
          remain unavailable. Job approval does not
          activate these features. Employment eligibility
          verification must be enforced by trusted
          backend systems.
        </div>

      </section>

    </div>
  );

}


// ==========================================
// MAIN ADMIN WORKSPACE
// ==========================================

function AdminJobsWorkspace() {

  const [activeTab, setActiveTab] = useState("overview");


  return (
    <section className="ls-employer-jobs ls-admin-jobs">

      <header className="ls-ej-hero ls-aj-hero">

        <div>

          <span className="ls-ej-eyebrow">
            LOCALSETU ADMINISTRATION CENTER
          </span>

          <h1>Jobs & Employment Management</h1>

          <p>
            Manage job categories, employer profiles,
            moderation decisions and community reports.
          </p>

        </div>

        <div
          className="ls-ej-hero-icon"
          aria-hidden="true"
        >
          🛡️
        </div>

      </header>


      {/* INTERNAL NAVIGATION */}

      <nav
        className="ls-ej-tabs"
        aria-label="Admin Jobs sections"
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


      {/* DASHBOARD CONTENT */}

      <div className="ls-ej-content">

        {activeTab === "overview" && (
          <AdminJobsOverview onNavigate={setActiveTab} />
        )}

        {activeTab === "categories" && (
          <AdminJobCategories />
        )}

        {activeTab === "employers" && (
          <AdminJobEmployers />
        )}

        {activeTab === "moderation" && (
          <AdminJobModeration />
        )}

        {activeTab === "reports" && (
          <AdminJobReports />
        )}

      </div>

    </section>
  );

}


// ==========================================
// ADMIN ACCESS CONTROL
// ==========================================

export default function AdminJobs() {

  const { user, loading } = useAuth();

  if (loading) {
    return <p>Checking administrator session...</p>;
  }

  if (!user || user.role !== "admin") {
    return (
      <JobError message="Administrator access is required." />
    );
  }

  return (
    <AdminJobsWorkspace
      key={user.id ?? user.email}
    />
  );

}