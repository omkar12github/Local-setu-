import {
  authenticatedRequest as request,
} from "./api.js";

const BASE = "admin/festival-offers/";

export const festivalOffersApi = {

  list(signal) {

    return request(BASE, { signal });

  },

  campaigns(signal) {

    return request("admin/campaigns/", {
      signal,
    });

  },

  plans(signal) {

    return request("admin/business-plans/", {
      signal,
    });

  },

  create(body) {

    return request(BASE, {
      method: "POST",
      body,
    });

  },

  update(offer, changes) {

    return request(BASE + offer.id + "/", {
      method: "PATCH",
      body: {
        ...changes,
        expected_updated_at: offer.updated_at,
      },
    });

  },

};
