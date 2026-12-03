import { useMemo, useState } from "react";
import { Link } from "react-router-dom";

import {
  useSavedBusinesses,
} from "../context/SavedBusinessContext.jsx";

import {
  publicImageUrl,
} from "../services/imageApi.js";

import "../styles/listingResults.css";
import "../styles/savedBusinesses.css";


// ==========================================
// CATEGORY ICONS
// ==========================================

const categoryIcons = {
  Businesses: "🏪",
  Food: "🍔",
  "Local Services": "🛠️",
  Healthcare: "🏥",
  Education: "🎓",
  Transport: "🚌",
  Property: "🏠",
  Jobs: "💼",
  Events: "📅",
  Marketplace: "🛍️",
};


// ==========================================
// FORMAT BUSINESS HOURS
// ==========================================

function formatTime(value) {
  if (!value) return "";

  const [hours, minutes] = value.split(":");
  const hour = Number(hours);

  return `${hour % 12 || 12}:${minutes} ${
    hour >= 12 ? "PM" : "AM"
  }`;
}


// ==========================================
// FORMAT SAVED DATE
// ==========================================

function formatDate(value) {
  if (!value) return "";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "";
  }

  return date.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}


// ==========================================
// BUSINESS IMAGE COMPONENT
// ==========================================

function SavedBusinessImage({
  src,
  name,
  icon,
  type = "cover",
}) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={
          type === "logo"
            ? "sb-logo-placeholder"
            : "sb-cover-placeholder"
        }
      >
        <span>{icon}</span>

        {type === "cover" && (
          <small>LocalSetu Business</small>
        )}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={`${name} ${type}`}
      className={
        type === "logo"
          ? "sb-logo-image"
          : "sb-cover-image"
      }
      loading="lazy"
      onError={() => setFailed(true)}
    />
  );
}


// ==========================================
// MAIN SAVED BUSINESSES COMPONENT
// ==========================================

