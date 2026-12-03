import { authenticatedRequest } from "./api.js";

const BASE = "admin/accounts/";

export const accountApi = {

  getAccounts(filters = {}) {

    const params = new URLSearchParams();

    Object.entries(filters).forEach(([key, value]) => {

      if (value !== "" && value != null && value !== "all") {
        params.set(key, String(value));
      }

    });

    return authenticatedRequest(
      `${BASE}?${params.toString()}`
    );
  },

  getStats() {
    return authenticatedRequest(`${BASE}stats/`);
  },

  getLogs(page = 1) {
    return authenticatedRequest(`${BASE}logs/?page=${page}`);
  },

  performAction(account, action, reason) {

    return authenticatedRequest(
      `${BASE}${account.id}/action/`,
      {
        method: "PATCH",

        body: {
          action,
          reason,
          expected_updated_at: account.updated_at,
        },
      }
    );
  },

};

export default accountApi;