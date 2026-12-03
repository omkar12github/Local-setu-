
import {
  createContext,
  useContext,
  useState,
  useEffect,
} from "react";

import authApi, {
  tokenStorage,
  authenticatedRequest,
} from "../services/api";


// ==========================================
// AUTHENTICATION CONTEXT
// ==========================================

const AuthContext = createContext(null);


// ==========================================
// AUTHENTICATION PROVIDER
// ==========================================

export function AuthProvider({ children }) {

  const [user, setUser] = useState(null);

  const [loading, setLoading] = useState(true);

  const [authError, setAuthError] = useState("");


// ==========================================
// RESTORE LOGIN AFTER PAGE REFRESH
// ==========================================

  useEffect(() => {

    let active = true;

    const handleLogout = () => {
      setUser(null);
    };

    window.addEventListener(
      "localsetu:logout",
      handleLogout
    );

    const restoreSession = async () => {

      try {

        if (
          !tokenStorage.getAccess() &&
          !tokenStorage.getRefresh()
        ) {
          return;
        }

        const response = await authApi.profile();

        if (active) {
          setUser(response.user);
        }

      } catch (error) {

        if (active) {

          setUser(null);

          if ([401, 403].includes(error.status)) {

            tokenStorage.clear();

          } else {

            setAuthError(
              "Unable to restore your session."
            );

          }

        }

      } finally {

        if (active) {
          setLoading(false);
        }

      }

    };

    restoreSession();

    return () => {

      active = false;

      window.removeEventListener(
        "localsetu:logout",
        handleLogout
      );

    };

  }, []);


// ==========================================
// REGISTER USER
// ==========================================

  const register = async (userData) => {

    setAuthError("");

    return authApi.register(userData);

  };


// ==========================================
// LOGIN USER
// ==========================================

  const login = async (email, password) => {

    setAuthError("");

    const response = await authApi.login({
      email,
      password,
    });

    setUser(response.user);

    return response;

  };


// ==========================================
// UPDATE USER PROFILE
// ==========================================

  const updateProfile = async (profileData) => {

    setAuthError("");

    const response = await authenticatedRequest(
      "auth/profile/",
      {
        method: "PATCH",

        body: {
          name: profileData.name,
          phone: profileData.phone,
          district: profileData.district,
        },
      }
    );

    setUser(response.user);

    return response;

  };


// ==========================================
// LOGOUT USER
// ==========================================

  const logout = async () => {

    setAuthError("");

    try {

      await authApi.logout();

      return true;

    } catch {

      setAuthError(
        "Signed out locally. Server logout could not be confirmed."
      );

      return false;

    } finally {

      setUser(null);

    }

  };


// ==========================================
// AUTHENTICATION VALUES
// ==========================================

  const value = {

    // User Information

    user,

    loading,

    authError,


    // Authentication Status

    isAuthenticated: Boolean(user),


    // Account Roles

    isAdmin: user?.role === "admin",

    isBusinessOwner: user?.role === "business",

    isIndividualUser: user?.role === "user",


    // Authentication Functions

    register,

    login,

    logout,


    // Profile Management

    updateProfile,

  };


// ==========================================
// CONTEXT PROVIDER
// ==========================================

  return (

    <AuthContext.Provider value={value}>

      {children}

    </AuthContext.Provider>

  );

}


// ==========================================
// CUSTOM AUTHENTICATION HOOK
// ==========================================

export function useAuth() {

  const context = useContext(AuthContext);

  if (!context) {

    throw new Error(
      "useAuth must be used inside AuthProvider"
    );

  }

  return context;

}
