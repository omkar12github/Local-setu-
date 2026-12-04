import { authenticatedRequest } from "./api";

import {
  jobsQuery,
  jobIdPath,
  withJobVersion,
} from "./jobsApi";


// ==========================================
// ADMIN REQUEST HELPERS
// ==========================================

function request(endpoint, options = {}) {
  return authenticatedRequest(
    `admin/jobs/${endpoint}`,
    options
  );
}

function get(endpoint, filters = {}) {
  return request(
    `${endpoint}${jobsQuery(filters)}`,
    { signal: filters.signal }
  );
}


// ==========================================
// ADMIN JOBS API
// ==========================================

export const adminJobsApi = {

  // STATISTICS

  getStatistics(signal) {
    return get("statistics/", { signal });
  },


  // CATEGORY MANAGEMENT

  getCategories(signal) {
    return get("categories/", { signal });
  },

  getCategory(id, signal) {
    return get(
      `categories/${jobIdPath(id)}/`,
      { signal }
    );
  },

  createCategory(data, signal) {
    return request("categories/", {
      method: "POST",
      body: data,
      signal,
    });
  },

  updateCategory(id, data, updatedAt, signal) {
    return request(
      `categories/${jobIdPath(id)}/`,
      {
        method: "PATCH",
        body: withJobVersion(data, updatedAt),
        signal,
      }
    );
  },

  activateCategory(id, updatedAt, signal) {
    return adminJobsApi.updateCategory(
      id,
      { is_active: true },
      updatedAt,
      signal
    );
  },

  deactivateCategory(id, updatedAt, signal) {
    return adminJobsApi.updateCategory(
      id,
      { is_active: false },
      updatedAt,
      signal
    );
  },


  // EMPLOYER MONITORING

  getEmployers(filters = {}) {
    return get("employers/", filters);
  },

  getEmployer(id, signal) {
    return get(
      `employers/${jobIdPath(id)}/`,
      { signal }
    );
  },


  // JOB LISTINGS

  getJobs(filters = {}) {
    return get("listings/", filters);
  },

  getJob(id, signal) {
    return get(
      `listings/${jobIdPath(id)}/`,
      { signal }
    );
  },


  // JOB MODERATION

  moderateJob(id, data, updatedAt, signal) {
    return request(
      `listings/${jobIdPath(id)}/moderation/`,
      {
        method: "PATCH",
        body: withJobVersion(data, updatedAt),
        signal,
      }
    );
  },

  approveJob(id, note, updatedAt, signal) {
    return adminJobsApi.moderateJob(
      id,
      {
        status: "approved",
        moderation_note: note,
      },
      updatedAt,
      signal
    );
  },

  rejectJob(id, note, updatedAt, signal) {
    return adminJobsApi.moderateJob(
      id,
      {
        status: "rejected",
        moderation_note: note,
      },
      updatedAt,
      signal
    );
  },

  returnJobToPending(id, note, updatedAt, signal) {
    return adminJobsApi.moderateJob(
      id,
      {
        status: "pending",
        moderation_note: note,
      },
      updatedAt,
      signal
    );
  },


  // REPORT MANAGEMENT

  getReports(filters = {}) {
    return get("reports/", filters);
  },

  getReport(id, signal) {
    return get(
      `reports/${jobIdPath(id)}/`,
      { signal }
    );
  },

  resolveReport(id, data, updatedAt, signal) {
    return request(
      `reports/${jobIdPath(id)}/resolve/`,
      {
        method: "PATCH",
        body: withJobVersion(data, updatedAt),
        signal,
      }
    );
  },

  markReportResolved(id, note, updatedAt, signal) {
    return adminJobsApi.resolveReport(
      id,
      {
        status: "resolved",
        admin_note: note,
      },
      updatedAt,
      signal
    );
  },

  dismissReport(id, note, updatedAt, signal) {
    return adminJobsApi.resolveReport(
      id,
      {
        status: "dismissed",
        admin_note: note,
      },
      updatedAt,
      signal
    );
  },

};

export default adminJobsApi;