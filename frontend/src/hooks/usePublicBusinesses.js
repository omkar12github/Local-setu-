
import { useState, useEffect } from "react";

import { getPublicBusinesses } from "../services/publicApi.js";


// ==========================================
// PUBLIC BUSINESS DIRECTORY HOOK
// ==========================================

export default function usePublicBusinesses(pathname) {

  const [listings, setListings] = useState([]);

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState("");

  const [revision, setRevision] = useState(0);


// ==========================================
// REFRESH WHEN WINDOW RECEIVES FOCUS
// ==========================================

  useEffect(() => {

    function handleFocus() {

      setRevision((previous) => previous + 1);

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

  }, []);


// ==========================================
// FETCH APPROVED PUBLIC BUSINESSES
// ==========================================

  useEffect(() => {

    const controller = new AbortController();

    let active = true;

    setLoading(true);

    setError("");


// ==========================================
// LOAD BUSINESS DATA
// ==========================================

    async function loadBusinesses() {

      try {

        const businesses = await getPublicBusinesses({

          signal: controller.signal,

        });


        // Validate API response.

        if (!Array.isArray(businesses)) {

          throw new Error(
            "Invalid business directory response."
          );

        }


// ==========================================
// FORMAT BUSINESS LISTINGS
// ==========================================

        const formatted = businesses.map((item) => ({

          // BUSINESS ID

          id: item.id,


          // BASIC BUSINESS INFORMATION

          name: item.business_name,

          category: item.category,

          district: item.district,

          location: item.town,

          details: item.description,


          // BUSINESS OPENING HOURS

          opening_time: item.opening_time,

          closing_time: item.closing_time,


          // BUSINESS PHOTOGRAPHS

          images: item.images || {},


          // REAL DATABASE LISTING

          isSample: false,

        }));


        if (active) {

          setListings(formatted);

        }

      } catch (err) {

        if (active && err.name !== "AbortError") {

          setListings([]);

          setError(

            err.message ||
            "Unable to load local businesses."

          );

        }

      } finally {

        if (active) {

          setLoading(false);

        }

      }

    }


    loadBusinesses();


// ==========================================
// CLEANUP
// ==========================================

    return () => {

      active = false;

      controller.abort();

    };

  }, [pathname, revision]);


// ==========================================
// MANUAL REFRESH
// ==========================================

  function refresh() {

    setRevision(
      (previous) => previous + 1
    );

  }


// ==========================================
// RETURN DIRECTORY DATA
// ==========================================

  return {

    listings,

    loading,

    error,

    refresh,

  };

}
