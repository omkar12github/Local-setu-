import { Link } from "react-router-dom";

import { useAuth } from "../context/AuthContext.jsx";

import {
  useSavedBusinesses,
} from "../context/SavedBusinessContext.jsx";

import "../styles/listingResults.css";


// ==========================================
// REUSABLE SAVE BUSINESS BUTTON
// ==========================================

export default function SaveBusinessButton({

  businessId,
  businessName = "Business",

}) {

  const {
    user,
    loading: authLoading,
    isAuthenticated,
  } = useAuth();

  const {
    canSave,
    loading,
    loaded,
    isSaved,
    isBusy,
    toggleSave,
  } = useSavedBusinesses();


  const id = Number(businessId);

  if (!Number.isSafeInteger(id) || id <= 0) {

    return null;

  }


  // ========================================
  // AUTHENTICATION LOADING
  // ========================================

  if (authLoading) {

    return (

      <button
        type="button"
        className="lr-save-button"
        disabled
      >

        Loading...

      </button>

    );

  }


  // ========================================
  // LOGIN REQUIRED
  // ========================================

  if (!isAuthenticated || !user) {

    return (

      <Link
        to="/login"
        className="lr-save-button"
        title="Login to save this business"
      >

        ♡ Login to Save

      </Link>

    );

  }


  // ========================================
  // ACCOUNT PERMISSION
  // ========================================

  if (!canSave) {

    return null;

  }


  // ========================================
  // BUSINESS SAVE STATUS
  // ========================================

  const saved = isSaved(id);

  const busy = isBusy(id);


  // ========================================
  // SAVE OR REMOVE BUTTON
  // ========================================

  return (

    <button

      type="button"

      className={`lr-save-button ${
        saved ? "saved" : ""
      }`}

      disabled={
        loading ||
        !loaded ||
        busy
      }

      aria-pressed={saved}

      aria-busy={busy}

      aria-label={`${
        saved ? "Remove" : "Save"
      } ${businessName}`}

      onClick={() => toggleSave(id)}

    >

      {

        busy

          ? "Please wait..."

          : loading

            ? "Loading..."

            : saved

              ? "♥ Saved"

              : "♡ Save"

      }

    </button>

  );

}