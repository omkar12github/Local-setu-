import { Link } from "react-router-dom";

import { useAuth } from "../../context/AuthContext.jsx";

import MyJobApplications from "../../components/jobs/MyJobApplications";

import "../../styles/jobs.css";
import "../../styles/jobDetails.css";
import "../../styles/employerDashboard.css";
import "../../styles/jobSeekerDashboard.css";
import "../../styles/premiumJobs.css";
import "../../styles/savedJobsPremium.css";
import "../../styles/premiumApplications.css";
import "../../styles/premiumJobStates.css";

export default function MyApplicationsPage() {

  const { user, loading } = useAuth();

  return (
    <main className="ls-jobs-page ls-application-premium">

      <section className="ls-job-inner-hero">

        <div className="ls-jobs-container">

          <div className="ls-job-breadcrumb">

            <Link to="/jobs">Jobs</Link>

            <span>/</span>

            <span>My Applications</span>

          </div>

          <span className="ls-jobs-eyebrow">
            CAREER DASHBOARD
          </span>

          <h1>My Applications</h1>

          <p className="ls-application-description">
            Track your applications, review employer
            feedback and manage your career opportunities.
          </p>

          <div className="ls-application-actions">

            <Link
              to="/jobs/listings"
              className="ls-application-primary"
            >
              Explore Jobs
            </Link>

            <Link
              to="/jobs/saved"
              className="ls-application-secondary"
            >
              Saved Jobs
            </Link>

          </div>

        </div>

      </section>

      <div className="ls-jobs-container ls-application-content">

        {loading ? (

          <div className="ls-application-account">
            <p role="status">
              Loading your career dashboard...
            </p>
          </div>

        ) : !user ? (

          <section className="ls-application-account">

            <div className="ls-application-icon">
              <svg
                width="32"
                height="32"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                aria-hidden="true"
              >
                <rect
                  x="3"
                  y="7"
                  width="18"
                  height="14"
                  rx="3"
                />
                <path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
                <path d="M3 12h18M10 12v2h4v-2"/>
              </svg>
            </div>

            <h2>Track your applications</h2>

            <p>
              Sign in to access your application
              records and employer updates.
            </p>

            <Link
              to="/login"
              className="ls-application-login"
            >
              Login to Continue
            </Link>

          </section>

        ) : user.role !== "user" ? (

          <section className="ls-application-account">

            <h2>Job seeker account required</h2>

            <p>
              Application tracking is available
              to individual customer accounts.
            </p>

          </section>

        ) : (

          <div className="ls-employer-jobs">

            <MyJobApplications key={user.id} />

          </div>

        )}

      </div>

    </main>
  );
}