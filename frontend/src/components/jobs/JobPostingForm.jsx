import {districts as areas} from "../../state/districts.js";
import { useState } from "react";

import employerJobsApi from "../../services/employerJobsApi";


const OPTIONS = {
  employment_type: [
    ["full_time", "Full time"],
    ["part_time", "Part time"],
    ["internship", "Internship"],
    ["apprenticeship", "Apprenticeship"],
    ["contract", "Contract"],
    ["temporary", "Temporary"],
  ],

  work_mode: [
    ["onsite", "On-site"],
    ["remote", "Remote"],
    ["hybrid", "Hybrid"],
  ],

  qualification: [
    ["not_specified", "Not specified"],
    ["10th", "10th pass"],
    ["12th", "12th pass"],
    ["iti", "ITI"],
    ["diploma", "Diploma"],
    ["graduate", "Graduate"],
    ["postgraduate", "Postgraduate"],
    ["professional", "Professional"],
    ["other", "Other"],
  ],

  experience_level: [
    ["any", "Any experience"],
    ["fresher", "Fresher"],
    ["under_one", "Under one year"],
    ["one_three", "1–3 years"],
    ["three_five", "3–5 years"],
    ["five_plus", "5+ years"],
  ],

  salary_period: [
    ["hourly", "Hourly"],
    ["daily", "Daily"],
    ["monthly", "Monthly"],
    ["yearly", "Yearly"],
    ["fixed", "Fixed"],
  ],

  district: [
    ["", "Choose district"],
    ...areas.map(d=>[d,d]),
  ],
};


function toIndianDateTime(value) {
  if (!value) return "";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "";

  return new Date(
    date.getTime() + 330 * 60 * 1000
  ).toISOString().slice(0, 16);
}


function SelectField({
  label,
  name,
  value,
  options,
  onChange,
  disabled = false,
}) {
  return (
    <label className="ls-ej-field">
      {label}

      <select
        name={name}
        value={value}
        onChange={onChange}
        disabled={disabled}
        required
      >
        <option value="">Select</option>

        {options.map(([value, label]) => (
          <option key={value} value={value}>
            {label}
          </option>
        ))}
      </select>
    </label>
  );
}


