import {
  useEffect,
  useState,
} from "react";

import { Link } from "react-router-dom";

import { useAuth } from "../../context/AuthContext.jsx";

import jobsApi from "../../services/jobsApi";

import JobCard from "./JobCard";

import {
  getRecentJobs,
  getRecentSearches,
  clearJobHistory,
} from "../../services/jobHistory";

import "../../styles/jobRecommendations.css";

export default function JobRecommendations() {
  const { user, loading } = useAuth();

  if (loading) return null;

  return (
    <PersonalizedJobs
      key={user?.id ?? "guest"}
      userId={user?.id}
    />
  );
}

function PersonalizedJobs({ userId }) {
  const [recent, setRecent] = useState(
    () => getRecentJobs(userId)
  );

  const [searches, setSearches] = useState(
    () => getRecentSearches(userId)
  );

  const [recommended, setRecommended] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    function refresh() {
      setRecent(getRecentJobs(userId));
      setSearches(getRecentSearches(userId));
    }

    window.addEventListener(
      "localsetu-job-history",
      refresh
    );

    window.addEventListener("storage", refresh);

    return () => {
      window.removeEventListener(
        "localsetu-job-history",
        refresh
      );

      window.removeEventListener("storage", refresh);
    };
  }, [userId]);

  useEffect(() => {
    const controller = new AbortController();

    const latestJob = recent[0];
    const latestSearch = searches[0];

    const district =
      latestSearch?.district ||
      latestJob?.district ||
      "";

    const category =
      latestJob?.category ||
      latestSearch?.category ||
      "";

    const search = latestSearch?.search || "";

    setRecommended([]);
    setError("");

    if (!district && !category && !search) {
      setLoading(false);
      return () => controller.abort();
    }

    async function loadRecommendations() {
      setLoading(true);

      try {
        const requests = [];

        if (district) {
          requests.push(
            jobsApi.getJobs({
              district,
              pageSize: 12,
              sort: "newest",
              signal: controller.signal,
            })
          );
        }

        if (category) {
          requests.push(
            jobsApi.getJobs({
              category,
              pageSize: 12,
              sort: "newest",
              signal: controller.signal,
            })
          );
        }

        if (search && !category) {
          requests.push(
            jobsApi.getJobs({
              search,
              pageSize: 12,
              signal: controller.signal,
            })
          );
        }

        const results = await Promise.allSettled(
          requests
        );

        if (controller.signal.aborted) return;

        const successful = results.filter(
          result => result.status === "fulfilled"
        );

        if (!successful.length) {
          throw new Error("Recommendations unavailable.");
        }

        const viewedIds = new Set(
          recent.map(item => String(item.id))
        );

        const unique = new Map();

        successful.forEach(result => {
          (result.value?.jobs || []).forEach(job => {

            if (
              !job?.id ||
              viewedIds.has(String(job.id))
            ) return;

            if (
              job.application_deadline &&
              new Date(job.application_deadline)
                .getTime() <= Date.now()
            ) return;

            let score = 0;

            if (
              district &&
              job.district === district
            ) score += 3;

            if (
              category &&
              job.category?.slug === category
            ) score += 4;

            if (
              search &&
              job.title?.toLowerCase().includes(
                search.toLowerCase()
              )
            ) score += 2;

            unique.set(
              String(job.id),
              { job, score }
            );
          });
        });

        const ranked = Array.from(unique.values())
          .sort((a, b) => b.score - a.score)
          .slice(0, 6)
          .map(item => item.job);

        setRecommended(ranked);

      } catch {
        if (!controller.signal.aborted) {
          setError(
            "Recommendations are temporarily unavailable."
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    loadRecommendations();

    return () => controller.abort();

  }, [recent, searches]);

  if (!recent.length && !searches.length) {
    return null;
  }

  return (
    <section className="ls-personalized">

      <div className="ls-jobs-container">

        <div className="ls-personalized-heading">

          <div>
            <span className="ls-personalized-label">
              PERSONALIZED FOR YOU
            </span>

            <h2>Continue Exploring</h2>

            <p>
              Based on your recent activity
              on this browser.
            </p>
          </div>

          <button
            type="button"
            className="ls-history-clear"
            onClick={() => {
              if (!clearJobHistory(userId)) {
                setError("Could not clear browser history.");
              }
            }}
          >
            Clear History
          </button>

        </div>

        {searches.length > 0 && (
          <div className="ls-recent-search-panel">

            <h3>Recent Searches</h3>

            <div className="ls-recent-search-list">

              {searches.map(item => (
                <Link
                  key={item.query}
                  className="ls-history-chip"
                  to={`/jobs/listings?${item.query}`}
                >
                  {[
                    item.search,
                    item.district,
                    item.category,
                  ].filter(Boolean).join(" · ")}
                </Link>
              ))}

            </div>

          </div>
        )}

        {recent.length > 0 && (
          <div className="ls-recent-viewed">

            <h3>Recently Viewed Jobs</h3>

            <div className="ls-recent-job-grid">

              {recent.map(job => (
                <Link
                  key={job.id}
                  to={`/jobs/listings/${job.id}`}
                  className="ls-recent-job-card"
                >
                  <span>{job.categoryName || "Employment"}</span>

                  <h4>{job.title}</h4>

                  <p>{job.employer}</p>

                  <small>
                    {[job.town, job.district]
                      .filter(Boolean)
                      .join(", ")}
                  </small>

                  <strong>View Job →</strong>
                </Link>
              ))}

            </div>

          </div>
        )}

        {loading && (
          <p role="status">
            Finding relevant opportunities...
          </p>
        )}

        {error && (
          <p role="alert">{error}</p>
        )}

        {recommended.length > 0 && (
          <div className="ls-recommended-jobs">

            <span className="ls-personalized-label">
              MATCHED TO YOUR INTERESTS
            </span>

            <h2>Recommended Jobs</h2>

            <div className="ls-job-card-grid">

              {recommended.map(job => (
                <JobCard key={job.id} job={job} />
              ))}

            </div>

          </div>
        )}

      </div>
    </section>
  );
}