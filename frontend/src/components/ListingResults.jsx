import BusinessSubcategoryBadges from "./BusinessSubcategoryBadges.jsx";
import BusinessSkeleton from "./BusinessSkeleton.jsx";
import SearchHighlight from "./SearchHighlight.jsx";
import SearchEmpty from "./SearchEmpty.jsx";
import { useId, useState } from "react";

import { Link } from "react-router-dom";

import { useAuth } from "../context/AuthContext.jsx";

import {
  useSavedBusinesses,
} from "../context/SavedBusinessContext.jsx";

import {
  publicImageUrl,
} from "../services/imageApi.js";

import SaveBusinessButton from "./SaveBusinessButton.jsx";

import "../styles/businessImages.css";
import "../styles/listingResults.css";
import "../styles/premiumDiscovery.css";
import BusinessRating from "./BusinessRating.jsx";
import BusinessContactActions from "./BusinessContactActions.jsx";
import BusinessStatus from "./BusinessStatus.jsx";


// ==========================================
// CATEGORY ICONS
// ==========================================

const categoryIcons = {

  Businesses: "🏪",
  Jobs: "💼",
  Property: "🏠",
  "Local Services": "🛠️",
  Food: "🍔",
  Healthcare: "🏥",
  Education: "🎓",
  Transport: "🚌",
  Events: "📅",
  Marketplace: "🛍️",
  News: "📰",
  Notices: "📢",

};


// ==========================================
// FORMAT BUSINESS HOURS
// ==========================================

function formatTime(value) {

  if (!value) return "";

  const [hours, minutes] = value.split(":");

  const hour = Number(hours);

  const period = hour >= 12 ? "PM" : "AM";

  return `${hour % 12 || 12}:${minutes} ${period}`;

}


// ==========================================
// BUSINESS COVER IMAGE
// ==========================================

function ListingCover({ src, name, icon }) {

  const [failed, setFailed] = useState(false);

  if (!src || failed) {

    return (

      <div className="lr-cover-placeholder">

        <span>{icon}</span>

        <small>LocalSetu Business</small>

      </div>

    );

  }

  return (

    <img
      className="lr-cover-image"
      src={src}
      alt={`${name} cover photograph`}
      loading="lazy"
      onError={() => setFailed(true)}
    />

  );

}


// ==========================================
// BUSINESS LOGO
// ==========================================

function ListingLogo({ src, name, icon }) {

  const [failed, setFailed] = useState(false);

  if (!src || failed) {

    return (

      <div className="lr-logo-placeholder">

        {icon}

      </div>

    );

  }

  return (

    <img
      className="lr-logo"
      src={src}
      alt={`${name} logo`}
      loading="lazy"
      onError={() => setFailed(true)}
    />

  );

}


// ==========================================
// FORMAT SAVED BUSINESS RECORD
// ==========================================

function formatSavedBusiness(record) {

  const business = record.business;

  return {

    id: business.id,

    name: business.business_name,

    category: business.category,
    subcategories: business.subcategories || [],

    district: business.district,

    location: business.town,

    details: business.description,

    opening_time: business.opening_time,

    closing_time: business.closing_time,

    images: business.images || {},

    average_rating: business.average_rating,
    review_count: business.review_count,

    contact_phone: business.contact_phone,
    contact_whatsapp: business.contact_whatsapp,
    contact_address: business.contact_address,

    isSample: false,

    saved_at: record.created_at,

  };

}


// ==========================================
// LISTING RESULTS COMPONENT
// ==========================================

