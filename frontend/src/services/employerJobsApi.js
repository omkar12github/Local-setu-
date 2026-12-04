import {
  jobsGet,
  jobsRequest,
  jobIdPath,
  withJobVersion,
} from "./jobsApi";


export const employerJobsApi = {

  // REGISTERED BUSINESSES

  getBusinesses(signal) {
    return jobsGet("owner/businesses/", { signal });
  },


  // EMPLOYER PROFILES

  getEmployers(filters = {}) {
    return jobsGet("owner/employers/", filters);
  },

  getEmployer(id, signal) {
    return jobsGet(
      `owner/employers/${jobIdPath(id)}/`,
      { signal }
    );
  },

  createEmployerProfile(businessId, data, signal) {
    return jobsRequest(
      `owner/businesses/${jobIdPath(businessId)}/profile/`,
      { method: "POST", body: data, signal }
    );
  },

  updateEmployerProfile(id, data, signal) {
    return jobsRequest(
      `owner/employers/${jobIdPath(id)}/`,
      { method: "PATCH", body: data, signal }
    );
  },


  // JOB LISTINGS

  getJobs(filters = {}) {
    return jobsGet("owner/jobs/", filters);
  },

  getJob(id, signal) {
    return jobsGet(
      `owner/jobs/${jobIdPath(id)}/`,
      { signal }
    );
  },

  createJob(data, signal) {
    return jobsRequest("owner/jobs/", {
      method: "POST",
      body: data,
      signal,
    });
  },

  updateJob(id, data, updatedAt, signal) {
    return jobsRequest(
      `owner/jobs/${jobIdPath(id)}/`,
      {
        method: "PATCH",
        body: withJobVersion(data, updatedAt),
        signal,
      }
    );
  },

  deleteJob(id, updatedAt, signal) {
    return jobsRequest(
      `owner/jobs/${jobIdPath(id)}/`,
      {
        method: "DELETE",
        body: withJobVersion({}, updatedAt),
        signal,
      }
    );
  },


  // RECRUITMENT STATUS

  updateRecruitmentStatus(id, value, updatedAt, signal) {
    return jobsRequest(
      `owner/jobs/${jobIdPath(id)}/recruitment/`,
      {
        method: "PATCH",
        body: withJobVersion(
          { recruitment_status: value },
          updatedAt
        ),
        signal,
      }
    );
  },

  openRecruitment(id, updatedAt, signal) {
    return employerJobsApi.updateRecruitmentStatus(
      id, "open", updatedAt, signal
    );
  },

  pauseRecruitment(id, updatedAt, signal) {
    return employerJobsApi.updateRecruitmentStatus(
      id, "paused", updatedAt, signal
    );
  },

  closeRecruitment(id, updatedAt, signal) {
    return employerJobsApi.updateRecruitmentStatus(
      id, "closed", updatedAt, signal
    );
  },


  // JOB STATISTICS

  getJobStatistics(filters = {}) {
    return jobsGet(
      "owner/jobs/statistics/",
      filters
    );
  },


  // EXISTING APPLICATION RECORDS

  getApplications(filters = {}) {
    return jobsGet(
      "owner/applications/",
      filters
    );
  },

  getApplication(id, signal) {
    return jobsGet(
      `owner/applications/${jobIdPath(id)}/`,
      { signal }
    );
  },

  getApplicationStatistics(filters = {}) {
    return jobsGet(
      "owner/applications/statistics/",
      filters
    );
  },

  updateApplicationStatus(id, data, updatedAt, signal) {
    return jobsRequest(
      `owner/applications/${jobIdPath(id)}/status/`,
      {
        method: "PATCH",
        body: withJobVersion(data, updatedAt),
        signal,
      }
    );
  },


  // PRIVATE DOCUMENT ACCESS
  // Backend download restrictions remain enforced.

  downloadApplicationResume(id, signal) {
    return jobsRequest(
      `owner/applications/${jobIdPath(id)}/resume/`,
      {
        responseType: "pdf",
        signal,
      }
    );
  },

};

export default employerJobsApi;