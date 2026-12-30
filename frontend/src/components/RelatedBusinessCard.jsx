import BusinessSubcategoryBadges from "./BusinessSubcategoryBadges.jsx";

import { useState } from "react";
import { Link } from "react-router-dom";
import { publicImageUrl } from "../services/imageApi.js";
import BusinessRating from "./BusinessRating.jsx";
import BusinessStatus from "./BusinessStatus.jsx";
import "../styles/relatedBusinesses.css";

export default function RelatedBusinessCard({
  business,
  currentTown,
  icon
}) {
  const [failed, setFailed] = useState(false);

  const cover = publicImageUrl(business.images?.cover);

  const sameTown =
    Boolean(currentTown && business.town) &&
    business.town.trim().toLowerCase() ===
    currentTown.trim().toLowerCase();

  const path = `/business/${business.id}`;

  return (
    <article className="ls-related-card">

      <Link
        to={path}
        className="ls-related-cover"
        aria-label={`View ${business.business_name}`}
      >

        {cover && !failed ? (
          <img
            src={cover}
            alt={`${business.business_name} cover`}
            loading="lazy"
            decoding="async"
            onError={() => setFailed(true)}
          />
        ) : (
          <div className="ls-related-placeholder">
            <span aria-hidden="true">{icon}</span>
          </div>
        )}

        <span className="ls-related-badge">
          {sameTown ? "In the same town" : "In this district"}
        </span>

      </Link>

      <div className="ls-related-body">

        <span className="ls-related-category">
          {business.category}
        </span>

        <h3>
          <Link to={path}>
            {business.business_name}
          </Link>
        </h3>

        <BusinessSubcategoryBadges
          items={business.subcategories}
          limit={2}
        />

        {business.review_count != null && (
          <BusinessRating
            average={business.average_rating}
            count={business.review_count}
          />
        )}

        <p className="ls-related-location">
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            aria-hidden="true"
          >
            <path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0z"/>
            <circle cx="12" cy="10" r="2.5"/>
          </svg>

          {business.town}, {business.district}
        </p>

        <BusinessStatus
          opening={business.opening_time}
          closing={business.closing_time}
        />

        <p className="ls-related-description">
          {business.description ||
            "Explore this local business."}
        </p>

        <Link
          to={path}
          className="ls-related-button"
        >
          View Business

          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M5 12h14M12 5l7 7-7 7"/>
          </svg>
        </Link>

      </div>

    </article>
  );
}
