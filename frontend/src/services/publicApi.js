import { sharedRead } from "./sharedRead.mjs";

const API_URL = (
  import.meta.env.VITE_API_URL ||
  "http://127.0.0.1:8001/api"
).replace(/\/+$/, "");


// ==========================================
// PUBLIC API REQUEST
// ==========================================

async function publicRequest(endpoint, signal) {

  const response = await fetch(
    `${API_URL}/${endpoint}`,
    {
      method: "GET",

      headers: {
        Accept: "application/json",
      },

      cache: "no-store",

      signal,
    }
  );

  if (!response.ok) {

    const error = new Error(
      response.status === 404
        ? "This business is no longer available."
        : `Unable to load data (${response.status}).`
    );

    error.status = response.status;

    throw error;
  }

  return response.json();
}


// ==========================================
// GET ALL APPROVED BUSINESSES
// ==========================================

export async function getPublicBusinesses({
  district,
  category,
  signal,
} = {}) {

  const params = new URLSearchParams();

  if (district) {
    params.set("district", district);
  }

  if (category) {
    params.set("category", category);
  }

  const query = params.toString();

  const data = await publicRequest(
    `businesses/public/${query ? `?${query}` : ""}`,
    signal
  );

  if (!Array.isArray(data)) {

    throw new Error(
      "Invalid business API response."
    );

  }

  return data;
}


// ==========================================
// GET INDIVIDUAL BUSINESS DETAILS
// ==========================================

const readBusiness = sharedRead(publicRequest);

export async function getPublicBusiness(id, signal) {

  const data = await readBusiness(
    `businesses/public/${encodeURIComponent(id)}/`,
    signal
  );

  if (!data.business || !Array.isArray(data.related)) {

    throw new Error(
      "Invalid business details response."
    );

  }

  return data;
}
export { publicRequest };
