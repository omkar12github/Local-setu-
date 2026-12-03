
import {
  Navigate,
  useLocation,
} from "react-router-dom";

import {
  useAuth,
} from "../context/AuthContext";


export default function ProtectedRoute({
  children,
  roles = [],
}) {
  const {
    user,
    loading,
    isAuthenticated,
  } = useAuth();

  const location = useLocation();


// ==========================================
// LOADING SESSION
// ==========================================

  if (loading) {
    return (
      <div
        style={{
          minHeight: "60vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          flexDirection: "column",
          color: "#145c43",
        }}
      >
        <h2>LocalSetu</h2>

        <p>Checking your session...</p>
      </div>
    );
  }


// ==========================================
// REQUIRE LOGIN
// ==========================================

  if (!isAuthenticated) {
    return (
      <Navigate
        to="/login"
        state={{ from: location }}
        replace
      />
    );
  }


// ==========================================
// CHECK USER ROLE
// ==========================================

  if (
    roles.length > 0 &&
    !roles.includes(user.role)
  ) {
    return (
      <Navigate to="/" replace />
    );
  }


// ==========================================
// ALLOW ACCESS
// ==========================================

  return children;
}
