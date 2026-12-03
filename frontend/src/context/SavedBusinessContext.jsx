import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useMemo,
  useRef,
} from "react";

import { useAuth } from "./AuthContext.jsx";

import savedApi from "../services/savedApi.js";

import { getAuthError } from "../services/authHelpers.js";


// ==========================================
// CREATE SAVED BUSINESS CONTEXT
// ==========================================

const SavedBusinessContext = createContext(null);


// ==========================================
// SAVED BUSINESS PROVIDER
// ==========================================

export function SavedBusinessProvider({ children }) {

  const { user, loading, isAuthenticated } = useAuth();

  const canSave = Boolean(
    !loading &&
    isAuthenticated &&
    user &&
    user.role === "user" &&
    user.is_active !== false
  );

  const accountKey = canSave
    ? `user-${user.id}`
    : "guest";

  return (

    <SavedBusinessSession
      key={accountKey}
      canSave={canSave}
    >

      {children}

    </SavedBusinessSession>

  );

}


// ==========================================
// ACCOUNT-SPECIFIC SAVED BUSINESS SESSION
// ==========================================

function SavedBusinessSession({
  children,
  canSave,
}) {

  const [savedBusinesses, setSavedBusinesses] =
    useState([]);

  const [loading, setLoading] =
    useState(canSave);

  const [loaded, setLoaded] =
    useState(false);

  const [error, setError] =
    useState("");

  const [message, setMessage] =
    useState("");

  const [busyIds, setBusyIds] =
    useState([]);


  // Prevent duplicate requests.

  const pendingIds = useRef(new Set());

  const loadingRef = useRef(false);

  const loadedRef = useRef(false);

  const activeRef = useRef(false);

  const requestVersion = useRef(0);


// ==========================================
// LOAD SAVED BUSINESSES FROM POSTGRESQL
// ==========================================

  const refresh = useCallback(async () => {

    if (
      !canSave ||
      !activeRef.current ||
      loadingRef.current ||
      pendingIds.current.size > 0
    ) {

      return false;

    }

    const version = ++requestVersion.current;

    loadingRef.current = true;

    setLoading(true);

    setError("");

    try {

      const records = await savedApi.getAll();

      if (
        activeRef.current &&
        version === requestVersion.current
      ) {

        setSavedBusinesses(records);

        setLoaded(true);

        loadedRef.current = true;

        return true;

      }

      return false;

    } catch (err) {

      if (
        activeRef.current &&
        version === requestVersion.current
      ) {

        setSavedBusinesses([]);

        setLoaded(false);

        loadedRef.current = false;

        setError(getAuthError(err));

      }

      return false;

    } finally {

      if (
        activeRef.current &&
        version === requestVersion.current
      ) {

        loadingRef.current = false;

        setLoading(false);

      }

    }

  }, [canSave]);


// ==========================================
// LOAD AUTOMATICALLY AFTER LOGIN
// ==========================================

  useEffect(() => {

    activeRef.current = true;

    if (canSave) {

      refresh();

    }

    return () => {

      activeRef.current = false;

      requestVersion.current += 1;

      loadingRef.current = false;

      loadedRef.current = false;

    };

  }, [canSave, refresh]);


// ==========================================
// REFRESH WHEN WINDOW RECEIVES FOCUS
// ==========================================

  useEffect(() => {

    if (!canSave) return;

    function handleFocus() {

      refresh();

    }

    window.addEventListener(
      "focus",
      handleFocus
    );

    return () => {

      window.removeEventListener(
        "focus",
        handleFocus
      );

    };

  }, [canSave, refresh]);


// ==========================================
// GET SAVED BUSINESS IDS
// ==========================================

  const savedIds = useMemo(() => {

    return savedBusinesses.map(
      (item) => Number(item.business_id)
    );

  }, [savedBusinesses]);

  const savedIdSet = useMemo(() => {

    return new Set(savedIds);

  }, [savedIds]);


// ==========================================
// CHECK IF BUSINESS IS SAVED
// ==========================================

  function isSaved(businessId) {

    return savedIdSet.has(
      Number(businessId)
    );

  }


// ==========================================
// CHECK REQUEST STATUS
// ==========================================

  function isBusy(businessId) {

    return busyIds.includes(
      Number(businessId)
    );

  }


// ==========================================
// VALIDATE SAVE OR REMOVE REQUEST
// ==========================================

  function beginRequest(businessId) {

    if (!canSave) {

      setError(
        "Please login with an individual user account."
      );

      return null;

    }

    const id = Number(businessId);

    if (!Number.isSafeInteger(id) || id <= 0) {

      setError("Invalid business ID.");

      return null;

    }

    if (
      !activeRef.current ||
      loadingRef.current ||
      !loadedRef.current ||
      pendingIds.current.has(id)
    ) {

      return null;

    }

    pendingIds.current.add(id);

    setBusyIds(
      Array.from(pendingIds.current)
    );

    setError("");

    setMessage("");

    return id;

  }


// ==========================================
// COMPLETE REQUEST
// ==========================================

  function finishRequest(id) {

    pendingIds.current.delete(id);

    if (activeRef.current) {

      setBusyIds(
        Array.from(pendingIds.current)
      );

    }

  }


// ==========================================
// SAVE BUSINESS
// ==========================================

  async function saveBusiness(businessId) {

    const id = beginRequest(businessId);

    if (id === null) return false;

    const version = requestVersion.current;

    try {

      const response = await savedApi.save(id);

      const record = response.saved_business;

      if (
        !record ||
        Number(record.business_id) !== id
      ) {

        throw new Error(
          "Invalid saved business response."
        );

      }

      if (
        !activeRef.current ||
        version !== requestVersion.current
      ) {

        return false;

      }

      setSavedBusinesses((previous) => [

        record,

        ...previous.filter(
          (item) => Number(item.business_id) !== id
        ),

      ]);

      setMessage(
        response.message ||
        "Business saved successfully."
      );

      return true;

    } catch (err) {

      if (
        activeRef.current &&
        version === requestVersion.current
      ) {

        setError(getAuthError(err));

      }

      return false;

    } finally {

      finishRequest(id);

    }

  }


// ==========================================
// REMOVE SAVED BUSINESS
// ==========================================

  async function removeBusiness(businessId) {

    const id = beginRequest(businessId);

    if (id === null) return false;

    const version = requestVersion.current;

    try {

      const response = await savedApi.remove(id);

      if (
        !activeRef.current ||
        version !== requestVersion.current
      ) {

        return false;

      }

      setSavedBusinesses((previous) =>

        previous.filter(
          (item) => Number(item.business_id) !== id
        )

      );

      setMessage(
        response.message ||
        "Business removed from saved list."
      );

      return true;

    } catch (err) {

      if (
        activeRef.current &&
        version === requestVersion.current
      ) {

        setError(getAuthError(err));

      }

      return false;

    } finally {

      finishRequest(id);

    }

  }


// ==========================================
// TOGGLE SAVED BUSINESS
// ==========================================

  async function toggleSave(businessId) {

    if (isSaved(businessId)) {

      return removeBusiness(businessId);

    }

    return saveBusiness(businessId);

  }


// ==========================================
// CLEAR NOTIFICATIONS
// ==========================================

  function clearMessage() {

    setMessage("");

  }

  function clearError() {

    setError("");

  }


// ==========================================
// SAVED BUSINESS STATISTICS
// ==========================================

  const stats = useMemo(() => {

    return {

      total: savedBusinesses.length,

      palamu: savedBusinesses.filter(
        (item) =>
          item.business?.district === "Palamu"
      ).length,

      garhwa: savedBusinesses.filter(
        (item) =>
          item.business?.district === "Garhwa"
      ).length,

    };

  }, [savedBusinesses]);


// ==========================================
// CONTEXT VALUE
// ==========================================

  const value = {

    savedBusinesses,

    savedIds,

    savedCount: savedBusinesses.length,

    stats,

    canSave,

    loading,

    loaded,

    error,

    message,

    busyIds,

    isBusy,

    isSaved,

    refresh,

    saveBusiness,

    removeBusiness,

    toggleSave,

    clearMessage,

    clearError,

  };


// ==========================================
// RETURN CONTEXT PROVIDER
// ==========================================

  return (

    <SavedBusinessContext.Provider value={value}>

      {children}

    </SavedBusinessContext.Provider>

  );

}


// ==========================================
// CUSTOM SAVED BUSINESS HOOK
// ==========================================

export function useSavedBusinesses() {

  const context = useContext(
    SavedBusinessContext
  );

  if (!context) {

    throw new Error(
      "useSavedBusinesses must be used inside SavedBusinessProvider."
    );

  }

  return context;

}