import { useCallback, useState } from "react";

import jobsApi from "../../services/jobsApi";

import JobStatus from "./JobStatus";

import { formatJobDate } from "./JobCard";

import {
  useJobData,
  JobError,
  JobEmpty,
} from "./JobShared";


function formatFileSize(value) {
  const size = Number(value);

  if (!Number.isFinite(size) || size < 0) {
    return "Unknown size";
  }

  if (size >= 1024 * 1024) {
    return `${(size / (1024 * 1024)).toFixed(2)} MB`;
  }

  return `${(size / 1024).toFixed(1)} KB`;
}


export default function ResumeManager() {
  const [deletingId, setDeletingId] = useState(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const load = useCallback(
    (signal) => jobsApi.getResumes(signal),
    []
  );

  const state = useJobData(load);

  const resumes = state.data?.resumes || [];


  async function removeResume(resume) {
    if (deletingId !== null) return;

    const confirmed = window.confirm(
      "Delete this private document? Existing application records may lose their resume attachment. This cannot be undone."
    );

    if (!confirmed) return;

    setDeletingId(resume.id);
    setMessage("");
    setError("");

    try {
      await jobsApi.deleteResume(resume.id);

      setMessage("Private document removed.");
      state.retry();

    } catch (error) {
      setError(
        error.message || "Unable to remove document."
      );
    } finally {
      setDeletingId(null);
    }
  }


  return (
    <div className="ls-ej-stack">

      <section className="ls-ej-panel">

        <div className="ls-ej-panel-heading">

          <div>
            <h3>Resume Manager</h3>
            <p>Manage existing private document records.</p>
          </div>

          <button
            type="button"
            className="ls-ej-secondary"
            onClick={state.retry}
            disabled={deletingId !== null}
          >
            Refresh
          </button>

        </div>

        <div className="ls-js-upload-placeholder">

          <div className="ls-js-feature-icon">
            📄
          </div>

          <h3>Private Resume Storage</h3>

          <p>
            New uploads are unavailable until trusted
            eligibility verification and document safety
            controls are ready.
          </p>

          <button
            type="button"
            className="ls-ej-primary"
            disabled
          >
            Upload Currently Unavailable
          </button>

        </div>

      </section>


      {message && (
        <p className="ls-ej-success" role="status">
          {message}
        </p>
      )}

      {error && (
        <p className="ls-ej-error" role="alert">
          {error}
        </p>
      )}


      {state.loading ? (

        <p role="status">Loading document records...</p>

      ) : state.error ? (

        <JobError
          message={state.error}
          onRetry={state.retry}
        />

      ) : resumes.length ? (

        <section className="ls-ej-panel">

          <h3>Existing Documents ({resumes.length})</h3>

          <div className="ls-ej-stack">

            {resumes.map((resume) => (

              <article
                key={resume.id}
                className="ls-js-document"
              >

                <div className="ls-js-feature-icon">
                  📄
                </div>

                <div className="ls-js-document-info">

                  <strong>Private PDF #{resume.id}</strong>

                  <p>
                    {formatFileSize(resume.file_size)}
                    {" · "}
                    {formatJobDate(resume.created_at)}
                  </p>

                  {resume.is_current && (
                    <JobStatus
                      status="active"
                      label="Current document"
                    />
                  )}

                </div>

                <button
                  type="button"
                  className="ls-ej-danger"
                  disabled={deletingId !== null}
                  onClick={() => removeResume(resume)}
                >
                  {deletingId === resume.id
                    ? "Deleting..."
                    : "Delete"}
                </button>

              </article>

            ))}

          </div>

        </section>

      ) : (

        <JobEmpty
          title="No private documents"
          message="There are no existing resume records in your account."
        />

      )}

      <section className="ls-ej-panel">

        <h3>Document Privacy</h3>

        <p className="ls-ej-muted">
          Never include passwords, banking details,
          identity document numbers or private contact
          information in recruitment documents.
          Deleting a document cannot recall copies that
          were previously obtained by an authorized recipient.
        </p>

      </section>

    </div>
  );
}