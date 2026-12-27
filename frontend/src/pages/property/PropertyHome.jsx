import PropertyCard from "../../components/property/PropertyCard";
import PropertyCategories from "../../components/property/PropertyCategories";
import React, {
  useCallback,
  useRef,
  useState,
} from "react";

import { Link, useNavigate } from "react-router-dom";

import propertyApi from "../../services/propertyApi";

import {
  propertyPriceLabel,
  propertyLocation,
  formatPropertyArea,
} from "../../services/propertyUtils";

import {
  districts,
} from "../../state/districts.js";

import usePropertyData
  from "../../components/property/usePropertyData";

import "../../styles/property/propertyHome.css";





const POPULAR_DISTRICTS = [
  "Ranchi",
  "Dhanbad",
  "Bokaro",
  "Palamu",
  "East Singhbhum",
  "Hazaribagh",
  "Deoghar",
  "Giridih",
];


export function PropertyPreview({ property }) {

  const [failed, setFailed] = useState(false);

  const imageUrl = propertyApi.getImageUrl(
    property.id,
    property.cover_image?.id
  );

  return (
    <article className="ls-prop-card">

      <div className="ls-prop-card-image">

        {imageUrl && !failed ? (

          <img
            src={imageUrl}
            alt={property.cover_image?.alt_text || property.title}
            loading="lazy"
            onError={() => setFailed(true)}
          />

        ) : (

          <div className="ls-prop-placeholder">
            <span aria-hidden="true">🏠</span>
            <small>Photo unavailable</small>
          </div>

        )}

        <span className="ls-prop-purpose">
          {property.purpose === "rent"
            ? "For Rent"
            : "For Sale"}
        </span>

        {property.is_featured && (
          <span className="ls-prop-featured">
            ★ Featured
          </span>
        )}

      </div>

      <div className="ls-prop-card-content">

        <div className="ls-prop-card-price">
          {propertyPriceLabel(property)}
        </div>

        <h3>{property.title}</h3>

        <p className="ls-prop-location">
          📍 {propertyLocation(property)}
        </p>

        <div className="ls-prop-specs">

          {property.bedrooms != null && (
            <span>{property.bedrooms} Bedrooms</span>
          )}

          {property.bathrooms != null && (
            <span>{property.bathrooms} Baths</span>
          )}

          {property.area && (
            <span>
              {formatPropertyArea(
                property.area,
                property.area_unit
              )}
            </span>
          )}

        </div>

        <details className="ls-prop-preview-details">

          <summary>View Property Information</summary>

          <p>
            {property.category?.name || "Property"}
          </p>

          <p>{property.business_name}</p>

          <p>{property.furnishing_label}</p>

        </details>

      </div>

    </article>
  );
}


