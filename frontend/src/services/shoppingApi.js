import { authenticatedRequest } from "./api";
import { publicRequest } from "./publicApi";


// ==========================================
// API CONFIGURATION
// ==========================================

const API_URL = (
  import.meta.env.VITE_API_URL ||
  "http://127.0.0.1:8001/api"
).replace(/\/+$/, "");


// ==========================================
// QUERY PARAMETER HELPER
// ==========================================

export function shoppingQuery(filters = {}) {
  const params = new URLSearchParams();

  const aliases = {
    pageSize: "page_size",
    shopId: "shop_id",
    minPrice: "min_price",
    maxPrice: "max_price",
    stockStatus: "stock_status",
  };

  Object.entries(filters).forEach(([key, value]) => {
    if (
      key === "signal" ||
      value === undefined ||
      value === null ||
      value === "" ||
      value === "all"
    ) {
      return;
    }

    params.set(
      aliases[key] || key,
      String(value)
    );
  });

  const query = params.toString();

  return query ? `?${query}` : "";
}


// ==========================================
// VALIDATE RECORD ID
// ==========================================

export function shoppingId(value) {
  const id = String(value);

  if (!/^[1-9]\d*$/.test(id)) {
    throw new Error("Invalid record ID.");
  }

  return id;
}


// ==========================================
// VALIDATE IMAGE SLOT
// ==========================================

export function shoppingImageSlot(value) {
  const slot = Number(value);

  if (
    !Number.isInteger(slot) ||
    slot < 1 ||
    slot > 5
  ) {
    throw new Error(
      "Image slot must be between 1 and 5."
    );
  }

  return slot;
}


// ==========================================
// PUBLIC PRODUCT IMAGE URL
// ==========================================

export function shoppingImageUrl(path) {
  if (!path) return "";

  try {
    const base = new URL(
      `${API_URL}/`,
      window.location.origin
    );

    const url = new URL(path, base);

    if (url.origin !== base.origin) {
      return "";
    }

    const prefix =
      `${base.pathname}shops/products/`;

    if (!url.pathname.startsWith(prefix)) {
      return "";
    }

    const remaining = url.pathname.slice(
      prefix.length
    );

    if (!/^[1-9]\d*\/images\/[1-5]\/$/.test(remaining)) {
      return "";
    }

    return url.href;
  } catch {
    return "";
  }
}


// ==========================================
// REQUEST HELPERS
// ==========================================

function publicGet(endpoint, filters = {}) {
  return publicRequest(
    `shops/${endpoint}${shoppingQuery(filters)}`,
    filters.signal
  );
}


function privateGet(endpoint, filters = {}) {
  return authenticatedRequest(
    `shops/${endpoint}${shoppingQuery(filters)}`,
    {
      method: "GET",
      signal: filters.signal,
    }
  );
}


function privateWrite(endpoint, method, body) {
  return authenticatedRequest(
    `shops/${endpoint}`,
    {
      method,
      ...(body !== undefined ? { body } : {}),
    }
  );
}


// ==========================================
// SHOPPING API SERVICE
// ==========================================

