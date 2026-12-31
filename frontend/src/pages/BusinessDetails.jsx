import { SupportWidget } from "../components/Support.jsx";
import BusinessSubcategoryBadges from "../components/BusinessSubcategoryBadges.jsx";
import { ReportListing } from "../components/LaunchTools.jsx";
import RelatedBusinessCard from "../components/RelatedBusinessCard.jsx";
import BusinessReviews from "../components/reviews/BusinessReviews.jsx";
import { useEffect, useState } from "react";

import { Link, useParams } from "react-router-dom";

import { getPublicBusiness } from "../services/publicApi.js";

import BusinessPhotos from "../components/BusinessPhotos.jsx";

import SaveBusinessButton from "../components/SaveBusinessButton.jsx";

import {
  useSavedBusinesses,
} from "../context/SavedBusinessContext.jsx";

import "../styles/businessDetails.css";
import BusinessRating from "../components/BusinessRating.jsx";
import BusinessStatus from "../components/BusinessStatus.jsx";
import "../styles/premiumBusinessDetails.css";
import BusinessContactActions from "../components/BusinessContactActions.jsx";
import "../styles/businessActionBar.css";


// ==========================================
// CATEGORY CONFIGURATION
// ==========================================

const categoryConfig = {

  Businesses: {
    slug: "businesses",
    icon: "🏪"
  },

  Food: {
    slug: "food",
    icon: "🍔"
  },

  "Local Services": {
    slug: "services",
    icon: "🛠️"
  },

  Healthcare: {
    slug: "healthcare",
    icon: "🏥"
  },

  Education: {
    slug: "education",
    icon: "🎓"
  },

  Transport: {
    slug: "transport",
    icon: "🚌"
  },

  Property: {
    slug: "property",
    icon: "🏠"
  },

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
// BUSINESS DETAILS COMPONENT
// ==========================================

export default function BusinessDetails({
  changeDistrict
}) {

  const { id } = useParams();

  const [result, setResult] = useState(null);

  const [error, setError] = useState(null);

  const [loading, setLoading] = useState(true);

  const [revision, setRevision] = useState(0);




// ==========================================
// SAVED BUSINESS CONTEXT
// ==========================================

  const {

    canSave,

    message: savedMessage,

    error: savedError,

    refresh: refreshSavedBusinesses,

    clearMessage: clearSavedMessage,

    clearError: clearSavedError,

  } = useSavedBusinesses();


// ==========================================
// LOAD PUBLIC BUSINESS DETAILS
// ==========================================

  useEffect(() => {

    const controller = new AbortController();

    let active = true;

    setLoading(true);

    setResult(null);

    setError(null);




    getPublicBusiness(id, controller.signal)

      .then((data) => {

        if (active) {

          setResult(data);

        }

      })

      .catch((err) => {

        if (active && err.name !== "AbortError") {

          setError(err);

        }

      })

      .finally(() => {

        if (active) {

          setLoading(false);

        }

      });


    return () => {

      active = false;

      controller.abort();

    };

  }, [id, revision]);


// ==========================================
// LOADING STATE
// ==========================================

  if (loading) {

    return (

      <main className="bd-container">

        <section
          className="bd-state"
          role="status"
        >

          <div className="bd-loader" />

          <h2>Loading business details...</h2>

          <p>Finding local business information.</p>

        </section>

      </main>

    );

  }


// ==========================================
// ERROR STATE
// ==========================================

  if (error || !result?.business) {

    return (

      <main className="bd-container">

        <section className="bd-state">

          <div className="bd-state-icon">

            🔎

          </div>

          <h2>

            {error?.status === 404

              ? "Business Not Available"

              : "Unable to Load Business"}

          </h2>

          <p>

            {error?.message ||

              "Business information could not be loaded."}

          </p>

          <div className="bd-actions">

            {error?.status !== 404 && (

              <button
                type="button"
                className="bd-primary"
                onClick={() =>
                  setRevision((n) => n + 1)
                }
              >

                Try Again

              </button>

            )}

            <Link
              to="/explore"
              className="bd-outline"
            >

              Explore Businesses

            </Link>

          </div>

        </section>

      </main>

    );

  }


// ==========================================
// BUSINESS INFORMATION
// ==========================================

  const { business, related = [] } = result;


  const category =

    categoryConfig[business.category] ||

    {
      slug: "",
      icon: "🏪"
    };


  const categoryPath = category.slug

    ? `/explore/${category.slug}`

    : "/explore";


  const businessHours =

    business.opening_time &&
    business.closing_time

      ? `${formatTime(
          business.opening_time
        )} – ${formatTime(
          business.closing_time
        )}`

      : "Hours not provided";


// ==========================================
// SELECT BUSINESS DISTRICT
// ==========================================

  function selectDistrict() {

    changeDistrict?.(business.district);

  }


// ==========================================
// SHARE BUSINESS
// ==========================================

// ==========================================
// MAIN BUSINESS DETAILS PAGE
// ==========================================

  return (

    <main className="bd-container">


      {/* ===================================
                    BREADCRUMB
      =================================== */}

      <nav
        className="bd-breadcrumb"
        aria-label="Breadcrumb"
      >

        <Link to="/">

          Home

        </Link>

        <span>/</span>


        <Link
          to="/explore"
          onClick={selectDistrict}
        >

          Explore

        </Link>

        <span>/</span>


        <Link
          to={categoryPath}
          onClick={selectDistrict}
        >

          {business.category}

        </Link>

        <span>/</span>


        <span>

          {business.business_name}

        </span>

      </nav>


      {/* ===================================
                 APPROVED COVER AND LOGO
      =================================== */}

      <BusinessPhotos
        business={business}
        mode="cover"
      />


      {/* ===================================
                  BUSINESS PROFILE HERO
      =================================== */}

      <section className="bd-hero ls-profile-hero">

        <div className="bd-hero-main">

          <div className="bd-business-icon">

            {category.icon}

          </div>


          <div className="bd-hero-info">

            <span className="bd-approved">

              ✓ Approved Listing

            </span>


            <h1>

              {business.business_name}

            </h1>


            <p>

              {business.category} ·{" "}

              {business.town},{" "}

              {business.district}, Jharkhand

            </p>


            <BusinessSubcategoryBadges
              items={business.subcategories}
              detailed
            />

            <div className="ls-profile-highlights">

              {business.review_count != null && (
                <div className="ls-profile-metric">
                  <span className="ls-profile-label">
                    CUSTOMER RATING
                  </span>

                  <BusinessRating
                    average={business.average_rating}
                    count={business.review_count}
                  />
                </div>
              )}

              <div className="ls-profile-metric">
                <span className="ls-profile-label">
                  BUSINESS AVAILABILITY
                </span>

                <BusinessStatus
                  opening={business.opening_time}
                  closing={business.closing_time}
                />
              </div>

            </div>

            {/* BUSINESS ACTION BUTTONS */}

            <div className="bd-actions">


              {/* EXPLORE MORE BUSINESSES */}

              <Link
                className="bd-gold-button"
                to={categoryPath}
                onClick={selectDistrict}
              >

                Explore More Businesses

              </Link>





              {/* DATABASE SAVE BUSINESS BUTTON */}

              <SaveBusinessButton

                businessId={business.id}

                businessName={
                  business.business_name
                }

              />


            </div>


            {/* SHARE MESSAGE */}



          </div>

        </div>

      </section>

      <section
        className="ls-profile-contact ls-desktop-contact"
        aria-label="Contact this business"
      >

        <div className="ls-contact-heading">

          <div>
            <span>CONNECT LOCALLY</span>

            <h2>Get in touch</h2>

            <p>
              {business.business_name} ? {business.town},{" "}
              {business.district}
            </p>
          </div>

          <div className="ls-inline-support">
            <SupportWidget />
          </div>

          <div className="ls-contact-brand">
            LocalSetu
          </div>

        </div>

        <BusinessContactActions
          key={business.id}
          business={business}
          showDetails
        />

      </section>


      {/* ===================================
                 SAVED BUSINESS SUCCESS
      =================================== */}

      {canSave && savedMessage && (

        <div
          className="bd-saved-success"
          role="status"
        >

          <span>

            {savedMessage}

          </span>


          <button
            type="button"
            onClick={clearSavedMessage}
          >

            Dismiss

          </button>

        </div>

      )}


      {/* ===================================
                  SAVED BUSINESS ERROR
      =================================== */}

      {canSave && savedError && (

        <div
          className="bd-saved-error"
          role="alert"
        >

          <span>

            {savedError}

          </span>


          <div className="bd-saved-notice-actions">

            <button
              type="button"
              onClick={() =>
                refreshSavedBusinesses()
              }
            >

              Retry

            </button>


            <button
              type="button"
              onClick={clearSavedError}
            >

              Dismiss

            </button>

          </div>

        </div>

      )}


      {/* ===================================
                   BUSINESS INFORMATION
      =================================== */}

      <section className="bd-information">

        {[

          [
            "📍",
            "Location",
            business.town,
            `${business.district}, Jharkhand`
          ],

          [
            "◷",
            "Business Hours",
            businessHours,
            "Hours supplied by the business"
          ],

          [
            category.icon,
            "Category",
            business.category,
            "Local business directory"
          ],

        ].map(([icon, label, value, detail]) => (

          <article
            className="bd-info-card"
            key={label}
          >

            <div className="bd-info-icon">

              {icon}

            </div>


            <div>

              <small>

                {label}

              </small>

              <h3>

                {value}

              </h3>

              <p>

                {detail}

              </p>

            </div>

          </article>

        ))}

      </section>


      {/* ===================================
                  BUSINESS CONTENT GRID
      =================================== */}

      <div className="bd-content-grid">


        {/* ABOUT BUSINESS */}

        <section className="bd-panel">

          <span className="bd-eyebrow">

            BUSINESS OVERVIEW

          </span>


          <h2>

            About This Business

          </h2>


          <p className="bd-description">

            {business.description ||

              "No business description has been provided."}

          </p>

        </section>


        {/* BUSINESS INFORMATION SIDEBAR */}

        <aside className="bd-panel">

          <h2>

            Business Information

          </h2>


          <dl className="bd-detail-list">

            {[

              [
                "Business Name",
                business.business_name
              ],

              [
                "District",
                business.district
              ],

              [
                "Town",
                business.town
              ],

              [
                "Category",
                business.category
              ],

            ].map(([label, value]) => (

              <div key={label}>

                <dt>

                  {label}

                </dt>

                <dd>

                  {value}

                </dd>

              </div>

            ))}


            <div>

              <dt>

                Listing Status

              </dt>

              <dd className="bd-green">

                Approved

              </dd>

            </div>

          </dl>


          <p className="bd-disclaimer">

            Listing approval does not guarantee
            the quality of a business or
            independently verify its claims.

          </p>

        </aside>

      </div>


      {/* ===================================
                  APPROVED PHOTO GALLERY
      =================================== */}

      <BusinessPhotos

        business={business}

        mode="gallery"

      />


      {/* ===================================
                   RELATED BUSINESSES
      =================================== */}

      <section className="bd-related ls-related-section">

        <div className="bd-section-heading">

          <div>

            <span className="bd-eyebrow">

              DISCOVER MORE

            </span>

            <h2>

              Similar Businesses Near You

            </h2>

            <p>

              Explore similar businesses in{" "}

              {business.district}.

            </p>

          </div>


          <Link
            className="bd-outline"
            to={categoryPath}
            onClick={selectDistrict}
          >

            View All →

          </Link>

        </div>


        {related.length ? (

          <div className="bd-related-grid">

            {related.map(item => (
              <RelatedBusinessCard
                key={item.id}
                business={item}
                currentTown={business.town}
                icon={categoryConfig[item.category]?.icon || category.icon}
              />
            ))}

          </div>

        ) : (

          <div className="bd-empty">

            <h3>

              No related businesses yet

            </h3>

            <p>

              More businesses will appear here
              as they are approved.

            </p>

          </div>

        )}

      </section>


      {/* ===================================
                  ADD BUSINESS SECTION
      =================================== */}

      <section className="bd-cta">

        <div>

          <span>

            LOCALSETU FOR BUSINESS

          </span>

          <h2>

            Own a Local Business?

          </h2>

          <p>

            Get your business listed and reach
            more local customers.

          </p>

        </div>


        <Link
          to="/add-business"
          className="bd-gold-button"
          onClick={selectDistrict}
        >

          List Your Business →

        </Link>

      </section>

      <div
        className="ls-profile-contact ls-mobile-contact"
        role="group"
        aria-label="Quick business actions"
      >
        <BusinessContactActions
          key={business.id}
          business={business}
        />
      </div>

      <ReportListing />
    </main>

  );

}
