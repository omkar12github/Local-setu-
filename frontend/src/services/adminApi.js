
import { authenticatedRequest } from "./api.js";


export const adminApi = {

  getUsers() {
    return authenticatedRequest("admin/users/");
  },

  getBusinesses() {
    return authenticatedRequest("admin/businesses/");
  },

  reviewBusiness(business, status, reviewNote = "") {

    return authenticatedRequest(
      `admin/businesses/${business.id}/review/`,
      {
        method: "PATCH",

        body: {
          status,
          review_note: reviewNote,
          expected_updated_at: business.updated_at,
        },
      }
    );
  },

};


export default adminApi;
