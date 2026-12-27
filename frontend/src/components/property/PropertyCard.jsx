import React, { useState } from "react";
import { Link } from "react-router-dom";

import propertyApi from "../../services/propertyApi";

import {
  propertyPriceLabel,
  propertyLocation,
  formatPropertyArea,
} from "../../services/propertyUtils";

import "../../styles/property/propertyHome.css";
import "../../styles/property/propertyDetails.css";


export default function PropertyCard({ property }) {

  const [failed, setFailed] = useState(false);

  if (!property) return null;

  const image = propertyApi.getImageUrl(
    property.id,
    property.cover_image?.id
  );

  return (
    <article className="ls-prop-card">

      <Link
        to={`/property/${property.id}`}
        className="pc-image-link"
      >

        <div className="ls-prop-card-image">

          {image && !failed ? (

            <img
              src={image}
              alt={property.title}
              loading="lazy"
              onError={() => setFailed(true)}
            />

          ) : (

            <div className="ls-prop-placeholder">
              <span>🏡</span>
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

      </Link>

      <div className="ls-prop-card-content">

        <span className="pc-category">
          {property.category?.name || "Property"}
        </span>

        <div className="ls-prop-card-price">
          {propertyPriceLabel(property)}
        </div>

        <h3>{property.title}</h3>

        <p className="ls-prop-location">
          📍 {propertyLocation(property)}
        </p>

        <div className="ls-prop-specs">

          {property.bedrooms > 0 && (
            <span>🛏 {property.bedrooms} Bed</span>
          )}

          {property.bathrooms > 0 && (
            <span>🛁 {property.bathrooms} Bath</span>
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

        <div className="pc-owner">
          {property.business_name}
        </div>

        <Link
          className="pc-primary"
          to={`/property/${property.id}`}
        >
          View Property →
        </Link>

      </div>

    </article>
  );
}