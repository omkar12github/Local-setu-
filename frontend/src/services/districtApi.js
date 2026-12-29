import { sharedRead } from "./sharedRead.mjs";
import { authenticatedRequest } from "./api.js";

const API = (
  import.meta.env.VITE_API_URL ||
  "http://127.0.0.1:8000/api"
).replace(/\/+$/, "");

const ORIGIN = new URL(API, window.location.origin).origin;

export function districtImageUrl(path) {
  if (!path) return null;

  return new URL(path, ORIGIN).href;
}

async function publicRequest(endpoint, signal) {

  const response = await fetch(
    `${API}/${endpoint}`,
    {
      signal,
      cache: "no-store"
    }
  );

  if (!response.ok) {
    throw new Error("Unable to load district information.");
  }

  return response.json();
}

const readDistricts = sharedRead(publicRequest, 60_000);

function invalidateDistricts(result) {
  readDistricts.clear();
  return result;
}

export const districtApi = {

  getAll(signal) {
    return readDistricts("districts/", signal);
  },

  getDistrict(slug, signal) {
    return publicRequest(
      `districts/${encodeURIComponent(slug)}/`,
      signal
    );
  },

  update(slug, formData) {
    return authenticatedRequest(
      `admin/districts/${encodeURIComponent(slug)}/`,
      {
        method: "PATCH",
        body: formData
      }
    ).then(invalidateDistricts);
  },

  removeImage(slug) {
    return authenticatedRequest(
      `admin/districts/${encodeURIComponent(slug)}/`,
      {
        method: "DELETE"
      }
    ).then(invalidateDistricts);
  }

};

export default districtApi;
