const API_URL = (
  import.meta.env.VITE_API_URL ||
  "http://127.0.0.1:8001/api"
).replace(/\/+$/, "");

const ACCESS_KEY = "localsetu_access";
const REFRESH_KEY = "localsetu_refresh";

let refreshPromise = null;
let sessionVersion = 0;


// ==========================================
// TOKEN MANAGEMENT
// ==========================================

export const tokenStorage = {

  getAccess() {
    return sessionStorage.getItem(ACCESS_KEY);
  },

  getRefresh() {
    return sessionStorage.getItem(REFRESH_KEY);
  },

  save(access, refresh) {
    sessionStorage.setItem(ACCESS_KEY, access);

    if (refresh) {
      sessionStorage.setItem(REFRESH_KEY, refresh);
    }
  },

  clear() {
    sessionVersion++;

    refreshPromise = null;

    sessionStorage.removeItem(ACCESS_KEY);
    sessionStorage.removeItem(REFRESH_KEY);

    window.dispatchEvent(
      new Event("localsetu:logout")
    );
  },

};


// ==========================================
// API ERROR HANDLING
// ==========================================

export class ApiError extends Error {

  constructor(message, status, data) {
    super(message);

    this.name = "ApiError";
    this.status = status;
    this.data = data;
  }

}


// ==========================================
// SESSION VALIDATION
// ==========================================

function validateSession(version) {

  if (version !== sessionVersion) {

    throw new ApiError(
      "Session changed.",
      401
    );

  }

}


// ==========================================
// BASE API REQUEST
// JSON, FORM DATA, IMAGE AND PDF
// ==========================================

async function request(
  endpoint,
  {
    method = "GET",
    body,
    token,
    signal,
    responseType = "json",
  } = {}
) {

  const headers = {

    Accept:
      responseType === "blob"
        ? "image/*, application/json"
        : responseType === "pdf"
          ? "application/pdf, application/json"
          : "application/json",

  };


  // ========================================
  // FORM DATA HANDLING
  // ========================================

  const isFormData = body instanceof FormData;

  if (body !== undefined && !isFormData) {

    headers["Content-Type"] = "application/json";

  }


  // ========================================
  // JWT AUTHENTICATION
  // ========================================

  if (token) {

    headers.Authorization = `Bearer ${token}`;

  }


  // ========================================
  // SEND API REQUEST
  // ========================================

  let response;

  try {

    response = await fetch(

      `${API_URL}/${endpoint.replace(/^\/+/, "")}`,

      {
        method,

        headers,

        signal,

        cache: "no-store",

        body:
          body === undefined
            ? undefined
            : isFormData
              ? body
              : JSON.stringify(body),
      }

    );

  } catch (error) {

    if (error.name === "AbortError") {

      throw error;

    }

    throw new ApiError(
      "Unable to connect to the server. Please check your connection.",
      0,
      null
    );

  }


  // ========================================
  // HANDLE PRIVATE PDF RESPONSES
  // JOBS & EMPLOYMENT
  // ========================================

  if (
    response.ok &&
    responseType === "pdf"
  ) {

    const contentType = (
      response.headers.get("Content-Type") || ""
    )
      .split(";")[0]
      .trim()
      .toLowerCase();

    if (contentType !== "application/pdf") {

      throw new ApiError(
        "The server did not return a valid PDF response.",
        response.status,
        null
      );

    }

    return response.blob();

  }


  // ========================================
  // HANDLE PRIVATE IMAGE RESPONSES
  // SHOPPING & RETAIL
  // ========================================

  if (
    response.ok &&
    responseType === "blob"
  ) {

    const contentType = (
      response.headers.get("Content-Type") || ""
    ).toLowerCase();

    if (!contentType.startsWith("image/")) {

      throw new ApiError(
        "The server did not return a valid image.",
        response.status,
        null
      );

    }

    return response.blob();

  }


  // ========================================
  // HANDLE EMPTY RESPONSES
  // ========================================

  if (response.status === 204) {

    return null;

  }


  // ========================================
  // PARSE JSON RESPONSE
  // ========================================

  let data = null;

  try {

    data = await response.json();

  } catch (error) {

    if (error.name === "AbortError") {

      throw error;

    }

  }


  // ========================================
  // HANDLE UNSUCCESSFUL REQUESTS
  // ========================================

  if (!response.ok) {

    throw new ApiError(

      data?.detail ||
        data?.message ||
        `Request failed (${response.status})`,

      response.status,

      data

    );

  }

  return data;

}


// ==========================================
// AUTOMATIC TOKEN REFRESH
// ==========================================

