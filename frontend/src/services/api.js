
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

class ApiError extends Error {

  constructor(message, status, data) {

    super(message);

    this.name = "ApiError";
    this.status = status;
    this.data = data;

  }
}


// ==========================================
// BASE API REQUEST
// SUPPORTS JSON AND IMAGE UPLOADS
// ==========================================

async function request(
  endpoint,
  { method = "GET", body, token } = {}
) {

  const headers = {
    Accept: "application/json",
  };


  // Detect multipart form data.

  const isFormData = body instanceof FormData;


  // Set JSON header only for normal requests.
  // The browser automatically sets multipart headers.

  if (body !== undefined && !isFormData) {

    headers["Content-Type"] = "application/json";

  }


  // Attach JWT access token.

  if (token) {

    headers.Authorization = `Bearer ${token}`;

  }


  // Send JSON or multipart form data.

  const response = await fetch(

    `${API_URL}/${endpoint.replace(/^\/+/, "")}`,

    {

      method,

      headers,

      body:
        body === undefined
          ? undefined
          : isFormData
            ? body
            : JSON.stringify(body),

    }

  );


  // Parse API response.

  const data = await response.json().catch(() => null);


  // Handle unsuccessful requests.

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

  refreshPromise = (async () => {

    try {

      const data = await request("auth/refresh/", {

        method: "POST",

        body: { refresh },

      });


      // Prevent an old session from replacing a new one.

      if (version !== sessionVersion) {

        throw new ApiError(
          "Session changed.",
          401
        );

      }


      // Store the updated tokens.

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


  try {

    return await refreshPromise;

  } finally {

    refreshPromise = null;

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


  // Refresh token when no access token is available.

  if (!access) {

    access = await refreshAccessToken();

  }

  if (version !== sessionVersion) {

    throw new ApiError(
      "Session changed.",
      401
    );

  }


  try {

    return await request(endpoint, {

      ...options,

      token: access,

    });

  } catch (error) {


    // Retry only expired or invalid access tokens.

    if (

      error.status !== 401 ||

      version !== sessionVersion

    ) {

      throw error;

    }


    const currentAccess = tokenStorage.getAccess();


    const newAccess =

      currentAccess && currentAccess !== access

        ? currentAccess

        : await refreshAccessToken();


    if (version !== sessionVersion) {

      throw new ApiError(
        "Session changed.",
        401
      );

    }


    // Retry original JSON or image upload request.

    return request(endpoint, {

      ...options,

      token: newAccess,

    });

  }

}


// ==========================================
// AUTHENTICATION API
// ==========================================

export const authApi = {


  // BACKEND HEALTH CHECK

  health() {

    return request("health/");

  },


  // USER REGISTRATION

  register(userData) {

    return request("auth/register/", {

      method: "POST",

      body: userData,

    });

  },


  // USER LOGIN

  async login(credentials) {

    const data = await request("auth/login/", {

      method: "POST",

      body: credentials,

    });

    sessionVersion++;

    tokenStorage.save(

      data.access,

      data.refresh

    );

    return data;

  },


  // GET USER PROFILE

  profile() {

    return authenticatedRequest(
      "auth/profile/"
    );

  },


  // USER LOGOUT

  async logout() {

    try {

      if (!tokenStorage.getRefresh()) {

        return;

      }


      // Ensure access token is valid.

      await authenticatedRequest(
        "auth/profile/"
      );


      // Blacklist refresh token on the backend.

      await request("auth/logout/", {

        method: "POST",

        token: tokenStorage.getAccess(),

        body: {

          refresh: tokenStorage.getRefresh(),

        },

      });

    } finally {


      // Always clear the browser session.

      tokenStorage.clear();

    }

  },

};


export default authApi;
