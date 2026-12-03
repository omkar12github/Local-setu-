import { authenticatedRequest } from "./api.js";


// ==========================================
// VALIDATE BUSINESS ID
// ==========================================

function validateBusinessId(businessId) {

  const id = Number(businessId);

  if (!Number.isSafeInteger(id) || id <= 0) {

    throw new Error("Invalid business ID.");

  }

  return id;

}


// ==========================================
// SAVED BUSINESS API
// ==========================================

const savedApi = {


  // ========================================
  // GET ALL SAVED BUSINESSES
  // ========================================

  async getAll() {

    const response = await authenticatedRequest(

      "saved/",

      {
        method: "GET",
      }

    );

    if (!Array.isArray(response.saved_businesses)) {

      throw new Error(
        "Invalid saved businesses response."
      );

    }

    return response.saved_businesses;

  },


  // ========================================
  // GET SAVED BUSINESS IDS
  // ========================================

  async getIds() {

    const response = await authenticatedRequest(

      "saved/ids/",

      {
        method: "GET",
      }

    );

    if (!Array.isArray(response.business_ids)) {

      throw new Error(
        "Invalid saved business IDs response."
      );

    }

    return response.business_ids;

  },


  // ========================================
  // SAVE A BUSINESS
  // ========================================

  async save(businessId) {

    const id = validateBusinessId(businessId);

    const response = await authenticatedRequest(

      "saved/",

      {
        method: "POST",

        body: {
          business_id: id,
        },
      }

    );

    if (!response.success) {

      throw new Error(

        response.message ||
        "Unable to save this business."

      );

    }

    return response;

  },


  // ========================================
  // REMOVE SAVED BUSINESS
  // ========================================

  async remove(businessId) {

    const id = validateBusinessId(businessId);

    const response = await authenticatedRequest(

      `saved/${id}/`,

      {
        method: "DELETE",
      }

    );

    if (!response.success) {

      throw new Error(

        response.message ||
        "Unable to remove this business."

      );

    }

    return response;

  },

};


// ==========================================
// EXPORT SAVED BUSINESS API
// ==========================================

export default savedApi;