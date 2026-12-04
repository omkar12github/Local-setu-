import { useCallback, useState } from "react";

import employerJobsApi from "../../services/employerJobsApi";

import JobStatus from "./JobStatus";

import {
  useJobData,
  JobError,
  JobEmpty,
} from "./JobShared";


function EmployerProfileForm({
  business,
  profile,
  onSaved,
}) {
  const [form, setForm] = useState({
    company_overview: profile?.company_overview || "",
    industry: profile?.industry || "",
    company_size: profile?.company_size || "",
    established_year: profile?.established_year || "",
    is_active: profile?.is_active ?? true,
  });

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  function change(event) {
    const { name, value, type, checked } = event.target;

    setForm((old) => ({
      ...old,
      [name]: type === "checkbox" ? checked : value,
    }));
  }

  async function submit(event) {
    event.preventDefault();

    if (busy) return;

    setBusy(true);
    setError("");

    const payload = {
      ...form,
      company_overview: form.company_overview.trim(),
      industry: form.industry.trim(),
      company_size: form.company_size.trim(),
      established_year:
        form.established_year === ""
          ? null
          : Number(form.established_year),
    };

    try {
      if (profile) {
        await employerJobsApi.updateEmployerProfile(
          profile.id,
          payload
        );
      } else {
        await employerJobsApi.createEmployerProfile(
          business.id,
          payload
        );
      }

      onSaved();

    } catch (error) {
      setError(
        error.message || "Unable to save employer profile."
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="ls-ej-panel" onSubmit={submit}>

      <div className="ls-ej-panel-heading">
        <div>
          <h3>
            {profile ? "Edit Employer Profile" : "Create Employer Profile"}
          </h3>
          <p>{business.business_name}</p>
        </div>

        <JobStatus status={business.status} />
      </div>

      <div className="ls-ej-form-grid">

        <label className="ls-ej-field">
          Industry
          <input
            name="industry"
            value={form.industry}
            onChange={change}
            maxLength={150}
            placeholder="Business industry"
            required
          />
        </label>

        <label className="ls-ej-field">
          Company size
          <input
            name="company_size"
            value={form.company_size}
            onChange={change}
            maxLength={100}
            placeholder="Company size"
          />
        </label>

        <label className="ls-ej-field">
          Established year
          <input
            name="established_year"
            type="number"
            min="1800"
            max={new Date().getFullYear()}
            value={form.established_year}
            onChange={change}
          />
        </label>

        <label className="ls-ej-checkbox">
          <input
            type="checkbox"
            name="is_active"
            checked={form.is_active}
            onChange={change}
          />
          Active employer profile
        </label>

        <label className="ls-ej-field ls-ej-span-2">
          Company overview
          <textarea
            name="company_overview"
            value={form.company_overview}
            onChange={change}
            maxLength={3000}
            rows={6}
            required
          />
          <small>
            {form.company_overview.length}/3000
          </small>
        </label>

      </div>

      <div className="ls-ej-notice">
        Employer profile creation and relevant updates
        may return the business to pending review.
        Administrator approval is required for publication.
      </div>

      {error && (
        <p className="ls-ej-error" role="alert">
          {error}
        </p>
      )}

      <div className="ls-ej-actions">
        <button
          className="ls-ej-primary"
          type="submit"
          disabled={busy}
        >
          {busy ? "Saving..." : "Save Employer Profile"}
        </button>
      </div>

    </form>
  );
}


function SelectedEmployer({ business, onSaved }) {
  const employerId = business.employer_id;

  const loadProfile = useCallback(
    (signal) =>
      employerId
        ? employerJobsApi.getEmployer(employerId, signal)
        : Promise.resolve(null),
    [employerId]
  );

  const state = useJobData(loadProfile);

  if (state.loading) {
    return <p>Loading employer profile...</p>;
  }

  if (state.error) {
    return (
      <JobError
        message={state.error}
        onRetry={state.retry}
      />
    );
  }

  const profile = state.data?.employer || null;

  if (employerId && !profile) {
    return <JobError message="Employer record unavailable." />;
  }

  return (
    <EmployerProfileForm
      key={`${business.id}-${profile?.updated_at || "new"}`}
      business={business}
      profile={profile}
      onSaved={() => {
        state.retry();
        onSaved();
      }}
    />
  );
}


export default function EmployerProfile() {
  const [businessId, setBusinessId] = useState("");
  const [message, setMessage] = useState("");

  const loadBusinesses = useCallback(
    (signal) => employerJobsApi.getBusinesses(signal),
    []
  );

  const state = useJobData(loadBusinesses);

  if (state.loading) {
    return <p>Loading registered businesses...</p>;
  }

  if (state.error) {
    return (
      <JobError
        message={state.error}
        onRetry={state.retry}
      />
    );
  }

  const businesses = state.data?.businesses || [];

  const selected =
    businesses.find(
      (item) => String(item.id) === businessId
    ) || businesses[0];

  if (!selected) {
    return (
      <JobEmpty
        title="No registered businesses"
        message="Employer profiles are associated with existing business records."
      />
    );
  }

  return (
    <div className="ls-ej-stack">

      <section className="ls-ej-panel">

        <h3>Select Business</h3>

        <label className="ls-ej-field">
          Registered business

          <select
            value={String(selected.id)}
            onChange={(event) => {
              setBusinessId(event.target.value);
              setMessage("");
            }}
          >
            {businesses.map((business) => (
              <option
                key={business.id}
                value={business.id}
              >
                {business.business_name} — {business.district}
              </option>
            ))}
          </select>
        </label>

        <p className="ls-ej-muted">
          {selected.town}, {selected.district}
        </p>

      </section>

      {message && (
        <p className="ls-ej-success" role="status">
          {message}
        </p>
      )}

      <SelectedEmployer
        key={selected.id}
        business={selected}
        onSaved={() => {
          setMessage("Employer profile saved successfully.");
          state.retry();
        }}
      />

    </div>
  );
}