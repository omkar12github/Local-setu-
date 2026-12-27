import { Link } from "react-router-dom";

import { useAuth } from "../../context/AuthContext.jsx";

import SavedJobs from "../../components/jobs/SavedJobs";

import "../../styles/jobs.css";
import "../../styles/jobDetails.css";
import "../../styles/employerDashboard.css";
import "../../styles/jobSeekerDashboard.css";
import "../../styles/premiumJobs.css";
import "../../styles/savedJobsPremium.css";
import "../../styles/premiumJobStates.css";

export default function SavedJobsPage() {
  const { user, loading } = useAuth();

  return (
    <main className="ls-jobs-page">

      <section className="ls-job-inner-hero">

        <div className="ls-jobs-container">

          <span className="ls-jobs-eyebrow">
            MY CAREER
          </span>

          <h1>My Saved Jobs</h1>

          <p>
            Keep track of opportunities you want
            to explore across Jharkhand.
          </p>

        </div>

      </section>

      <div className="ls-jobs-container ls-saved-career-content">

        {loading ? (

          <p role="status">Loading your account...</p>

        ) : !user ? (

          <section className="ls-job-detail-panel">
            <h2>Sign in to view saved jobs</h2>

            <p>
              Save opportunities and access them
              from your account.
            </p>

            <Link
              to="/login"
              className="ls-job-secondary-button"
            >
              Login to Continue
            </Link>
          </section>

        ) : user.role !== "user" ? (

          <section className="ls-job-detail-panel">
            <h2>Job seeker account required</h2>

            <p>
              Please use an individual customer
              account to access saved jobs.
            </p>
          </section>

        ) : (

          <div className="ls-employer-jobs">
            <SavedJobs />
          </div>

        )}

      </div>

    </main>
  );
}