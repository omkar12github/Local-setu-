import {districts as areas} from "../../state/districts.js";
import { useState } from "react";


export const DEFAULT_JOB_FILTERS = {
  search: "",
  district: "all",
  town: "",
  category: "",
  employment_type: "all",
  work_mode: "all",
  qualification: "all",
  experience_level: "all",
  min_salary: "",
  max_salary: "",
  salary_period: "all",
  posted_within: "",
  sort: "newest",
};


export const JOB_SORT_OPTIONS = [
  ["newest", "Newest first"],
  ["oldest", "Oldest first"],
  ["salary_low", "Salary: Low to high"],
  ["salary_high", "Salary: High to low"],
  ["deadline", "Application deadline"],
  ["title_asc", "Title: A to Z"],
  ["title_desc", "Title: Z to A"],
];


const EMPLOYMENT_TYPES = [
  ["full_time", "Full time"],
  ["part_time", "Part time"],
  ["internship", "Internship"],
  ["apprenticeship", "Apprenticeship"],
  ["contract", "Contract"],
  ["temporary", "Temporary"],
];


const WORK_MODES = [
  ["onsite", "On-site"],
  ["remote", "Remote"],
  ["hybrid", "Hybrid"],
];


const QUALIFICATIONS = [
  ["not_specified", "Not specified"],
  ["10th", "10th pass"],
  ["12th", "12th pass"],
  ["iti", "ITI"],
  ["diploma", "Diploma"],
  ["graduate", "Graduate"],
  ["postgraduate", "Postgraduate"],
  ["professional", "Professional"],
  ["other", "Other"],
];


const EXPERIENCE_LEVELS = [
  ["any", "Any experience"],
  ["fresher", "Fresher"],
  ["under_one", "Under one year"],
  ["one_three", "1–3 years"],
  ["three_five", "3–5 years"],
  ["five_plus", "5+ years"],
];


const SALARY_PERIODS = [
  ["hourly", "Hourly"],
  ["daily", "Daily"],
  ["monthly", "Monthly"],
  ["yearly", "Yearly"],
  ["fixed", "Fixed"],
];


function FilterSelect({
  label,
  name,
  value,
  options,
  onChange,
  allValue = "all",
  allLabel = "All",
}) {
  return (
    <label className="ls-job-filter-field">
      <span>{label}</span>

      <select
        name={name}
        value={value}
        onChange={onChange}
      >
        <option value={allValue}>
          {allLabel}
        </option>

        {options.map(([value, label]) => (
          <option key={value} value={value}>
            {label}
          </option>
        ))}
      </select>
    </label>
  );
}


export default function JobFilters({
  values = DEFAULT_JOB_FILTERS,
  categories = [],
  onApply,
  onReset,
}) {
  const [draft, setDraft] = useState({
    ...DEFAULT_JOB_FILTERS,
    ...values,
  });

  const [error, setError] = useState("");

  function handleChange(event) {
    const { name, value } = event.target;

    setDraft((previous) => ({
      ...previous,
      [name]: value,
    }));

    setError("");
  }

  function handleSubmit(event) {
    event.preventDefault();

    if (
      draft.min_salary !== "" &&
      draft.max_salary !== "" &&
      Number(draft.min_salary) >
        Number(draft.max_salary)
    ) {
      setError(
        "Minimum salary cannot exceed maximum salary."
      );

      return;
    }

    onApply({
      ...draft,
      search: draft.search.trim(),
      town: draft.town.trim(),
    });
  }

  function handleReset() {
    setDraft({ ...DEFAULT_JOB_FILTERS });
    setError("");
    onReset();
  }

  return (
    <form
      className="ls-job-filter-panel"
      onSubmit={handleSubmit}
    >
      <div className="ls-job-filter-heading">
        <h2>Filters</h2>

        <button
          type="button"
          onClick={handleReset}
        >
          Reset all
        </button>
      </div>

      <label className="ls-job-filter-field">
        <span>Search</span>

        <input
          type="search"
          name="search"
          value={draft.search}
          onChange={handleChange}
          placeholder="Title, skills or company"
          maxLength={150}
        />
      </label>

      <FilterSelect
        label="District"
        name="district"
        value={draft.district}
        options={[
          ...areas.map(d=>[d,d]),
        ]}
        onChange={handleChange}
      />

      <label className="ls-job-filter-field">
        <span>Town or city</span>

        <input
          name="town"
          value={draft.town}
          onChange={handleChange}
          placeholder="Enter town"
          maxLength={100}
        />
      </label>

      <FilterSelect
        label="Job category"
        name="category"
        value={draft.category}
        allValue=""
        options={categories.map((category) => [
          category.slug,
          category.name,
        ])}
        onChange={handleChange}
      />

      <FilterSelect
        label="Employment type"
        name="employment_type"
        value={draft.employment_type}
        options={EMPLOYMENT_TYPES}
        onChange={handleChange}
      />

      <FilterSelect
        label="Work mode"
        name="work_mode"
        value={draft.work_mode}
        options={WORK_MODES}
        onChange={handleChange}
      />

      <FilterSelect
        label="Qualification"
        name="qualification"
        value={draft.qualification}
        options={QUALIFICATIONS}
        onChange={handleChange}
      />

      <FilterSelect
        label="Experience"
        name="experience_level"
        value={draft.experience_level}
        options={EXPERIENCE_LEVELS}
        onChange={handleChange}
      />

      <div className="ls-job-filter-divider" />

      <h3>Advertised salary</h3>

      <label className="ls-job-filter-field">
        <span>Minimum salary (₹)</span>

        <input
          type="number"
          name="min_salary"
          min="0"
          max="9999999999.99"
          step="0.01"
          value={draft.min_salary}
          onChange={handleChange}
          placeholder="Minimum"
        />
      </label>

      <label className="ls-job-filter-field">
        <span>Maximum salary (₹)</span>

        <input
          type="number"
          name="max_salary"
          min="0"
          max="9999999999.99"
          step="0.01"
          value={draft.max_salary}
          onChange={handleChange}
          placeholder="Maximum"
        />
      </label>

      <FilterSelect
        label="Salary period"
        name="salary_period"
        value={draft.salary_period}
        options={SALARY_PERIODS}
        onChange={handleChange}
      />

      <FilterSelect
        label="Date posted"
        name="posted_within"
        value={draft.posted_within}
        allValue=""
        allLabel="Any time"
        options={[
          ["1", "Last 24 hours"],
          ["7", "Last 7 days"],
          ["30", "Last 30 days"],
          ["90", "Last 90 days"],
        ]}
        onChange={handleChange}
      />

      {error && (
        <p className="ls-job-filter-error" role="alert">
          {error}
        </p>
      )}

      <button
        type="submit"
        className="ls-jobs-primary-button"
      >
        Apply Filters
      </button>
    </form>
  );
}