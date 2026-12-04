import { authenticatedRequest } from "./api";
import { publicRequest } from "./publicApi";


// ==========================================
// QUERY PARAMETER MAPPING
// ==========================================

const QUERY_KEY_MAP = {
  pageSize: "page_size",
  employerId: "employer_id",
  jobId: "job_id",
  employmentType: "employment_type",
  workMode: "work_mode",
  experienceLevel: "experience_level",
  minSalary: "min_salary",
  maxSalary: "max_salary",
  salaryPeriod: "salary_period",
  postedWithin: "posted_within",
  recruitmentStatus: "recruitment_status",
  businessStatus: "business_status",
  isActive: "is_active",
};


// ==========================================
// BUILD QUERY PARAMETERS
// ==========================================

export function jobsQuery(filters = {}) {
  const params = new URLSearchParams();

  Object.entries(filters).forEach(([key, value]) => {
    if (
      key === "signal" ||
      value === undefined ||
      value === null ||
      value === ""
    ) {
      return;
    }

    if (
      !["string", "number", "boolean"].includes(
        typeof value
      )
    ) {
      return;
    }

    const apiKey = QUERY_KEY_MAP[key] || key;

    params.set(apiKey, String(value));
  });

  const query = params.toString();

  return query ? `?${query}` : "";
}


// ==========================================
// RECORD ID VALIDATION
// ==========================================

export function jobIdPath(id) {
  if (
    typeof id === "number" &&
    !Number.isSafeInteger(id)
  ) {
    throw new Error("Invalid record ID.");
  }

  const value = String(id ?? "");

  if (!/^[1-9]\d*$/.test(value)) {
    throw new Error("Invalid record ID.");
  }

  if (BigInt(value) > 9223372036854775807n) {
    throw new Error("Record ID is out of range.");
  }

  return value;
}


// ==========================================
// RECORD VERSION VALIDATION
// ==========================================

export function withJobVersion(data = {}, updatedAt) {
  const version =
    updatedAt ?? data.expected_updated_at;

  if (
    typeof version !== "string" ||
    !version.trim()
  ) {
    throw new Error(
      "Refresh the record before submitting changes."
    );
  }

  return {
    ...data,
    expected_updated_at: version,
  };
}


// ==========================================
// PUBLIC REQUEST HELPER
// ==========================================

function publicJobsGet(endpoint, filters = {}) {
  return publicRequest(
    `jobs/${endpoint}${jobsQuery(filters)}`,
    filters.signal
  );
}


// ==========================================
// AUTHENTICATED REQUEST HELPERS
// ==========================================

export function jobsRequest(endpoint, options = {}) {
  return authenticatedRequest(
    `jobs/${endpoint}`,
    options
  );
}


export function jobsGet(endpoint, filters = {}) {
  return jobsRequest(
    `${endpoint}${jobsQuery(filters)}`,
    {
      signal: filters.signal,
    }
  );
}


// ==========================================
// COMPLETE JOBS API SERVICE
// ==========================================

