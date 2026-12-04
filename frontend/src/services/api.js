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
// SUPPORTS JSON, FORM DATA AND BLOB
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
        : "application/json",

  };


  // Detect multipart form data.

  const isFormData = body instanceof FormData;


  // Set JSON content type only for normal requests.
  // Browser handles multipart form data automatically.

  if (body !== undefined && !isFormData) {

    headers["Content-Type"] = "application/json";

  }


  // Attach JWT access token.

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

    // Preserve cancelled request errors.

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
  // HANDLE PRIVATE IMAGE RESPONSES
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


  // No refresh token available.

  if (!refresh) {

    tokenStorage.clear();

    throw new ApiError(
      "Please log in again.",
      401
    );

  }


  // Refresh expired access token.

  const pendingRefresh = (async () => {

    try {

      const data = await request(
        "auth/refresh/",
        {

          method: "POST",

          body: { refresh },

        }
      );


      // Prevent old sessions from replacing new ones.

      validateSession(version);


      // Validate the received access token.

      if (!data?.access) {

        throw new ApiError(
          "Unable to refresh your session.",
          401,
          data
        );

      }


      // Save updated tokens.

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

    // Do not clear a newer session's refresh request.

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


  // Check whether the request was cancelled.

  options.signal?.throwIfAborted();


  // Refresh token when access token is unavailable.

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


    // Prevent old account responses from being returned.

    validateSession(version);

    options.signal?.throwIfAborted();

    return data;

  } catch (error) {


    // Do not retry cancelled requests.

    if (error.name === "AbortError") {

      throw error;

    }


    // Retry only expired or invalid access tokens.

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
    // Supports JSON, uploads and image blobs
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


    // Validate the authentication response.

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


      // Blacklist refresh token on the backend.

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