export default function SavedBusinesses() {

  const {
    savedBusinesses,
    savedCount,
    stats,
    canSave,
    loading,
    loaded,
    error,
    message,
    isBusy,
    removeBusiness,
    refresh,
    clearMessage,
    clearError,
  } = useSavedBusinesses();


  // ========================================
  // FILTER STATES
  // ========================================

  const [search, setSearch] = useState("");

  const [district, setDistrict] = useState("all");

  const [category, setCategory] = useState("all");

  const [sortBy, setSortBy] = useState("newest");


  // ========================================
  // AVAILABLE CATEGORIES
  // ========================================

  const availableCategories = useMemo(() => {

    return [
      ...new Set(
        savedBusinesses
          .map((item) => item.business?.category)
          .filter(Boolean)
      ),
    ].sort();

  }, [savedBusinesses]);


  // ========================================
  // FILTER SAVED BUSINESSES
  // ========================================

  const filteredBusinesses = useMemo(() => {

    const keyword = search.trim().toLowerCase();

    const records = savedBusinesses.filter((item) => {

      const business = item.business;

      if (!business) return false;

      const matchesDistrict =
        district === "all" ||
        business.district === district;

      const matchesCategory =
        category === "all" ||
        business.category === category;

      const searchableText = [
        business.business_name,
        business.category,
        business.district,
        business.town,
        business.description,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      const matchesSearch =
        !keyword || searchableText.includes(keyword);

      return (
        matchesDistrict &&
        matchesCategory &&
        matchesSearch
      );
    });


    // SORT BUSINESS RECORDS

    if (sortBy === "oldest") {

      records.sort(
        (a, b) =>
          new Date(a.created_at) -
          new Date(b.created_at)
      );

    } else if (sortBy === "name") {

      records.sort((a, b) =>
        a.business.business_name.localeCompare(
          b.business.business_name
        )
      );

    } else {

      records.sort(
        (a, b) =>
          new Date(b.created_at) -
          new Date(a.created_at)
      );

    }

    return records;

  }, [
    savedBusinesses,
    search,
    district,
    category,
    sortBy,
  ]);


  // ========================================
  // RESET FILTERS
  // ========================================

  function resetFilters() {

    setSearch("");
    setDistrict("all");
    setCategory("all");
    setSortBy("newest");

  }


  // ========================================
  // REMOVE SAVED BUSINESS
  // ========================================

  async function handleRemove(businessId) {

    await removeBusiness(businessId);

  }


  // ========================================
  // ACCOUNT PERMISSION
  // ========================================

  if (!canSave) {
    return (
      <section className="sb-empty">
        <span>♡</span>
        <h2>Saved Businesses</h2>
        <p>
          This feature is available to individual
          user accounts.
        </p>
        <Link to="/explore" className="sb-primary">
          Explore Businesses
        </Link>
      </section>
    );
  }


  // ========================================
  // MAIN DASHBOARD INTERFACE
  // ========================================

  return (

    <section className="sb-container">


      {/* ===================================
                  PAGE HEADER
      =================================== */}

      <div className="sb-header">

        <div>

          <span className="sb-eyebrow">
            YOUR LOCAL FAVOURITES
          </span>

          <h1>Saved Businesses</h1>

          <p>
            Manage your favourite businesses across
            Palamu and Garhwa.
          </p>

        </div>

        <button
          type="button"
          className="sb-outline"
          disabled={loading}
          onClick={() => refresh()}
        >
          {loading ? "Refreshing..." : "↻ Refresh"}
        </button>

      </div>


      {/* ===================================
                  SUCCESS MESSAGE
      =================================== */}

      {message && (

        <div className="sb-success" role="status">

          <span>{message}</span>

          <button
            type="button"
            onClick={clearMessage}
          >
            Dismiss
          </button>

        </div>

      )}


      {/* ===================================
                    ERROR MESSAGE
      =================================== */}

      {error && (

        <div className="sb-error" role="alert">

          <span>{error}</span>

          <div className="sb-notice-actions">

            <button
              type="button"
              onClick={() => refresh()}
            >
              Retry
            </button>

            <button
              type="button"
              onClick={clearError}
            >
              Dismiss
            </button>

          </div>

        </div>

      )}


      {/* ===================================
                   STATISTICS
      =================================== */}

      <div className="sb-stats">

        <article className="sb-stat-card">

          <div className="sb-stat-icon">♥</div>

          <div>
            <p>Total Saved</p>
            <h2>{loaded ? savedCount : "—"}</h2>
            <small>Across both districts</small>
          </div>

        </article>


        <article className="sb-stat-card">

          <div className="sb-stat-icon">📍</div>

          <div>
            <p>Palamu</p>
            <h2>{loaded ? stats.palamu : "—"}</h2>
            <small>Saved businesses</small>
          </div>

        </article>


        <article className="sb-stat-card">

          <div className="sb-stat-icon">📍</div>

          <div>
            <p>Garhwa</p>
            <h2>{loaded ? stats.garhwa : "—"}</h2>
            <small>Saved businesses</small>
          </div>

        </article>

      </div>


      {/* ===================================
                SEARCH AND FILTERS
      =================================== */}

      <div className="sb-filter-panel">

        <div className="sb-search">

          <label htmlFor="sb-search">
            Search Businesses
          </label>

          <input
            id="sb-search"
            type="search"
            placeholder="Search name, town or category..."
            value={search}
            onChange={(event) =>
              setSearch(event.target.value)
            }
          />

        </div>


        <div className="sb-filter">

          <label htmlFor="sb-district">
            District
          </label>

          <select
            id="sb-district"
            value={district}
            onChange={(event) =>
              setDistrict(event.target.value)
            }
          >
            <option value="all">All Districts</option>
            <option value="Palamu">Palamu</option>
            <option value="Garhwa">Garhwa</option>
          </select>

        </div>


        <div className="sb-filter">

          <label htmlFor="sb-category">
            Category
          </label>

          <select
            id="sb-category"
            value={category}
            onChange={(event) =>
              setCategory(event.target.value)
            }
          >

            <option value="all">All Categories</option>

            {availableCategories.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}

          </select>

        </div>


        <div className="sb-filter">

          <label htmlFor="sb-sort">
            Sort By
          </label>

          <select
            id="sb-sort"
            value={sortBy}
            onChange={(event) =>
              setSortBy(event.target.value)
            }
          >
            <option value="newest">Recently Saved</option>
            <option value="oldest">Oldest Saved</option>
            <option value="name">Business Name A-Z</option>
          </select>

        </div>


        <button
          type="button"
          className="sb-outline sb-reset"
          onClick={resetFilters}
        >
          Reset Filters
        </button>

      </div>


      {/* ===================================
                   RESULTS HEADER
      =================================== */}

      <div className="sb-results-header">

        <div>

          <h2>My Favourites</h2>

          <p>
            {loaded
              ? `${filteredBusinesses.length} of ${savedCount} saved businesses`
              : "Your saved business collection"}
          </p>

        </div>

        <Link to="/explore" className="sb-outline">
          Explore More →
        </Link>

      </div>


      {/* ===================================
                    LOADING STATE
      =================================== */}

      {loading && (

        <div className="sb-empty" role="status">

          <div className="sb-loader" />

          <h3>Loading Saved Businesses</h3>

          <p>
            Retrieving favourites from your account.
          </p>

        </div>

      )}


      {/* ===================================
                    FAILURE STATE
      =================================== */}

      {!loading && !loaded && (

        <div className="sb-empty">

          <span>⚠</span>

          <h3>Unable to Load Saved Businesses</h3>

          <p>
            Please check your connection and try again.
          </p>

          <button
            type="button"
            className="sb-primary"
            onClick={() => refresh()}
          >
            Try Again
          </button>

        </div>

      )}


      {/* ===================================
                  NO SAVED BUSINESSES
      =================================== */}

      {!loading && loaded && savedCount === 0 && (

        <div className="sb-empty">

          <span className="sb-empty-icon">♡</span>

          <h3>No Saved Businesses Yet</h3>

          <p>
            Discover local businesses and save your
            favourites to access them here anytime.
          </p>

          <Link
            className="sb-primary"
            to="/explore"
          >
            Explore Local Businesses
          </Link>

        </div>

      )}


      {/* ===================================
                   NO FILTER MATCHES
      =================================== */}

      {!loading &&
        loaded &&
        savedCount > 0 &&
        filteredBusinesses.length === 0 && (

          <div className="sb-empty">

            <span>🔎</span>

            <h3>No Matching Businesses</h3>

            <p>
              Try another search or change the filters.
            </p>

            <button
              type="button"
              className="sb-primary"
              onClick={resetFilters}
            >
              Clear Filters
            </button>

          </div>

        )}


      {/* ===================================
                 SAVED BUSINESS CARDS
      =================================== */}

      {!loading && loaded && (

        <div className="sb-grid">

          {filteredBusinesses.map((record) => {

            const business = record.business;

            const icon =
              categoryIcons[business.category] || "🏪";

            const cover = publicImageUrl(
              business.images?.cover
            );

            const logo = publicImageUrl(
              business.images?.logo
            );

            const busy = isBusy(business.id);

            const hasHours =
              business.opening_time &&
              business.closing_time;

            return (

              <article
                className="sb-card"
                key={record.id}
              >


                {/* BUSINESS COVER */}

                <div className="sb-cover">

                  <Link to={`/business/${business.id}`}>

                    <SavedBusinessImage
                      key={cover || "cover-placeholder"}
                      src={cover}
                      name={business.business_name}
                      icon={icon}
                    />

                  </Link>

                  <span className="sb-saved-badge">
                    ♥ Saved
                  </span>

                </div>


                {/* BUSINESS CONTENT */}

                <div className="sb-card-body">


                  {/* LOGO AND APPROVAL STATUS */}

                  <div className="sb-card-top">

                    <SavedBusinessImage
                      key={logo || "logo-placeholder"}
                      src={logo}
                      name={business.business_name}
                      icon={icon}
                      type="logo"
                    />

                    <span className="sb-approved">
                      ✓ Approved
                    </span>

                  </div>


                  {/* BUSINESS CATEGORY */}

                  <span className="sb-category">
                    {business.category}
                  </span>


                  {/* BUSINESS NAME */}

                  <h3>

                    <Link to={`/business/${business.id}`}>
                      {business.business_name}
                    </Link>

                  </h3>


                  {/* LOCATION */}

                  <p className="sb-location">

                    📍 {business.town}, {business.district}

                  </p>


                  {/* OPENING HOURS */}

                  {hasHours && (

                    <p className="sb-hours">

                      ◷ {formatTime(business.opening_time)}
                      {" – "}
                      {formatTime(business.closing_time)}

                    </p>

                  )}


                  {/* DESCRIPTION */}

                  <p className="sb-description">

                    {business.description ||
                      "View this business for more information."}

                  </p>


                  {/* SAVED DATE */}

                  <div className="sb-date">

                    Saved on {formatDate(record.created_at)}

                  </div>


                  {/* ACTION BUTTONS */}

                  <div className="sb-card-actions">

                    <Link
                      className="sb-primary"
                      to={`/business/${business.id}`}
                    >
                      View Details →
                    </Link>


                    <button
                      type="button"
                      className="sb-remove"
                      disabled={busy}
                      aria-busy={busy}
                      aria-label={`Remove ${business.business_name} from saved businesses`}
                      onClick={() =>
                        handleRemove(business.id)
                      }
                    >

                      {busy ? "Removing..." : "Remove"}

                    </button>

                  </div>

                </div>

              </article>

            );

          })}

        </div>

      )}

    </section>

  );

}