export default function PropertyHome({
  district = "",
}) {

  const navigate = useNavigate();

  const resultsRef = useRef(null);

  const [purpose, setPurpose] = useState("rent");

  const [selectedDistrict, setSelectedDistrict] =
    useState(district || "");

  const [search, setSearch] = useState("");

  const [category, setCategory] = useState("");

  const [budget, setBudget] = useState("");

  const [filters, setFilters] = useState(null);


  const loadCategories = useCallback(
    signal => propertyApi.getCategories(signal),
    []
  );

  const loadStatistics = useCallback(
    signal => propertyApi.getStatistics(signal),
    []
  );

  const loadFeatured = useCallback(
    signal => propertyApi.getFeaturedProperties({
      pageSize: 6,
      district: district || undefined,
      signal,
    }),
    [district]
  );

  const loadListings = useCallback(
    signal => propertyApi.getProperties({
      purpose,
      district: district || undefined,
      ...filters,
      pageSize: 6,
      signal,
    }),
    [purpose, district, filters]
  );


  const categoryState = usePropertyData(loadCategories);

  const statisticsState = usePropertyData(loadStatistics);

  const featuredState = usePropertyData(loadFeatured);

  const listingsState = usePropertyData(loadListings);


  const categories =
    categoryState.data?.categories || [];

  const statistics =
    statisticsState.data?.statistics || {};

  const featured =
    featuredState.data?.properties || [];

  const listings =
    listingsState.data?.properties || [];


  function scrollToResults() {
    requestAnimationFrame(() => {
      resultsRef.current?.scrollIntoView({
        behavior: window.matchMedia(
          "(prefers-reduced-motion: reduce)"
        ).matches ? "auto" : "smooth",
        block: "start",
      });
    });
  }


  function applySearch(event) {

    event.preventDefault();

    const params = new URLSearchParams();

    params.set("purpose", purpose);

    if (selectedDistrict) {
      params.set("district", selectedDistrict);
    }

    if (search.trim()) {
      params.set("search", search.trim());
    }

    if (category) {
      params.set("category", category);
    }

    if (budget) {
      params.set("max_price", budget);

      if (purpose === "rent") {
        params.set("rent_period", "monthly");
      }
    }

    navigate(`/property/listings?${params.toString()}`);
  }

function selectPurpose(value) {

    setPurpose(value);
    setBudget("");

    setFilters(null);
  }


  function selectCategory(slug) {

    const params = new URLSearchParams();

    params.set("category", slug);
    params.set("purpose", purpose);

    if (selectedDistrict) {
      params.set("district", selectedDistrict);
    }

    navigate(`/property/listings?${params.toString()}`);
  }

function exploreDistrict(name) {

    setSelectedDistrict(name);
    setSearch("");
    setCategory("");
    setBudget("");

    setFilters({
      district: name,
      purpose,
    });

    scrollToResults();
  }


  function resetSearch() {

    setSearch("");
    setCategory("");
    setBudget("");
    setSelectedDistrict(district || "");

    setFilters(null);
  }


  return (
    <main className="ls-property-home">

      {/* HERO SECTION */}

      <section className="ls-property-hero">

        <div className="ls-property-container">

          <div className="ls-property-hero-grid">

            <div className="ls-property-intro">

              <span className="ls-property-badge">
                LOCALSETU PROPERTY MARKETPLACE
              </span>

              <h1>
                Find Your Dream
                <span>Property in Jharkhand.</span>
              </h1>

              <p>
                Discover homes, rental rooms, apartments,
                commercial spaces and land across all
                24 districts of Jharkhand.
              </p>

              <div className="ls-property-trust">

                <span>✓ Admin-reviewed listings</span>

                <span>✓ Local businesses</span>

                <span>✓ Direct enquiries</span>

              </div>

            </div>


            {/* ARCHITECTURAL ILLUSTRATION */}

            <div
              className="ls-property-art"
              aria-hidden="true"
            >

              <svg viewBox="0 0 520 350">

                <circle
                  cx="285"
                  cy="160"
                  r="145"
                  fill="#ffffff"
                  opacity=".06"
                />

                <circle
                  cx="415"
                  cy="65"
                  r="36"
                  fill="#f5c76b"
                />

                <path
                  d="M15 300L280 225L510 290L245 345Z"
                  fill="#23775d"
                />

                <path
                  d="M70 270V145L225 90V245Z"
                  fill="#edf5eb"
                />

                <path
                  d="M225 90L425 145V300L225 245Z"
                  fill="#c6ded1"
                />

                <path
                  d="M70 145L225 90L425 145L265 200Z"
                  fill="#ffffff"
                />

                <path
                  d="M70 145L265 200V325L70 270Z"
                  fill="#f7faf6"
                />

                <path
                  d="M265 200L425 145V300L265 325Z"
                  fill="#9fc8b7"
                />

                <path
                  d="M95 180L235 219V255L95 216Z"
                  fill="#175342"
                />

                <path
                  d="M100 230L155 245V294L100 279Z"
                  fill="#c79851"
                />

                <path
                  d="M175 250L235 267V315L175 299Z"
                  fill="#24634e"
                />

                <path
                  d="M290 214L400 176V225L290 259Z"
                  fill="#185d49"
                />

                <path
                  d="M290 274L400 242V287L290 308Z"
                  fill="#236b55"
                />

                <path
                  d="M130 122V61L260 21V92Z"
                  fill="#ffffff"
                />

                <path
                  d="M260 21L385 57V128L260 92Z"
                  fill="#b2d4c4"
                />

                <path
                  d="M130 61L260 21L385 57L253 100Z"
                  fill="#f9fbf8"
                />

                <path
                  d="M130 61L253 100V167L130 130Z"
                  fill="#e9f1ed"
                />

                <path
                  d="M253 100L385 57V128L253 167Z"
                  fill="#8fbdab"
                />

                <path
                  d="M145 82L238 111V145L145 116Z"
                  fill="#154c3d"
                />

                <path
                  d="M271 108L369 76V113L271 144Z"
                  fill="#245e4b"
                />

                <path
                  d="M180 94V127M205 101V135M320 92V128"
                  stroke="#f4c774"
                  strokeWidth="4"
                />

                <path
                  d="M48 277V221M455 290V220"
                  stroke="#b88d4d"
                  strokeWidth="8"
                />

                <circle cx="48" cy="210" r="28"
                  fill="#54a477"/>

                <circle cx="455" cy="205" r="35"
                  fill="#69b58a"/>

              </svg>

            </div>

          </div>


          {/* SEARCH BOX */}

          <div className="ls-property-search-box">

            <div className="ls-property-tabs">

              <button
                type="button"
                aria-pressed={purpose === "rent"}
                className={purpose === "rent" ? "active" : ""}
                onClick={() => selectPurpose("rent")}
              >
                Rent
              </button>

              <button
                type="button"
                aria-pressed={purpose === "sale"}
                className={purpose === "sale" ? "active" : ""}
                onClick={() => selectPurpose("sale")}
              >
                Buy
              </button>

            </div>

            <form
              className="ls-property-search-form"
              onSubmit={applySearch}
            >

              <label>

                <span>District</span>

                <select
                  value={selectedDistrict}
                  onChange={event =>
                    setSelectedDistrict(event.target.value)
                  }
                >
                  <option value="">All Jharkhand</option>

                  {districts.map(name => (
                    <option key={name} value={name}>
                      {name}
                    </option>
                  ))}

                </select>

              </label>

              <label>

                <span>Location or keyword</span>

                <input
                  type="search"
                  maxLength={120}
                  placeholder="Enter town or locality"
                  value={search}
                  onChange={event =>
                    setSearch(event.target.value)
                  }
                />

              </label>

              <label>

                <span>Property type</span>

                <select
                  value={category}
                  onChange={event =>
                    setCategory(event.target.value)
                  }
                >

                  <option value="">All properties</option>

                  {categories.map(item => (
                    <option key={item.id} value={item.slug}>
                      {item.name}
                    </option>
                  ))}

                </select>

              </label>

              <label>

                <span>
                  {purpose === "rent"
                    ? "Monthly budget"
                    : "Purchase budget"}
                </span>

                <select
                  value={budget}
                  onChange={event =>
                    setBudget(event.target.value)
                  }
                >

                  <option value="">Any budget</option>

                  {purpose === "rent" ? (
                    <>
                      <option value="3000">Up to ₹3,000</option>
                      <option value="5000">Up to ₹5,000</option>
                      <option value="10000">Up to ₹10,000</option>
                      <option value="15000">Up to ₹15,000</option>
                      <option value="25000">Up to ₹25,000</option>
                      <option value="50000">Up to ₹50,000</option>
                    </>
                  ) : (
                    <>
                      <option value="500000">Up to ₹5 Lakh</option>
                      <option value="1000000">Up to ₹10 Lakh</option>
                      <option value="2500000">Up to ₹25 Lakh</option>
                      <option value="5000000">Up to ₹50 Lakh</option>
                      <option value="10000000">Up to ₹1 Crore</option>
                      <option value="20000000">Up to ₹2 Crore</option>
                    </>
                  )}

                </select>

              </label>

              <button
                type="submit"
                className="ls-property-search-button"
              >
                Search →
              </button>

            </form>

          </div>

        </div>

      </section>


      <div className="ls-property-container">

        <nav
          className="pm-nav"
          style={{ marginTop: 25 }}
          aria-label="Property account navigation"
        >

          <Link to="/property/listings">
            Browse Properties
          </Link>

          <Link to="/property/saved">
            Saved Properties
          </Link>

          <Link to="/property/enquiries">
            My Enquiries
          </Link>

          <Link to="/property/owner">
            Owner Dashboard
          </Link>

        </nav>

      </div>

      {/* MARKETPLACE STATISTICS */}

      <section className="ls-property-container">

        <div className="ls-prop-stat-grid">

          {[
            ["Total Properties", statistics.total],
            ["Available for Rent", statistics.rent],
            ["Available for Sale", statistics.sale],
            ["Active Districts", statistics.districts],
          ].map(([label, value]) => (

            <article key={label} className="ls-prop-stat">

              <strong>
                {statisticsState.loading
                  ? "..."
                  : value ?? "—"}
              </strong>

              <span>{label}</span>

            </article>

          ))}

        </div>

        {statisticsState.error && (
          <button
            className="ls-prop-outline"
            onClick={statisticsState.retry}
          >
            Retry statistics
          </button>
        )}

      </section>


      {/* PROPERTY CATEGORIES */}

      <PropertyCategories
        categories={categories}
        statistics={statisticsState.data}
        selectedCategory={category}
        onSelect={selectCategory}
        loading={categoryState.loading}
        error={categoryState.error}
        onRetry={categoryState.retry}
      />


      {/* FEATURED PROPERTIES */}

      {featured.length > 0 && !filters && (

        <section className="ls-property-container ls-prop-section">

          <span className="ls-prop-kicker">
            FEATURED LISTINGS
          </span>

          <h2>Featured Properties</h2>

          <div className="ls-prop-card-grid">

            {featured.map(property => (
              <PropertyCard
                key={property.id}
                property={property}
              />
            ))}

          </div>

        </section>

      )}


      {/* SEARCH RESULTS */}

      <section
        ref={resultsRef}
        className="ls-property-container ls-prop-section ls-prop-results"
      >

        <span className="ls-prop-kicker">
          EXPLORE LISTINGS
        </span>

        <div className="ls-prop-heading-row">

          <h2>
            {filters
              ? "Search Results"
              : purpose === "rent"
                ? "Properties for Rent"
                : "Properties for Sale"}
          </h2>

          {filters && (
            <button
              type="button"
              className="ls-prop-outline"
              onClick={resetSearch}
            >
              Clear Filters
            </button>
          )}

        </div>

        {listingsState.loading ? (

          <div
            className="ls-prop-card-grid"
            role="status"
            aria-label="Loading properties"
          >

            {[1, 2, 3].map(item => (
              <div
                key={item}
                className="ls-prop-skeleton"
              />
            ))}

          </div>

        ) : listingsState.error ? (

          <div className="ls-prop-empty" role="alert">

            <h3>Unable to load properties</h3>

            <p>Check your connection and try again.</p>

            <button
              className="ls-prop-outline"
              onClick={listingsState.retry}
            >
              Try Again
            </button>

          </div>

        ) : listings.length ? (

          <>
            <p className="ls-prop-description">
              Showing {listings.length} of{" "}
              {listingsState.data.count} properties
            </p>

            <div className="ls-prop-card-grid">

              {listings.map(property => (
                <PropertyCard
                  key={property.id}
                  property={property}
                />
              ))}

            </div>
          </>

        ) : (

          <div className="ls-prop-empty">

            <div aria-hidden="true">🏡</div>

            <h3>No properties available yet</h3>

            <p>
              Try another district, property type or budget.
            </p>

            <button
              className="ls-prop-outline"
              onClick={resetSearch}
            >
              Reset Search
            </button>

          </div>

        )}

      </section>


      {/* POPULAR DISTRICTS */}

      <section className="ls-property-container ls-prop-section">

        <span className="ls-prop-kicker">
          DISCOVER JHARKHAND
        </span>

        <h2>Explore Popular Districts</h2>

        <div className="ls-prop-district-grid">

          {POPULAR_DISTRICTS.map(name => (

            <button
              key={name}
              type="button"
              onClick={() => exploreDistrict(name)}
            >
              <span>📍 {name}</span>
              <span>→</span>
            </button>

          ))}

        </div>

      </section>


      {/* OWNER CTA */}

      <section className="ls-property-container">

        <div className="ls-prop-owner-cta">

          <div>

            <span>FOR PROPERTY OWNERS</span>

            <h2>Have a property to list?</h2>

            <p>
              Register your property business and
              reach local customers across Jharkhand.
            </p>

          </div>

          <Link to="/add-business">
            Register Your Business →
          </Link>

        </div>

      </section>

    </main>
  );
}