export default function JobPostingForm({
  job = null,
  employers = [],
  categories = [],
  onSaved,
  onCancel,
}) {
  const [form, setForm] = useState({
    employer_id:
      job?.employer_id || employers[0]?.id || "",

    category:
      job?.category?.id || "",

    title: job?.title || "",
    description: job?.description || "",
    responsibilities: job?.responsibilities || "",
    requirements: job?.requirements || "",
    skills: job?.skills || "",

    employment_type:
      job?.employment_type || "full_time",

    work_mode: job?.work_mode || "onsite",

    qualification:
      job?.qualification || "not_specified",

    experience_level:
      job?.experience_level || "any",

    district: job?.district || "",

    town: job?.town || "",
    work_location: job?.work_location || "",

    salary_min: job?.salary_min ?? "",
    salary_max: job?.salary_max ?? "",

    salary_period:
      job?.salary_period || "monthly",

    vacancies: job?.vacancies || 1,

    minimum_age: job?.minimum_age || 18,

    benefits: job?.benefits || "",

    application_deadline: toIndianDateTime(
      job?.application_deadline
    ),

    resume_required: job?.resume_required ?? false,
  });

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");


  function change(event) {
    const { name, value, type, checked } = event.target;

    setForm((old) => ({
      ...old,
      [name]: type === "checkbox" ? checked : value,
    }));

    setError("");
  }


  async function submit(event) {
    event.preventDefault();

    if (busy) return;

    setError("");

    const hasMin = form.salary_min !== "";
    const hasMax = form.salary_max !== "";

    if (hasMin !== hasMax) {
      setError("Enter both salary amounts or leave both empty.");
      return;
    }

    if (
      hasMin &&
      Number(form.salary_min) > Number(form.salary_max)
    ) {
      setError("Minimum salary cannot exceed maximum salary.");
      return;
    }

    if (Number(form.minimum_age) < 18) {
      setError("This module requires a minimum age of 18.");
      return;
    }

    const deadline = new Date(
      `${form.application_deadline}+05:30`
    );

    if (
      Number.isNaN(deadline.getTime()) ||
      deadline.getTime() <= Date.now()
    ) {
      setError("Select a future application deadline.");
      return;
    }

    const payload = {
      ...form,

      title: form.title.trim(),

      description: form.description.trim(),

      town: form.town.trim(),

      salary_min: hasMin ? form.salary_min : null,

      salary_max: hasMax ? form.salary_max : null,

      vacancies: Number(form.vacancies),

      minimum_age: Number(form.minimum_age),

      application_deadline: deadline.toISOString(),
    };

    // Preserve the original timestamp when the
    // existing deadline has not been changed.

    if (
      job &&
      form.application_deadline ===
        toIndianDateTime(job.application_deadline)
    ) {
      payload.application_deadline =
        job.application_deadline;
    }

    setBusy(true);

    try {
      if (job) {
        // Employer ownership cannot be reassigned.

        delete payload.employer_id;

        await employerJobsApi.updateJob(
          job.id,
          payload,
          job.updated_at
        );

      } else {
        await employerJobsApi.createJob(payload);
      }

      onSaved?.();

    } catch (error) {
      setError(
        error.status === 409
          ? "This record has changed. Close the editor and reload the listing."
          : error.message || "Unable to save listing."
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
            {job ? "Edit Job Listing" : "Create Job Draft"}
          </h3>

          <p>Complete the vacancy information below.</p>
        </div>

        <button
          type="button"
          className="ls-ej-secondary"
          onClick={onCancel}
          disabled={busy}
        >
          Cancel
        </button>
      </div>

      <fieldset disabled={busy} className="ls-ej-fieldset">

        <div className="ls-ej-form-grid">

          <SelectField
            label="Employer profile"
            name="employer_id"
            value={form.employer_id}
            disabled={Boolean(job)}
            options={employers.map((item) => [
              item.id,
              item.business_name,
            ])}
            onChange={change}
          />

          <SelectField
            label="Category"
            name="category"
            value={form.category}
            options={categories.map((item) => [
              item.id,
              item.name,
            ])}
            onChange={change}
          />

          <label className="ls-ej-field ls-ej-span-2">
            Job title
            <input
              name="title"
              value={form.title}
              onChange={change}
              maxLength={200}
              required
            />
          </label>

          {[
            ["employment_type", "Employment type"],
            ["work_mode", "Work mode"],
            ["qualification", "Qualification"],
            ["experience_level", "Experience"],
            ["district", "District"],
          ].map(([name, label]) => (

            <SelectField
              key={name}
              name={name}
              label={label}
              value={form[name]}
              options={OPTIONS[name]}
              onChange={change}
            />

          ))}

          <label className="ls-ej-field">
            Town
            <input
              name="town"
              value={form.town}
              onChange={change}
              maxLength={100}
              required
            />
          </label>

          <label className="ls-ej-field">
            Minimum salary (₹)
            <input
              name="salary_min"
              type="number"
              min="0"
              max="9999999999.99"
              step="0.01"
              value={form.salary_min}
              onChange={change}
            />
          </label>

          <label className="ls-ej-field">
            Maximum salary (₹)
            <input
              name="salary_max"
              type="number"
              min="0"
              max="9999999999.99"
              step="0.01"
              value={form.salary_max}
              onChange={change}
            />
          </label>

          <SelectField
            label="Salary period"
            name="salary_period"
            value={form.salary_period}
            options={OPTIONS.salary_period}
            onChange={change}
          />

          <label className="ls-ej-field">
            Number of vacancies
            <input
              name="vacancies"
              type="number"
              min="1"
              max="1000"
              value={form.vacancies}
              onChange={change}
              required
            />
          </label>

          <label className="ls-ej-field">
            Minimum eligible age
            <input
              name="minimum_age"
              type="number"
              min="18"
              max="100"
              value={form.minimum_age}
              onChange={change}
              required
            />
          </label>

          <label className="ls-ej-field">
            Application deadline (IST)
            <input
              name="application_deadline"
              type="datetime-local"
              value={form.application_deadline}
              onChange={change}
              required
            />
          </label>

          {[
            ["work_location", "Work location", 500, 2],
            ["description", "Job description", 5000, 6],
            ["responsibilities", "Responsibilities", 3000, 4],
            ["requirements", "Requirements", 3000, 4],
            ["skills", "Required skills", 1000, 3],
            ["benefits", "Benefits", 2000, 3],
          ].map(([name, label, maxLength, rows]) => (

            <label
              key={name}
              className="ls-ej-field ls-ej-span-2"
            >
              {label}

              <textarea
                name={name}
                value={form[name]}
                onChange={change}
                maxLength={maxLength}
                rows={rows}
                required={name === "description"}
              />

              <small>
                {form[name].length}/{maxLength}
              </small>
            </label>

          ))}

          <label className="ls-ej-checkbox ls-ej-span-2">
            <input
              type="checkbox"
              name="resume_required"
              checked={form.resume_required}
              onChange={change}
            />
            Resume required for the future application workflow
          </label>

        </div>

      </fieldset>

      <div className="ls-ej-notice">
        Do not include private contact details, recruitment
        fees or requests for identity documents. Listings
        are subject to administrator moderation.
      </div>

      {error && (
        <p className="ls-ej-error" role="alert">
          {error}
        </p>
      )}

      <div className="ls-ej-actions">

        <button
          type="button"
          className="ls-ej-secondary"
          onClick={onCancel}
          disabled={busy}
        >
          Cancel
        </button>

        <button
          type="submit"
          className="ls-ej-primary"
          disabled={busy}
        >
          {busy
            ? "Saving..."
            : job
              ? "Save Changes"
              : "Save Job Draft"}
        </button>

      </div>

    </form>
  );
}