export const shoppingApi = {

  // ========================================
  // 1. PUBLIC SHOP CATEGORIES
  // ========================================

  getCategories({ signal } = {}) {
    return publicGet("categories/", { signal });
  },


  // ========================================
  // 2. PUBLIC SHOP LISTINGS
  // ========================================

  getShops(filters = {}) {
    return publicGet("public/", filters);
  },

  getShop(shopId, { signal } = {}) {
    return publicGet(
      `public/${shoppingId(shopId)}/`,
      { signal }
    );
  },


  // ========================================
  // 3. PUBLIC PRODUCT CATALOGUE
  // ========================================

  getProducts(filters = {}) {
    return publicGet("products/", filters);
  },

  getProduct(productId, { signal } = {}) {
    return publicGet(
      `products/${shoppingId(productId)}/`,
      { signal }
    );
  },

  getShopProducts(shopId, filters = {}) {
    return publicGet(
      `public/${shoppingId(shopId)}/products/`,
      filters
    );
  },


  // ========================================
  // 4. PUBLIC PRODUCT IMAGES
  // ========================================

  getProductImageUrl(productId, slot) {
    return shoppingImageUrl(
      `${API_URL}/shops/products/` +
      `${shoppingId(productId)}/images/` +
      `${shoppingImageSlot(slot)}/`
    );
  },


  // ========================================
  // 5. PUBLIC OFFERS
  // ========================================

  getOffers(filters = {}) {
    return publicGet("offers/", filters);
  },

  getOffer(offerId, { signal } = {}) {
    return publicGet(
      `offers/${shoppingId(offerId)}/`,
      { signal }
    );
  },

  getShopOffers(shopId, filters = {}) {
    return publicGet(
      `public/${shoppingId(shopId)}/offers/`,
      filters
    );
  },


  // ========================================
  // 6. OWNER RETAIL BUSINESSES
  // ========================================

  getOwnerRetailBusinesses() {
    return privateGet("owner/businesses/");
  },


  // ========================================
  // 7. OWNER SHOP MANAGEMENT
  // ========================================

  getOwnerShops(filters = {}) {
    return privateGet("owner/", filters);
  },

  getOwnerShop(shopId) {
    return privateGet(
      `owner/${shoppingId(shopId)}/`
    );
  },

  createShopProfile(businessId, data) {
    return privateWrite(
      `owner/businesses/${shoppingId(businessId)}/profile/`,
      "POST",
      data
    );
  },

  updateShopProfile(shopId, data) {
    return privateWrite(
      `owner/${shoppingId(shopId)}/`,
      "PATCH",
      data
    );
  },


  // ========================================
  // 8. OWNER PRODUCT MANAGEMENT
  // ========================================

  getOwnerProducts(filters = {}) {
    return privateGet(
      "owner/products/",
      filters
    );
  },

  getOwnerProduct(productId) {
    return privateGet(
      `owner/products/${shoppingId(productId)}/`
    );
  },

  createProduct(data) {
    return privateWrite(
      "owner/products/",
      "POST",
      data
    );
  },

  updateProduct(productId, data) {
    return privateWrite(
      `owner/products/${shoppingId(productId)}/`,
      "PATCH",
      data
    );
  },

  deleteProduct(productId) {
    return privateWrite(
      `owner/products/${shoppingId(productId)}/`,
      "DELETE"
    );
  },

  getOwnerProductStatistics(shopId) {
    return privateGet(
      "owner/products/statistics/",
      { shopId }
    );
  },


  // ========================================
  // 9. OWNER PRODUCT IMAGE MANAGEMENT
  // ========================================

  getOwnerProductImages(productId) {
    return privateGet(
      `owner/products/${shoppingId(productId)}/images/`
    );
  },

  getOwnerProductImage(
    productId,
    slot,
    { signal } = {}
  ) {
    return authenticatedRequest(
      `shops/owner/products/${shoppingId(productId)}/` +
      `images/${shoppingImageSlot(slot)}/`,
      {
        method: "GET",
        responseType: "blob",
        signal,
      }
    );
  },

  uploadProductImage(
    productId,
    slot,
    file,
    altText = ""
  ) {
    if (!(file instanceof Blob)) {
      throw new Error("Please select an image.");
    }

    if (file.size > 5 * 1024 * 1024) {
      throw new Error(
        "Image size cannot exceed 5 MB."
      );
    }

    const formData = new FormData();

    formData.append("image", file);

    formData.append(
      "alt_text",
      String(altText).trim()
    );

    return privateWrite(
      `owner/products/${shoppingId(productId)}/` +
      `images/${shoppingImageSlot(slot)}/`,
      "PUT",
      formData
    );
  },

  deleteProductImage(productId, slot) {
    return privateWrite(
      `owner/products/${shoppingId(productId)}/` +
      `images/${shoppingImageSlot(slot)}/`,
      "DELETE"
    );
  },


  // ========================================
  // 10. OWNER OFFER MANAGEMENT
  // ========================================

  getOwnerOffers(filters = {}) {
    return privateGet(
      "owner/offers/",
      filters
    );
  },

  getOwnerOffer(offerId) {
    return privateGet(
      `owner/offers/${shoppingId(offerId)}/`
    );
  },

  createOffer(data) {
    return privateWrite(
      "owner/offers/",
      "POST",
      data
    );
  },

  updateOffer(offerId, data) {
    return privateWrite(
      `owner/offers/${shoppingId(offerId)}/`,
      "PATCH",
      data
    );
  },

  deleteOffer(offerId) {
    return privateWrite(
      `owner/offers/${shoppingId(offerId)}/`,
      "DELETE"
    );
  },

  getOwnerOfferStatistics(shopId) {
    return privateGet(
      "owner/offers/statistics/",
      { shopId }
    );
  },


  // ========================================
  // 11. CUSTOMER ENQUIRIES
  // ========================================

  createEnquiry(data) {
    return privateWrite(
      "enquiries/",
      "POST",
      data
    );
  },

  getMyEnquiries(filters = {}) {
    return privateGet(
      "enquiries/my/",
      filters
    );
  },

  getMyEnquiry(enquiryId) {
    return privateGet(
      `enquiries/my/${shoppingId(enquiryId)}/`
    );
  },

  getMyEnquiryStatistics() {
    return privateGet(
      "enquiries/my/statistics/"
    );
  },

  closeMyEnquiry(enquiryId) {
    return privateWrite(
      `enquiries/my/${shoppingId(enquiryId)}/close/`,
      "POST",
      {}
    );
  },


  // ========================================
  // 12. OWNER RECEIVED ENQUIRIES
  // ========================================

  getOwnerEnquiries(filters = {}) {
    return privateGet(
      "owner/enquiries/",
      filters
    );
  },

  getOwnerEnquiry(enquiryId) {
    return privateGet(
      `owner/enquiries/${shoppingId(enquiryId)}/`
    );
  },

  getOwnerEnquiryStatistics(shopId) {
    return privateGet(
      "owner/enquiries/statistics/",
      { shopId }
    );
  },

  replyToEnquiry(enquiryId, reply) {
    return privateWrite(
      `owner/enquiries/${shoppingId(enquiryId)}/reply/`,
      "POST",
      {
        owner_reply: String(reply).trim(),
      }
    );
  },

  closeOwnerEnquiry(enquiryId) {
    return privateWrite(
      `owner/enquiries/${shoppingId(enquiryId)}/close/`,
      "POST",
      {}
    );
  },


  // ========================================
  // 13. SAVED PRODUCTS
  // ========================================

  getSavedProducts(filters = {}) {
    return privateGet("saved/", filters);
  },

  getSavedProductIds() {
    return privateGet("saved/ids/");
  },

  getSavedProductStatistics() {
    return privateGet("saved/statistics/");
  },

  saveProduct(productId) {
    return privateWrite(
      "saved/",
      "POST",
      {
        product_id: shoppingId(productId),
      }
    );
  },

  removeSavedProduct(productId) {
    return privateWrite(
      `saved/${shoppingId(productId)}/`,
      "DELETE"
    );
  },

};


export default shoppingApi;