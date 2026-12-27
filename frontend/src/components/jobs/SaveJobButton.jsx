import {
  createContext,
  useContext,
  useCallback,
  useState,
} from "react";

import { Link } from "react-router-dom";

import { useAuth } from "../../context/AuthContext.jsx";
import jobsApi from "../../services/jobsApi";
import { useJobData } from "./JobShared";

import "../../styles/savedJobsPremium.css";

const SavedJobsContext = createContext(null);

export function SavedJobsProvider({ children }) {
  const { user, loading } = useAuth();

  const eligible =
    !loading && user?.role === "user";

  return (
    <SavedJobsAccount
      key={eligible ? String(user.id) : "guest"}
      eligible={eligible}
      loading={loading}
    >
      {children}
    </SavedJobsAccount>
  );
}

function SavedJobsAccount({
  children,
  eligible,
  loading,
}) {
  const [changes, setChanges] = useState({});
  const [pending, setPending] = useState({});
  const [errors, setErrors] = useState({});

  const load = useCallback(
    async (signal) => {
      if (!eligible) {
        return { job_ids: [] };
      }

      return jobsApi.getSavedJobIds(signal);
    },
    [eligible]
  );

  const state = useJobData(load);

  function isSaved(jobId) {
    if (changes[jobId] !== undefined) {
      return changes[jobId];
    }

    return (state.data?.job_ids || []).some(
      id => String(id) === String(jobId)
    );
  }

  async function toggleSave(jobId) {
    if (
      !eligible ||
      pending[jobId] ||
      state.loading ||
      state.error
    ) return;

    const saved = isSaved(jobId);

    setPending(previous => ({
      ...previous,
      [jobId]: true,
    }));

    setErrors(previous => ({
      ...previous,
      [jobId]: "",
    }));

    try {
      if (saved) {
        await jobsApi.removeSavedJob(jobId);
      } else {
        await jobsApi.saveJob(jobId);
      }

      setChanges(previous => ({
        ...previous,
        [jobId]: !saved,
      }));

    } catch (error) {
      setErrors(previous => ({
        ...previous,
        [jobId]:
          error.message ||
          "Unable to update saved jobs.",
      }));

    } finally {
      setPending(previous => ({
        ...previous,
        [jobId]: false,
      }));
    }
  }

  return (
    <SavedJobsContext.Provider
      value={{
        eligible,
        loading,
        state,
        pending,
        errors,
        isSaved,
        toggleSave,
      }}
    >
      {children}
    </SavedJobsContext.Provider>
  );
}

export default function SaveJobButton({ jobId }) {
  const context = useContext(SavedJobsContext);
  const { user } = useAuth();

  if (!context || !jobId || context.loading) {
    return null;
  }

  if (!context.eligible) {
    if (user) return null;

    return (
      <Link
        to="/login"
        className="ls-save-job-button"
      >
        Sign in to save
      </Link>
    );
  }

  const {
    state,
    pending,
    errors,
    isSaved,
    toggleSave,
  } = context;

  const saved = isSaved(jobId);
  const busy = pending[jobId];

  if (state.error) {
    return (
      <button
        type="button"
        className="ls-save-job-button"
        onClick={state.retry}
      >
        Retry saved jobs
      </button>
    );
  }

  return (
    <div className="ls-save-job-wrapper">

      <button
        type="button"
        className={
          saved
            ? "ls-save-job-button saved"
            : "ls-save-job-button"
        }
        aria-pressed={saved}
        disabled={busy || state.loading}
        onClick={() => toggleSave(jobId)}
      >
        <svg
          width="19"
          height="21"
          viewBox="0 0 24 24"
          fill={saved ? "currentColor" : "none"}
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z" />
        </svg>

        {busy
          ? "Updating..."
          : state.loading
            ? "Checking..."
            : saved
              ? "Saved · Remove"
              : "Save Job"}

      </button>

      {errors[jobId] && (
        <p className="ls-save-job-error" role="alert">
          {errors[jobId]}
        </p>
      )}

    </div>
  );
}