export const jobsApi = {

  // ========================================
  // PUBLIC JOB CATEGORIES
  // ========================================

  getCategories(signal) {
    return publicJobsGet(
      "categories/",
      { signal }
    );
  },


  // ========================================
  // PUBLIC EMPLOYERS
  // ========================================

  getEmployers(filters = {}) {
    return publicJobsGet(
      "employers/",
      filters
    );
  },

  getEmployer(employerId, signal) {
    return publicJobsGet(
      `employers/${jobIdPath(employerId)}/`,
      { signal }
    );
  },

  getEmployerJobs(employerId, filters = {}) {
    return publicJobsGet(
      `employers/${jobIdPath(employerId)}/jobs/`,
      filters
    );
  },


  // ========================================
  // PUBLIC JOB LISTINGS
  // ========================================

  getJobs(filters = {}) {
    return publicJobsGet(
      "listings/",
      filters
    );
  },

  getJob(jobId, signal) {
    return publicJobsGet(
      `listings/${jobIdPath(jobId)}/`,
      { signal }
    );
  },

  getStatistics(signal) {
    return publicJobsGet(
      "statistics/",
      { signal }
    );
  },


  // ========================================
  // CAREER PROFILE
  // ========================================

  getProfile(signal) {
    return jobsGet(
      "seeker/profile/",
      { signal }
    );
  },

  createProfile(data, signal) {
    return jobsRequest(
      "seeker/profile/",
      {
        method: "POST",
        body: data,
        signal,
      }
    );
  },

  updateProfile(data, updatedAt, signal) {
    return jobsRequest(
      "seeker/profile/",
      {
        method: "PATCH",
        body: withJobVersion(
          data,
          updatedAt
        ),
        signal,
      }
    );
  },


  // ========================================
  // PRIVATE RESUME MANAGEMENT
  // Backend authorization remains required.
  // ========================================

  getResumes(signal) {
    return jobsGet(
      "seeker/resumes/",
      { signal }
    );
  },

  uploadResume(file, signal) {
    const formData = new FormData();

    formData.append("file", file);

    return jobsRequest(
      "seeker/resumes/",
      {
        method: "POST",
        body: formData,
        signal,
      }
    );
  },

  getResume(resumeId, signal) {
    return jobsGet(
      `seeker/resumes/${jobIdPath(resumeId)}/`,
      { signal }
    );
  },

  deleteResume(resumeId, signal) {
    return jobsRequest(
      `seeker/resumes/${jobIdPath(resumeId)}/`,
      {
        method: "DELETE",
        signal,
      }
    );
  },

  downloadResume(resumeId, signal) {
    return jobsRequest(
      `seeker/resumes/${jobIdPath(resumeId)}/download/`,
      {
        responseType: "pdf",
        signal,
      }
    );
  },


  // ========================================
  // JOB APPLICATION MANAGEMENT
  // Backend eligibility restrictions apply.
  // ========================================

  applyForJob(data, signal) {
    return jobsRequest(
      "applications/",
      {
        method: "POST",
        body: data,
        signal,
      }
    );
  },

  getMyApplications(filters = {}) {
    return jobsGet(
      "applications/my/",
      filters
    );
  },

  getApplicationStatistics(signal) {
    return jobsGet(
      "applications/my/statistics/",
      { signal }
    );
  },

  getApplication(applicationId, signal) {
    return jobsGet(
      `applications/my/${jobIdPath(applicationId)}/`,
      { signal }
    );
  },

  withdrawApplication(
    applicationId,
    updatedAt,
    signal
  ) {
    return jobsRequest(
      `applications/my/${jobIdPath(applicationId)}/withdraw/`,
      {
        method: "PATCH",

        body: withJobVersion(
          {},
          updatedAt
        ),

        signal,
      }
    );
  },


  // ========================================
  // SAVED JOBS
  // ========================================

  getSavedJobs(filters = {}) {
    return jobsGet(
      "saved/",
      filters
    );
  },

  getSavedJobIds(signal) {
    return jobsGet(
      "saved/ids/",
      { signal }
    );
  },

  getSavedJobStatistics(signal) {
    return jobsGet(
      "saved/statistics/",
      { signal }
    );
  },

  saveJob(jobId, signal) {
    return jobsRequest(
      "saved/",
      {
        method: "POST",

        body: {
          job_id: jobIdPath(jobId),
        },

        signal,
      }
    );
  },

  removeSavedJob(jobId, signal) {
    return jobsRequest(
      `saved/${jobIdPath(jobId)}/`,
      {
        method: "DELETE",
        signal,
      }
    );
  },


  // ========================================
  // JOB REPORTING
  // ========================================

  reportJob(data, signal) {
    return jobsRequest(
      "reports/",
      {
        method: "POST",
        body: data,
        signal,
      }
    );
  },

  getMyReports(filters = {}) {
    return jobsGet(
      "reports/my/",
      filters
    );
  },

  getReport(reportId, signal) {
    return jobsGet(
      `reports/my/${jobIdPath(reportId)}/`,
      { signal }
    );
  },

};


// ==========================================
// DEFAULT EXPORT
// ==========================================

export default jobsApi;