import {
  authenticatedRequest,
} from "./api";

import {
  publicRequest,
} from "./publicApi";


// ==========================================
// API CONFIGURATION
// ==========================================

const API_URL = (
  import.meta.env.VITE_API_URL ||
  "http://127.0.0.1:8001/api"
).replace(/\/+$/, "");


// ==========================================
// RECORD ID VALIDATION
// ==========================================

export function propertyId(value) {

  if (
    typeof value === "number" &&
    !Number.isSafeInteger(value)
  ) {
    throw new Error("Invalid property record ID.");
  }

  const id = String(value ?? "");

  if (!/^[1-9]\d*$/.test(id)) {
    throw new Error("Invalid property record ID.");
  }

  if (BigInt(id) > 9223372036854775807n) {
    throw new Error("Property record ID is out of range.");
  }

  return id;
}


// ==========================================
// QUERY PARAMETER BUILDER
// ==========================================

const QUERY_KEYS = {
  pageSize: "page_size",
  minPrice: "min_price",
  maxPrice: "max_price",
  minArea: "min_area",
  maxArea: "max_area",
  areaUnit: "area_unit",
  minBedrooms: "min_bedrooms",
  rentPeriod: "rent_period",
  postedWithin: "posted_within",
  availableBy: "available_by",
};


export function propertyQuery(filters = {}) {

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

    const apiKey = QUERY_KEYS[key] || key;

    if (Array.isArray(value)) {

      if (value.length) {
        params.set(apiKey, value.join(","));
      }

      return;
    }

    if (
      ["string", "number", "boolean"].includes(
        typeof value
      )
    ) {
      params.set(apiKey, String(value));
    }
  });

  const query = params.toString();

  return query ? `?${query}` : "";
}


// ==========================================
// RECORD VERSION VALIDATION
// ==========================================

export function propertyVersion(updatedAt) {

  if (
    typeof updatedAt !== "string" ||
    !updatedAt.trim()
  ) {
    throw new Error(
      "Refresh the property before submitting changes."
    );
  }

  return {
    expected_updated_at: updatedAt,
  };
}


// ==========================================
// PUBLIC REQUEST HELPER
// ==========================================

async function publicPropertyGet(
  endpoint = "",
  filters = {}
) {

  try {

    return await publicRequest(
      `properties/${endpoint}${propertyQuery(filters)}`,
      filters.signal
    );

  } catch (error) {

    if (error.status === 404) {
      error.message = "This property is unavailable.";
    }

    throw error;
  }
}


// ==========================================
// AUTHENTICATED REQUEST HELPERS
// ==========================================

function propertyRequest(endpoint, options = {}) {

  return authenticatedRequest(
    `properties/${endpoint}`,
    options
  );
}


function propertyGet(endpoint, filters = {}) {

  return propertyRequest(
    `${endpoint}${propertyQuery(filters)}`,
    {
      signal: filters.signal,
    }
  );
}


function adminRequest(endpoint, options = {}) {

  return authenticatedRequest(
    `admin/properties/${endpoint}`,
    options
  );
}


function adminGet(endpoint, filters = {}) {

  return adminRequest(
    `${endpoint}${propertyQuery(filters)}`,
    {
      signal: filters.signal,
    }
  );
}


// ==========================================
// PROPERTY API SERVICE
// ==========================================

