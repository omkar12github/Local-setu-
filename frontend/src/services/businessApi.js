
import { authenticatedRequest } from "./api.js";


export const businessApi = {

  getAll() {
    return authenticatedRequest("businesses/");
  },

  getById(id) {
    return authenticatedRequest(`businesses/${id}/`);
  },

  create(data) {
    return authenticatedRequest("businesses/", {
      method: "POST",
      body: data,
    });
  },

  update(id, data) {
    return authenticatedRequest(`businesses/${id}/`, {
      method: "PATCH",
      body: data,
    });
  },

  remove(id) {
    return authenticatedRequest(`businesses/${id}/`, {
      method: "DELETE",
    });
  },

};


export default businessApi;
