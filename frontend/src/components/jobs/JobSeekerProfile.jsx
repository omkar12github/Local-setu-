import { useCallback, useState } from "react";

import jobsApi from "../../services/jobsApi";

import JobStatus from "./JobStatus";

import {
  useJobData,
  JobError,
  JobEmpty,
} from "./JobShared";


function ProfileField({ label, value }) {
  return (
    <div className="ls-js-profile-field">
      <span>{label}</span>
      <strong>{value ?? "Not provided"}</strong>
    </div>
  );
}


export default function JobSeekerProfile() {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const load = useCallback(
    (signal) => jobsApi.getProfile(signal),
    []
  );

  const state = useJobData(load);

  const profile = state.data?.profile;


  async function deactivateProfile() {
    if (!profile || busy || !profile.is_active) {
      return;
    }

    const confirmed = window.confirm(
      "Deactivate your career profile? Employer access to eligible application records may be restricted."
    );

    if (!confirmed) return;

    setBusy(true);
    setError("");
    setMessage("");

    try {
      await jobsApi.updateProfile(
        { is_active: false },
        profile.updated_at
      );

      setMessage("Career profile deactivated.");
      state.retry();

    } catch (error) {
      setError(
        error.status === 409
          ? "This profile has changed. Refresh and try again."
          : error.message || "Unable to deactivate profile."
      );

      if (error.status === 409) {
        state.retry();
      }

    } finally {
      setBusy(false);
    }
  }


  if (state.loading) {
    return <p role="status">Loading career profile...</p>;
  }

  if (state.error) {
    return (
      <JobError
        message={state.error}
        onRetry={state.retry}
      />
    );
  }


  return (
    <div className="ls-ej-stack">

      <section className="ls-ej-panel">

        <div className="ls-ej-panel-heading">
          <div>
            <h3>Career Profile</h3>
            <p>Manage your existing career information.</p>
          </div>

          <button
            type="button"
            className="ls-ej-secondary"
            onClick={state.retry}
            disabled={busy}
          >
            Refresh
          </button>
        </div>

        <div className="ls-js-eligibility">

          <div className="ls-js-feature-icon">
            🛡️
          </div>

          <div>
            <h3>Employment Eligibility</h3>

            <JobStatus
              status={
                profile?.eligibility_verified &&
                profile?.is_active
                  ? "approved"
                  : "pending"
              }
              label={
                profile?.eligibility_verified &&
                profile?.is_active
                  ? "Eligibility verified"
                  : "Eligibility not confirmed"
              }
            />

            <p>
              Eligibility is determined by trusted
              server-side verification, not by
              self-declared age or frontend settings.
            </p>
          </div>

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


      {!profile ? (

        <JobEmpty
          title="No career profile"
          message="New career profile collection is not available until the eligibility and privacy workflow is ready."
        />

      ) : (

        <>

          <section className="ls-ej-panel">

            <div className="ls-ej-panel-heading">
              <h3>Profile Information</h3>

              <JobStatus
                status={
                  profile.is_active ? "active" : "inactive"
                }
              />
            </div>

            <div className="ls-js-profile-grid">

              <ProfileField
                label="Career headline"
                value={profile.headline}
              />

              <ProfileField
                label="Qualification"
                value={profile.qualification_label}
              />

              <ProfileField
                label="Specialization"
                value={profile.specialization || null}
              />

              <ProfileField
                label="Experience"
                value={`${profile.experience_months ?? 0} months`}
              />

              <ProfileField
                label="Preferred district"
                value={profile.preferred_district || null}
              />

              <ProfileField
                label="Preferred work mode"
                value={
                  profile.preferred_work_mode
                    ?.replaceAll("_", " ") || null
                }
              />

              <ProfileField
                label="Preferred employment type"
                value={
                  profile.preferred_employment_type
                    ?.replaceAll("_", " ") || null
                }
              />

            </div>

            <h4>Skills</h4>

            <p className="ls-ej-copy">
              {profile.skills || "Not provided"}
            </p>

            <h4>Career Summary</h4>

            <p className="ls-ej-copy">
              {profile.career_summary || "Not provided"}
            </p>

          </section>


          <section className="ls-ej-panel">

            <h3>Profile Privacy</h3>

            <p className="ls-ej-muted">
              You can deactivate an existing career profile
              without creating or uploading new information.
            </p>

            <div className="ls-ej-actions">

              <button
                type="button"
                className="ls-ej-danger"
                disabled={busy || !profile.is_active}
                onClick={deactivateProfile}
              >
                {busy
                  ? "Updating..."
                  : profile.is_active
                    ? "Deactivate Profile"
                    : "Profile Inactive"}
              </button>

            </div>

          </section>

        </>

      )}

    </div>
  );
}