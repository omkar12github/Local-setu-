import { authenticatedRequest } from "./api";

import {
  shoppingQuery,
  shoppingId,
  shoppingImageSlot,
} from "./shoppingApi";


// ==========================================
// ADMIN API PREFIX
// ==========================================

const PREFIX = "admin/shops/";


// ==========================================
// ADMIN REQUEST HELPERS
// ==========================================

function adminGet(endpoint, filters = {}) {
  return authenticatedRequest(
    `${PREFIX}${endpoint}${shoppingQuery(filters)}`,
    {
      method: "GET",
      signal: filters.signal,
    }
  );
}


function adminWrite(endpoint, method, body) {
  return authenticatedRequest(
    `${PREFIX}${endpoint}`,
    {
      method,
      body,
    }
  );
}


// ==========================================
// TIMESTAMP VALIDATION
// ==========================================

function validateTimestamp(updatedAt) {
  if (
    typeof updatedAt !== "string" ||
    !updatedAt.trim()
  ) {
    throw new Error(
      "Refresh the record before making changes."
    );
  }

  // Preserve the original timestamp.
  // Do not convert it to a JavaScript Date.

  return updatedAt;
}


// ==========================================
// MODERATION PAYLOAD
// ==========================================

function moderationPayload(
  nextStatus,
  note,
  updatedAt
) {
  const validStatuses = [
    "pending",
    "approved",
    "rejected",
  ];

  if (!validStatuses.includes(nextStatus)) {
    throw new Error(
      "Invalid moderation status."
    );
  }

  const moderationNote = String(
    note ?? ""
  ).trim();

  if (
    nextStatus === "rejected" &&
    !moderationNote
  ) {
    throw new Error(
      "A rejection reason is required."
    );
  }

  if (moderationNote.length > 1000) {
    throw new Error(
      "Moderation note cannot exceed 1000 characters."
    );
  }

  return {
    status: nextStatus,
    moderation_note: moderationNote,
    expected_updated_at: validateTimestamp(
      updatedAt
    ),
  };
}


// ==========================================
// ADMIN SHOPPING API
// ==========================================

export const adminShoppingApi = {

  // ========================================
  // 1. DASHBOARD STATISTICS
  // ========================================

  getStatistics({ signal } = {}) {
    return adminGet(
      "statistics/",
      { signal }
    );
  },


  // ========================================
  // 2. CATEGORY MANAGEMENT
  // ========================================

  getCategories(filters = {}) {
    return adminGet(
      "categories/",
      filters
    );
  },

  getCategory(categoryId) {
    return adminGet(
      `categories/${shoppingId(categoryId)}/`
    );
  },

  createCategory(data) {
    return adminWrite(
      "categories/",
      "POST",
      data
    );
  },

  updateCategory(
    categoryId,
    data,
    updatedAt
  ) {
    return adminWrite(
      `categories/${shoppingId(categoryId)}/`,
      "PATCH",
      {
        ...data,
        expected_updated_at:
          validateTimestamp(updatedAt),
      }
    );
  },

  activateCategory(categoryId, updatedAt) {
    return adminShoppingApi.updateCategory(
      categoryId,
      { is_active: true },
      updatedAt
    );
  },

  deactivateCategory(categoryId, updatedAt) {
    return adminShoppingApi.updateCategory(
      categoryId,
      { is_active: false },
      updatedAt
    );
  },


  // ========================================
  // 3. SHOP MANAGEMENT
  // ========================================

  getShops(filters = {}) {
    return adminGet(
      "shops/",
      filters
    );
  },

  getShop(shopId) {
    return adminGet(
      `shops/${shoppingId(shopId)}/`
    );
  },


  // ========================================
  // 4. PRODUCT MANAGEMENT
  // ========================================

  getProducts(filters = {}) {
    return adminGet(
      "products/",
      filters
    );
  },

  getProduct(productId) {
    return adminGet(
      `products/${shoppingId(productId)}/`
    );
  },

  moderateProduct(
    productId,
    nextStatus,
    note,
    updatedAt
  ) {
    return adminWrite(
      `products/${shoppingId(productId)}/moderate/`,
      "PATCH",
      moderationPayload(
        nextStatus,
        note,
        updatedAt
      )
    );
  },

  approveProduct(productId, updatedAt) {
    return adminShoppingApi.moderateProduct(
      productId,
      "approved",
      "",
      updatedAt
    );
  },

  rejectProduct(
    productId,
    reason,
    updatedAt
  ) {
    return adminShoppingApi.moderateProduct(
      productId,
      "rejected",
      reason,
      updatedAt
    );
  },


  // ========================================
  // 5. PRIVATE PRODUCT IMAGE PREVIEW
  // ========================================

  getProductImage(
    productId,
    slot,
    { signal } = {}
  ) {
    return authenticatedRequest(
      `${PREFIX}products/${shoppingId(productId)}/` +
      `images/${shoppingImageSlot(slot)}/`,
      {
        method: "GET",
        responseType: "blob",
        signal,
      }
    );
  },


  // ========================================
  // 6. OFFER MANAGEMENT
  // ========================================

  getOffers(filters = {}) {
    return adminGet(
      "offers/",
      filters
    );
  },

  getOffer(offerId) {
    return adminGet(
      `offers/${shoppingId(offerId)}/`
    );
  },

  moderateOffer(
    offerId,
    nextStatus,
    note,
    updatedAt
  ) {
    return adminWrite(
      `offers/${shoppingId(offerId)}/moderate/`,
      "PATCH",
      moderationPayload(
        nextStatus,
        note,
        updatedAt
      )
    );
  },

  approveOffer(offerId, updatedAt) {
    return adminShoppingApi.moderateOffer(
      offerId,
      "approved",
      "",
      updatedAt
    );
  },

  rejectOffer(
    offerId,
    reason,
    updatedAt
  ) {
    return adminShoppingApi.moderateOffer(
      offerId,
      "rejected",
      reason,
      updatedAt
    );
  },

};


export default adminShoppingApi;