export default function ListingResults({

  results = [],
  heading = "Local Businesses",
  search = "",
  district = "",
  onResetSearch,
  filters,
  emptyContent,

}) {

  const headingId = useId();

  const [displayMode, setDisplayMode] = useState(() => {
    try {
      return localStorage.getItem("localsetu-display-mode")
        === "list" ? "list" : "grid";
    } catch {
      return "grid";
    }
  });

  function updateDisplayMode(mode) {
    setDisplayMode(mode);

    try {
      localStorage.setItem("localsetu-display-mode", mode);
    } catch {
      // Continue without persistent storage.
    }
  }

  const { isAuthenticated } = useAuth();

  const {

    savedBusinesses,

    savedCount,

    canSave,

    loading,

    loaded,

    error,

    message,

    refresh,

    clearError,

    clearMessage,

  } = useSavedBusinesses();


  const [showSaved, setShowSaved] =
    useState(false);


// ==========================================
// FORMAT DATABASE SAVED BUSINESSES
// ==========================================

  const savedListings = savedBusinesses

    .filter((record) => record.business)

    .map(formatSavedBusiness);


  const viewingSaved = canSave && showSaved;


  const visibleListings = viewingSaved

    ? savedListings

    : results;


// ==========================================
// MAIN LISTINGS INTERFACE
// ==========================================

  return (

    <section
      className="lr-section"
      aria-labelledby={headingId}
    >


      {/* ===================================
                   RESULTS HEADER
      =================================== */}

      <div className="lr-heading">

        <div>

          <h2 id={headingId}>

            {viewingSaved

              ? "My Saved Businesses"

              : heading}

          </h2>

          <p aria-live="polite">

            {viewingSaved && loading

              ? "Loading saved businesses..."

              : `${visibleListings.length} ${
                  visibleListings.length === 1
                    ? "listing found"
                    : "listings found"
                }`}

          </p>

        </div>


        {/* SAVED BUSINESSES BUTTON */}

        {canSave ? (

          <button

            type="button"

            className={`lr-saved-toggle ${
              viewingSaved ? "active" : ""
            }`}

            aria-pressed={viewingSaved}

            onClick={() => {

              if (!showSaved) {

                refresh();

              }

              setShowSaved(
                (previous) => !previous
              );

            }}

          >

            {viewingSaved

              ? "← Back to Results"

              : loading || !loaded

                ? "♡ Saved Businesses"

                : `♡ Saved (${savedCount})`}

          </button>

        ) : !isAuthenticated ? (

          <Link
            to="/login"
            className="lr-saved-toggle"
          >

            ♡ Login to Save

          </Link>

        ) : null}

      </div>


      {/* ===================================
                   SUCCESS MESSAGE
      =================================== */}

      {canSave && message && (

        <div
          className="up-success"
          role="status"
        >

          <span>{message}</span>

          <button
            type="button"
            className="lr-save-button"
            onClick={clearMessage}
          >

            Dismiss

          </button>

        </div>

      )}


      {/* ===================================
                     ERROR MESSAGE
      =================================== */}

      {canSave && error && (

        <div
          className="lr-notice"
          role="alert"
        >

          <p>{error}</p>

          <button
            type="button"
            className="lr-save-button"
            onClick={() => refresh()}
          >

            Retry

          </button>

          {" "}

          <button
            type="button"
            className="lr-save-button"
            onClick={clearError}
          >

            Dismiss

          </button>

        </div>

      )}


      {/* ===================================
                  SAVED LIST LOADING
      =================================== */}

      {viewingSaved && loading && (
        <BusinessSkeleton
          count={3}
          label="Loading saved businesses"
        />
      )}


      {/* ===================================
                  SAVED LIST UNAVAILABLE
      =================================== */}

      {viewingSaved && !loading && !loaded && (

        <div className="lr-empty">

          <span>⚠</span>

          <h3>Unable to Load Saved Businesses</h3>

          <p>

            Check your connection and try again.

          </p>

          <button
            type="button"
            className="lr-view-button"
            onClick={() => refresh()}
          >

            Try Again

          </button>

        </div>

      )}


      {/* ===================================
                     EMPTY STATE
      =================================== */}

      {!viewingSaved && visibleListings.length === 0 && (
        <>
        {!emptyContent && filters}
        {emptyContent || <SearchEmpty
          search={search}
          district={district}
          onReset={onResetSearch}
          filtered={Boolean(filters)}
        />}
        </>
      )}

      {viewingSaved && visibleListings.length === 0 &&

        (!viewingSaved || (loaded && !loading)) && (

          <div className="lr-empty">

            <span>

              {viewingSaved ? "♡" : "🔎"}

            </span>

            <h3>

              {viewingSaved

                ? "No Saved Businesses"

                : "No Listings Found"}

            </h3>

            <p>

              {viewingSaved

                ? "Explore local businesses and save your favourites."

                : search.trim()

                  ? `No matches for "${search.trim()}". Try another word or district.`

                  : "No approved listings are available in this selection yet."}

            </p>

            {viewingSaved && (

              <button

                type="button"

                className="lr-view-button"

                onClick={() => setShowSaved(false)}

              >

                Explore Businesses

              </button>

            )}

          </div>

        )}


      {/* ===================================
                  BUSINESS CARDS GRID
      =================================== */}

      {(!viewingSaved || (loaded && !loading)) && (

        <>
          {visibleListings.length > 0 && (
            <div className="ls-discovery-toolbar">

              {!viewingSaved && filters ? filters : <div className="ls-discovery-title">
                <span className="ls-discovery-dot" />
                <strong>
                  {viewingSaved
                    ? "Saved businesses"
                    : "Discover local businesses"}
                </strong>
              </div>}

              <div
                className="ls-view-switch"
                role="group"
                aria-label="Business display layout"
              >

                <button
                  type="button"
                  aria-pressed={displayMode === "grid"}
                  onClick={() => updateDisplayMode("grid")}
                >
                  <svg
                    width="18"
                    height="18"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    aria-hidden="true"
                  >
                    <rect x="3" y="3" width="7" height="7" rx="1"/>
                    <rect x="14" y="3" width="7" height="7" rx="1"/>
                    <rect x="3" y="14" width="7" height="7" rx="1"/>
                    <rect x="14" y="14" width="7" height="7" rx="1"/>
                  </svg>
                  Grid
                </button>

                <button
                  type="button"
                  aria-pressed={displayMode === "list"}
                  onClick={() => updateDisplayMode("list")}
                >
                  <svg
                    width="18"
                    height="18"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    aria-hidden="true"
                  >
                    <path d="M8 6h13M8 12h13M8 18h13"/>
                    <path d="M3 6h.1M3 12h.1M3 18h.1"/>
                  </svg>
                  List
                </button>

              </div>
            </div>
          )}

          <div className={`lr-grid ls-premium-grid ls-${displayMode}`}>

          {visibleListings.map((listing) => {

            const icon =

              categoryIcons[listing.category] || "🏪";


            const isPublicBusiness =

              listing.id != null &&

              listing.isSample !== true;


            const cover = publicImageUrl(

              listing.images?.cover

            );


            const logo = publicImageUrl(

              listing.images?.logo

            );


            const hasHours =

              listing.opening_time &&

              listing.closing_time;


            const coverContent = (

              <ListingCover

                key={cover || "placeholder"}

                src={cover}

                name={listing.name}

                icon={icon}

              />

            );


            return (

              <article

                key={
                  listing.id ??
                  `${listing.district}/$<SearchHighlight text={listing.category} search={viewingSaved ? "" : search} />/${listing.name}`
                }

                className="lr-card"

              >


                {/* BUSINESS COVER */}

                <div className="lr-cover">

                  {isPublicBusiness ? (

                    <Link

                      to={`/business/${listing.id}`}

                      aria-label={`View ${listing.name}`}

                    >

                      {coverContent}

                    </Link>

                  ) : coverContent}

                </div>


                {/* BUSINESS CARD CONTENT */}

                <div className="lr-card-content">


                  {/* LOGO AND APPROVAL STATUS */}

                  <div className="lr-card-header">

                    <ListingLogo

                      key={logo || "placeholder"}

                      src={logo}

                      name={listing.name}

                      icon={icon}

                    />

                    {isPublicBusiness && (

                      <span className="lr-approved">

                        ✓ Approved

                      </span>

                    )}

                  </div>


                  {/* CATEGORY */}

                  <span className="lr-category">

                    <SearchHighlight text={listing.category} search={viewingSaved ? "" : search} />

                  </span>


                  {/* BUSINESS NAME */}

                  <h3>

                    {isPublicBusiness ? (

                      <Link
                        to={`/business/${listing.id}`}
                      >

                        <SearchHighlight text={listing.name} search={viewingSaved ? "" : search} />

                      </Link>

                    ) : <SearchHighlight text={listing.name} search={viewingSaved ? "" : search} />}

                  </h3>


                  <BusinessSubcategoryBadges
                    items={listing.subcategories}
                    limit={3}
                  />

                  {/* LOCATION */}

                  {isPublicBusiness &&
                    listing.review_count != null && (
                      <BusinessRating
                        average={listing.average_rating}
                        count={listing.review_count}
                      />
                    )}

                  {isPublicBusiness && (
                    <BusinessStatus
                      opening={listing.opening_time}
                      closing={listing.closing_time}
                    />
                  )}

                  <p className="lr-location">

                    📍 <SearchHighlight text={listing.location} search={viewingSaved ? "" : search} />, <SearchHighlight text={listing.district} search={viewingSaved ? "" : search} />

                  </p>


                  {/* OPENING HOURS */}

                  {hasHours && (

                    <p className="lr-hours">

                      ◷ {formatTime(listing.opening_time)}

                      {" – "}

                      {formatTime(listing.closing_time)}

                    </p>

                  )}


                  {/* BUSINESS DESCRIPTION */}

                  {isPublicBusiness && (
                    <BusinessContactActions
                      business={listing}
                    />
                  )}

                  <details className="lr-description">

                    <summary>

                      About this business

                    </summary>

                    <p>

                      {listing.details ||

                        "No description provided."}

                    </p>

                  </details>


                  {/* SAVED DATE */}

                  {viewingSaved && listing.saved_at && (

                    <p className="lr-hours">

                      Saved on{" "}

                      {new Date(
                        listing.saved_at
                      ).toLocaleDateString("en-IN")}

                    </p>

                  )}


                  {/* ACTION BUTTONS */}

                  {isPublicBusiness && (

                    <div className="lr-actions">


                      {/* VIEW BUSINESS DETAILS */}

                      <Link

                        className="lr-view-button"

                        to={`/business/${listing.id}`}

                      >

                        View Details →

                      </Link>


                      {/* DATABASE SAVE BUSINESS BUTTON */}

                      <SaveBusinessButton

                        businessId={listing.id}

                        businessName={listing.name}

                      />


                    </div>

                  )}

                </div>

              </article>

            );

          })}

        </div>
        </>

      )}


      {/* ===================================
                  DIRECTORY INFORMATION
      =================================== */}

      {!viewingSaved && visibleListings.length > 0 && (

        <p className="lr-footer">

          Discover local businesses across Jharkhand with LocalSetu.

        </p>

      )}

    </section>

  );

}
