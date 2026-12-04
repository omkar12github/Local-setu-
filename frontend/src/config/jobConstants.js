export const employmentTypes = [
  { value: "full_time", label: "Full-time" },
  { value: "part_time", label: "Part-time" },
  { value: "internship", label: "Internship" },
  { value: "apprenticeship", label: "Apprenticeship" },
  { value: "contract", label: "Contract" },
  { value: "temporary", label: "Temporary" },
];


export const workModes = [
  { value: "onsite", label: "On-site" },
  { value: "remote", label: "Remote" },
  { value: "hybrid", label: "Hybrid" },
];


export const jobQualifications = [
  { value: "not_specified", label: "Not specified" },
  { value: "10th", label: "10th pass" },
  { value: "12th", label: "12th pass" },
  { value: "iti", label: "ITI" },
  { value: "diploma", label: "Diploma" },
  { value: "graduate", label: "Graduate" },
  { value: "postgraduate", label: "Postgraduate" },
  { value: "professional", label: "Professional qualification" },
  { value: "other", label: "Other qualification" },
];


export const experienceLevels = [
  { value: "any", label: "Any experience" },
  { value: "fresher", label: "Fresher" },
  { value: "under_one", label: "Less than 1 year" },
  { value: "one_three", label: "1 to 3 years" },
  { value: "three_five", label: "3 to 5 years" },
  { value: "five_plus", label: "5 or more years" },
];


export const salaryPeriods = [
  { value: "hourly", label: "Per hour" },
  { value: "daily", label: "Per day" },
  { value: "monthly", label: "Per month" },
  { value: "yearly", label: "Per year" },
  { value: "fixed", label: "Fixed stipend or contract" },
];


export const jobModerationStatuses = [
  { value: "pending", label: "Pending" },
  { value: "approved", label: "Approved" },
  { value: "rejected", label: "Rejected" },
];


export const recruitmentStatuses = [
  { value: "draft", label: "Draft" },
  { value: "open", label: "Open" },
  { value: "paused", label: "Paused" },
  { value: "closed", label: "Closed" },
];


export const applicationStatuses = [
  { value: "submitted", label: "Submitted" },
  { value: "under_review", label: "Under review" },
  { value: "shortlisted", label: "Shortlisted" },
  { value: "interview", label: "Interview requested" },
  { value: "selected", label: "Selected" },
  { value: "rejected", label: "Rejected" },
  { value: "withdrawn", label: "Withdrawn" },
];


export const jobReportReasons = [
  { value: "fake_job", label: "Fake or misleading job" },
  { value: "recruitment_fee", label: "Suspicious recruitment fee" },
  { value: "incorrect_details", label: "Incorrect job information" },
  { value: "unsafe_work", label: "Unsafe employment" },
  { value: "discrimination", label: "Discriminatory listing" },
  { value: "privacy", label: "Privacy concern" },
  { value: "spam", label: "Spam" },
  { value: "other", label: "Other" },
];


export const jobReportStatuses = [
  { value: "pending", label: "Pending" },
  { value: "resolved", label: "Resolved" },
  { value: "dismissed", label: "Dismissed" },
];


// ==========================================
// APPLICATION TRANSITIONS
// ==========================================

export const employerApplicationTransitions = {
  submitted: [
    "under_review",
    "shortlisted",
    "rejected",
  ],

  under_review: [
    "shortlisted",
    "interview",
    "rejected",
  ],

  shortlisted: [
    "interview",
    "selected",
    "rejected",
  ],

  interview: [
    "selected",
    "rejected",
  ],

  selected: [],

  rejected: [],

  withdrawn: [],
};


export const withdrawableApplicationStatuses = [
  "submitted",
  "under_review",
  "shortlisted",
  "interview",
  "selected",
];


export function getAllowedApplicationStatuses(status) {
  return employerApplicationTransitions[status] || [];
}


export function canWithdrawApplication(status) {
  return withdrawableApplicationStatuses.includes(status);
}


// ==========================================
// DISPLAY HELPERS
// ==========================================

export function getChoiceLabel(choices, value) {
  return choices.find(
    (item) => item.value === value
  )?.label || "Unknown";
}


export function getApplicationStatusLabel(value) {
  return getChoiceLabel(applicationStatuses, value);
}


export function getEmploymentTypeLabel(value) {
  return getChoiceLabel(employmentTypes, value);
}


export function getWorkModeLabel(value) {
  return getChoiceLabel(workModes, value);
}


export function getQualificationLabel(value) {
  return getChoiceLabel(jobQualifications, value);
}


export function getExperienceLabel(value) {
  return getChoiceLabel(experienceLevels, value);
}


export function getSalaryPeriodLabel(value) {
  return getChoiceLabel(salaryPeriods, value);
}


// ==========================================
// VALIDATION LIMITS
// ==========================================

export const JOB_LIMITS = Object.freeze({
  title: 200,
  description: 5000,
  requirements: 3000,
  skills: 1000,
  applicationMessage: 2000,
  moderationNote: 1000,
  reportDescription: 1000,
  vacancies: 1000,
  resumeBytes: 5 * 1024 * 1024,
  pageSize: 12,
  maxPageSize: 50,
  minimumAge: 18,
});


export const JOB_RECRUITMENT_FEES_ALLOWED = false;


export const JOB_RESUME_ACCEPT = "application/pdf,.pdf";