export const propertyApi = {

  // ========================================
  // PUBLIC PROPERTY MARKETPLACE
  // ========================================

  getCategories(signal) {
    return publicPropertyGet(
      "categories/",
      { signal }
    );
  },

  getAmenities(signal) {
    return publicPropertyGet(
      "amenities/",
      { signal }
    );
  },

  getProperties(filters = {}) {
    return publicPropertyGet("", filters);
  },

  getProperty(id, signal) {
    return publicPropertyGet(
      `${propertyId(id)}/`,
      { signal }
    );
  },

  getFeaturedProperties(filters = {}) {
    return publicPropertyGet(
      "featured/",
      filters
    );
  },

  getStatistics(signal) {
    return publicPropertyGet(
      "statistics/",
      { signal }
    );
  },

  getSimilarProperties(id, signal) {
    return publicPropertyGet(
      `${propertyId(id)}/similar/`,
      { signal }
    );
  },

  getContact(id, signal) {
    return publicPropertyGet(
      `${propertyId(id)}/contact/`,
      { signal }
    );
  },

  // ========================================
  // PUBLIC PROPERTY IMAGES
  // ========================================

  getImageUrl(id, imageId) {

    if (!id || !imageId) return null;

    return (
      `${API_URL}/properties/` +
      `${propertyId(id)}/images/` +
      `${propertyId(imageId)}/`
    );
  },

  // ========================================
  // CUSTOMER WISHLIST
  // ========================================

  getSavedProperties(filters = {}) {
    return propertyGet("saved/", filters);
  },

  getSavedPropertyIds(signal) {
    return propertyGet(
      "saved/ids/",
      { signal }
    );
  },

  saveProperty(id, signal) {
    return propertyRequest(
      "saved/",
      {
        method: "POST",
        body: {
          listing: propertyId(id),
        },
        signal,
      }
    );
  },

  removeSavedProperty(id, signal) {
    return propertyRequest(
      `saved/${propertyId(id)}/`,
      {
        method: "DELETE",
        signal,
      }
    );
  },

  // ========================================
  // CUSTOMER ENQUIRIES
  // ========================================

  sendEnquiry(data, signal) {
    return propertyRequest(
      "enquiries/",
      {
        method: "POST",
        body: data,
        signal,
      }
    );
  },

  getMyEnquiries(filters = {}) {
    return propertyGet(
      "enquiries/",
      filters
    );
  },

  getEnquiry(id, signal) {
    return propertyGet(
      `enquiries/${propertyId(id)}/`,
      { signal }
    );
  },

  reportProperty(data, signal) {
    return propertyRequest(
      "reports/",
      {
        method: "POST",
        body: data,
        signal,
      }
    );
  },

  // ========================================
  // OWNER PROPERTY MANAGEMENT
  // ========================================

  getOwnerBusinesses(signal) {
    return propertyGet(
      "owner/businesses/",
      { signal }
    );
  },

  getOwnerStatistics(signal) {
    return propertyGet(
      "owner/statistics/",
      { signal }
    );
  },

  getOwnerProperties(filters = {}) {
    return propertyGet(
      "owner/",
      filters
    );
  },

  getOwnerProperty(id, signal) {
    return propertyGet(
      `owner/${propertyId(id)}/`,
      { signal }
    );
  },

  createProperty(data, signal) {
    return propertyRequest(
      "owner/",
      {
        method: "POST",
        body: data,
        signal,
      }
    );
  },

  updateProperty(id, data, updatedAt, signal) {
    return propertyRequest(
      `owner/${propertyId(id)}/`,
      {
        method: "PATCH",
        body: {
          ...data,
          ...propertyVersion(updatedAt),
        },
        signal,
      }
    );
  },

  submitProperty(id, updatedAt, signal) {
    return propertyRequest(
      `owner/${propertyId(id)}/submit/`,
      {
        method: "POST",
        body: propertyVersion(updatedAt),
        signal,
      }
    );
  },

  closeProperty(id, updatedAt, signal) {
    return propertyRequest(
      `owner/${propertyId(id)}/close/`,
      {
        method: "POST",
        body: propertyVersion(updatedAt),
        signal,
      }
    );
  },

  archiveProperty(id, updatedAt, signal) {
    return propertyRequest(
      `owner/${propertyId(id)}/archive/`,
      {
        method: "POST",
        body: propertyVersion(updatedAt),
        signal,
      }
    );
  },

  // ========================================
  // OWNER PROPERTY IMAGES
  // ========================================

  getOwnerImages(id, signal) {
    return propertyGet(
      `owner/${propertyId(id)}/images/`,
      { signal }
    );
  },

  uploadImage(
    id,
    file,
    updatedAt,
    altText = "",
    signal
  ) {

    if (!(file instanceof File)) {
      throw new Error("Select a valid image.");
    }

    if (file.size > 5 * 1024 * 1024) {
      throw new Error("Maximum image size is 5 MB.");
    }

    if (
      ![
        "image/jpeg",
        "image/png",
        "image/webp",
      ].includes(file.type)
    ) {
      throw new Error(
        "Only JPEG, PNG and WebP images are supported."
      );
    }

    const form = new FormData();

    form.append("image", file);
    form.append("alt_text", altText);

    form.append(
      "expected_updated_at",
      propertyVersion(updatedAt).expected_updated_at
    );

    return propertyRequest(
      `owner/${propertyId(id)}/images/`,
      {
        method: "POST",
        body: form,
        signal,
      }
    );
  },

  getOwnerImage(id, imageId, signal) {

    return propertyRequest(
      `owner/${propertyId(id)}/images/${propertyId(imageId)}/`,
      {
        responseType: "blob",
        signal,
      }
    );
  },

  deleteImage(id, imageId, updatedAt, signal) {

    return propertyRequest(
      `owner/${propertyId(id)}/images/${propertyId(imageId)}/`,
      {
        method: "DELETE",
        body: propertyVersion(updatedAt),
        signal,
      }
    );
  },

  setCoverImage(id, imageId, updatedAt, signal) {

    return propertyRequest(
      `owner/${propertyId(id)}/images/${propertyId(imageId)}/cover/`,
      {
        method: "POST",
        body: propertyVersion(updatedAt),
        signal,
      }
    );
  },

  reorderImages(id, imageIds, updatedAt, signal) {

    return propertyRequest(
      `owner/${propertyId(id)}/images/reorder/`,
      {
        method: "POST",
        body: {
          image_ids: imageIds.map(propertyId),
          ...propertyVersion(updatedAt),
        },
        signal,
      }
    );
  },

  // ========================================
  // OWNER ENQUIRIES
  // ========================================

  getOwnerEnquiries(filters = {}) {

    return propertyGet(
      "owner/enquiries/",
      filters
    );
  },

  updateEnquiryStatus(
    enquiryId,
    status,
    updatedAt,
    signal
  ) {

    return propertyRequest(
      `owner/enquiries/${propertyId(enquiryId)}/status/`,
      {
        method: "PATCH",
        body: {
          status,
          ...propertyVersion(updatedAt),
        },
        signal,
      }
    );
  },

  // ========================================
  // ADMIN PROPERTY MANAGEMENT
  // ========================================

  getAdminProperties(filters = {}) {
    return adminGet("", filters);
  },

  getAdminStatistics(signal) {
    return adminGet(
      "statistics/",
      { signal }
    );
  },

  getAdminProperty(id, signal) {
    return adminGet(
      `${propertyId(id)}/`,
      { signal }
    );
  },

  moderateProperty(
    id,
    action,
    reason,
    updatedAt,
    signal
  ) {

    return adminRequest(
      `${propertyId(id)}/moderate/`,
      {
        method: "POST",
        body: {
          action,
          reason: reason || "",
          ...propertyVersion(updatedAt),
        },
        signal,
      }
    );
  },

  setFeatured(
    id,
    featured,
    updatedAt,
    signal
  ) {

    if (typeof featured !== "boolean") {
      throw new Error("Invalid featured status.");
    }

    return adminRequest(
      `${propertyId(id)}/featured/`,
      {
        method: "PATCH",
        body: {
          is_featured: featured,
          ...propertyVersion(updatedAt),
        },
        signal,
      }
    );
  },

  getModerationHistory(id, filters = {}) {

    return adminGet(
      `${propertyId(id)}/history/`,
      filters
    );
  },

  getAdminImage(id, imageId, signal) {

    return adminRequest(
      `${propertyId(id)}/images/${propertyId(imageId)}/`,
      {
        responseType: "blob",
        signal,
      }
    );
  },

  getAdminReports(filters = {}) {

    return adminGet(
      "reports/",
      filters
    );
  },

  resolveReport(reportId, status, signal) {

    return adminRequest(
      `reports/${propertyId(reportId)}/resolve/`,
      {
        method: "PATCH",
        body: { status },
        signal,
      }
    );
  },

};

export default propertyApi;