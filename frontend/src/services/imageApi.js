
import { authenticatedRequest } from "./api.js";


// ==========================================
// BUSINESS IMAGE API
// ==========================================

export const imageApi = {

  getImages(businessId) {

    return authenticatedRequest(
      `businesses/${businessId}/images/`
    );

  },


  uploadImage(businessId, slot, file) {

    const formData = new FormData();

    formData.append("image", file);

    return authenticatedRequest(
      `businesses/${businessId}/images/${slot}/`,
      {
        method: "PUT",
        body: formData,
      }
    );

  },


  removeImage(businessId, slot) {

    return authenticatedRequest(
      `businesses/${businessId}/images/${slot}/`,
      {
        method: "DELETE",
      }
    );

  },

};


// ==========================================
// PUBLIC IMAGE URL
// ==========================================

const API_URL = (
  import.meta.env.VITE_API_URL ||
  "http://127.0.0.1:8001/api"
).replace(/\/+$/, "");


export function publicImageUrl(path) {

  if (!path) return "";

  try {

    const base = new URL(
      API_URL,
      window.location.origin
    );

    const url = new URL(
      path,
      `${base.href}/`
    );

    return url.origin === base.origin
      ? url.href
      : "";

  } catch {

    return "";

  }
}


export default imageApi;