async function refreshAccessToken() {

  // Reuse an existing refresh request.

  if (refreshPromise) {

    return refreshPromise;

  }

  const refresh = tokenStorage.getRefresh();

  const version = sessionVersion;


  // ========================================
  // NO REFRESH TOKEN
  // ========================================

  if (!refresh) {

    tokenStorage.clear();

    throw new ApiError(
      "Please log in again.",
      401
    );

  }


  // ========================================
  // REFRESH EXPIRED ACCESS TOKEN
  // ========================================

  const pendingRefresh = (async () => {

    try {

      const data = await request(

        "auth/refresh/",

        {
          method: "POST",

          body: { refresh },
        }

      );


      // Prevent old sessions from replacing
      // new sessions.

      validateSession(version);


      // Validate refreshed access token.

      if (!data?.access) {

        throw new ApiError(
          "Unable to refresh your session.",
          401,
          data
        );

      }


      // Save refreshed tokens.

      tokenStorage.save(
        data.access,
        data.refresh || refresh
      );

      return data.access;

    } catch (error) {

      if (

        version === sessionVersion &&

        [400, 401, 403].includes(error.status)

      ) {

        tokenStorage.clear();

      }

      throw error;

    }

  })();


  refreshPromise = pendingRefresh;


  try {

    return await pendingRefresh;

  } finally {

    // Do not clear a newer refresh request.

    if (refreshPromise === pendingRefresh) {

      refreshPromise = null;

    }

  }

}


// ==========================================
// PROTECTED API REQUEST
// ==========================================

export async function authenticatedRequest(
  endpoint,
  options = {}
) {

  const version = sessionVersion;

  let access = tokenStorage.getAccess();


  // ========================================
  // REQUEST CANCELLATION
  // ========================================

  options.signal?.throwIfAborted();


  // ========================================
  // REFRESH MISSING ACCESS TOKEN
  // ========================================

  if (!access) {

    access = await refreshAccessToken();

  }


  validateSession(version);

  options.signal?.throwIfAborted();


  try {

    const data = await request(

      endpoint,

      {
        ...options,

        token: access,
      }

    );


    // Prevent old account responses.

    validateSession(version);

    options.signal?.throwIfAborted();

    return data;

  } catch (error) {


    // Preserve cancelled request errors.

    if (error.name === "AbortError") {

      throw error;

    }


    // Retry only invalid or expired tokens.

    if (

      error.status !== 401 ||

      version !== sessionVersion

    ) {

      throw error;

    }


    options.signal?.throwIfAborted();


    const currentAccess = tokenStorage.getAccess();


    const newAccess =

      currentAccess && currentAccess !== access

        ? currentAccess

        : await refreshAccessToken();


    validateSession(version);

    options.signal?.throwIfAborted();


    // ======================================
    // RETRY ORIGINAL REQUEST
    // JSON, FORM DATA, IMAGE AND PDF
    // ======================================

    const data = await request(

      endpoint,

      {
        ...options,

        token: newAccess,
      }

    );


    validateSession(version);

    options.signal?.throwIfAborted();

    return data;

  }

}


// ==========================================
// AUTHENTICATION API
// ==========================================

export const authApi = {


  // ========================================
  // BACKEND HEALTH CHECK
  // ========================================

  health() {

    return request("health/");

  },


  // ========================================
  // USER REGISTRATION
  // ========================================

  register(userData) {

    return request(

      "auth/register/",

      {
        method: "POST",

        body: userData,
      }

    );

  },


  // ========================================
  // USER LOGIN
  // ========================================

  async login(credentials) {

    const data = await request(

      "auth/login/",

      {
        method: "POST",

        body: credentials,
      }

    );


    // Validate authentication response.

    if (!data?.access || !data?.refresh) {

      throw new ApiError(
        "Invalid login response.",
        500,
        data
      );

    }


    // Start a new browser session.

    sessionVersion++;

    refreshPromise = null;


    // Store authentication tokens.

    tokenStorage.save(

      data.access,

      data.refresh

    );

    return data;

  },


  // ========================================
  // GET USER PROFILE
  // ========================================

  profile() {

    return authenticatedRequest(
      "auth/profile/"
    );

  },


  // ========================================
  // USER LOGOUT
  // ========================================

  async logout() {

    const version = sessionVersion;

    try {

      if (!tokenStorage.getRefresh()) {

        return;

      }


      // Ensure access token is valid.

      await authenticatedRequest(
        "auth/profile/"
      );


      validateSession(version);


      // Blacklist backend refresh token.

      await request(

        "auth/logout/",

        {
          method: "POST",

          token: tokenStorage.getAccess(),

          body: {

            refresh: tokenStorage.getRefresh(),

          },
        }

      );

    } finally {


      // Do not clear a newer login session.

      if (version === sessionVersion) {

        tokenStorage.clear();

      }

    }

  },

};


export default authApi;