import { ReportListing } from "../../components/LaunchTools.jsx";
import PropertyCustomerActions from "../../components/property/customer/PropertyCustomerActions.jsx";
import React, { useCallback, useState } from "react";
import { Link, useParams } from "react-router-dom";

import propertyApi from "../../services/propertyApi";

import {
  propertyPriceLabel,
  propertyLocation,
  formatPropertyArea,
  formatPropertyPrice,
  formatPropertyDate,
  furnishingLabel,
} from "../../services/propertyUtils";

import usePropertyData from "../../components/property/usePropertyData";
import PropertyCard from "../../components/property/PropertyCard";

import "../../styles/property/propertyHome.css";
import "../../styles/property/propertyDetails.css";


function Gallery({ property }) {

  const images = property.images || [];

  const [index, setIndex] = useState(
    Math.max(0, images.findIndex(item => item.is_cover))
  );

  const [failed, setFailed] = useState(false);

  function selectImage(next) {
    setIndex(next);
    setFailed(false);
  }

  if (!images.length) {
    return (
      <div className="pd-no-image">
        🏡 Property photos unavailable
      </div>
    );
  }

  const current = images[index] || images[0];

  return (
    <section className="pd-gallery">

      <div className="pd-main-image">

        {!failed ? (
          <img
            src={propertyApi.getImageUrl(
              property.id,
              current.id
            )}
            alt={current.alt_text || property.title}
            onError={() => setFailed(true)}
          />
        ) : (
          <div className="pd-no-image">
            Image unavailable
          </div>
        )}

        {images.length > 1 && (
          <>
            <button
              className="pd-prev"
              aria-label="Previous image"
              onClick={() =>
                selectImage(
                  (index - 1 + images.length) % images.length
                )
              }
            >
              ‹
            </button>

            <button
              className="pd-next"
              aria-label="Next image"
              onClick={() =>
                selectImage((index + 1) % images.length)
              }
            >
              ›
            </button>
          </>
        )}

        <span className="pd-counter">
          {index + 1} / {images.length}
        </span>

      </div>

      <div className="pd-thumbnails">

        {images.map((image, position) => (
          <button
            key={image.id}
            aria-label={`View image ${position + 1}`}
            aria-pressed={position === index}
            className={position === index ? "active" : ""}
            onClick={() => selectImage(position)}
          >
            <img
              loading="lazy"
              src={propertyApi.getImageUrl(
                property.id,
                image.id
              )}
              alt=""
            />
          </button>
        ))}

      </div>

    </section>
  );
}


function PropertyRecord({ id }) {

  const [message, setMessage] = useState("");

  const details = usePropertyData(
    useCallback(
      signal => propertyApi.getProperty(id, signal),
      [id]
    )
  );

  const contact = usePropertyData(
    useCallback(
      signal => propertyApi.getContact(id, signal),
      [id]
    )
  );

  const similar = usePropertyData(
    useCallback(
      signal => propertyApi.getSimilarProperties(id, signal),
      [id]
    )
  );

  const property = details.data?.property;

  async function shareProperty() {
    try {
      if (navigator.share) {
        await navigator.share({
          title: property.title,
          url: window.location.href,
        });
      } else {
        await navigator.clipboard.writeText(
          window.location.href
        );
        setMessage("Property link copied.");
      }
    } catch (error) {
      if (error.name !== "AbortError") {
        setMessage(window.location.href);
      }
    }
  }

  if (details.loading) {
    return (
      <main className="ls-property-home">
        <div className="ls-property-container pd-content">
          <div
            className="ls-prop-skeleton"
            role="status"
            aria-label="Loading property"
          />
        </div>
      </main>
    );
  }

  if (details.error || !property) {
    return (
      <main className="ls-property-home">
        <div className="ls-prop-empty">
          <h2>Property unavailable</h2>
          <p>{details.error}</p>
          <button
            className="ls-prop-outline"
            onClick={details.retry}
          >
            Retry
          </button>
          <Link to="/property/listings">
            Browse Properties
          </Link>
        </div>
      </main>
    );
  }

  const features = [
    ["Property Type", property.category?.name],
    ["Bedrooms", property.bedrooms],
    ["Bathrooms", property.bathrooms],
    ["Balconies", property.balconies],
    ["Floor", property.floor_number],
    ["Total Floors", property.total_floors],
    ["Furnishing", furnishingLabel(property.furnishing)],
    ["Area", formatPropertyArea(
      property.area,
      property.area_unit
    )],
    ["Available From", formatPropertyDate(
      property.available_from
    )],
    ["Negotiable", property.negotiable ? "Yes" : "No"],
  ];

  return (
    <main className="ls-property-home">

      <section className="pd-header">
        <div className="ls-property-container">

          <Link to="/property/listings">
            ← Browse Properties
          </Link>

          <h1>{property.title}</h1>

          <p>📍 {propertyLocation(property)}</p>

        </div>
      </section>

      <div className="ls-property-container pd-content">

        <div className="pd-layout">

          <div className="pd-left">

            <Gallery property={property} />

            <section className="pd-panel">

              <h2>Property Overview</h2>

              <div className="pd-features">

                {features.map(([label, value]) => (
                  <div key={label}>
                    <span>{label}</span>
                    <strong>{value ?? "Not specified"}</strong>
                  </div>
                ))}

              </div>

            </section>

            <section className="pd-panel">

              <h2>About This Property</h2>

              <p className="pd-description">
                {property.description}
              </p>

              {property.address && (
                <p>
                  <strong>Address</strong><br />
                  {property.address}
                </p>
              )}

            </section>

            <section className="pd-panel">

              <h2>Facilities & Amenities</h2>

              <div className="pd-amenities">

                {property.amenities?.length ? (
                  property.amenities.map(item => (
                    <span key={item.id}>✓ {item.name}</span>
                  ))
                ) : (
                  <p>No amenities specified.</p>
                )}

              </div>

            </section>

          </div>

          <aside className="pd-sidebar">

            <section className="pd-panel">

              <span className="pc-category">
                {property.purpose === "rent"
                  ? "FOR RENT"
                  : "FOR SALE"}
              </span>

              <h2 className="pd-price">
                {propertyPriceLabel(property)}
              </h2>

              {Number(property.security_deposit) > 0 && (
                <p>
                  Security Deposit:{" "}
                  {formatPropertyPrice(
                    property.security_deposit,
                    false
                  )}
                </p>
              )}

              {Number(property.maintenance_charge) > 0 && (
                <p>
                  Maintenance:{" "}
                  {formatPropertyPrice(
                    property.maintenance_charge,
                    false
                  )}
                </p>
              )}

              <hr />

              <h3>{property.business_name}</h3>

              <p>Property ID: #{property.id}</p>

              {contact.data?.phone_url && (
                <a
                  className="pc-primary"
                  href={contact.data.phone_url}
                >
                  Call Owner
                </a>
              )}

              {contact.data?.whatsapp_url && (
                <a
                  className="pc-primary pd-whatsapp"
                  href={contact.data.whatsapp_url}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  WhatsApp Owner
                </a>
              )}

              {contact.loading && (
                <p>Loading contact options...</p>
              )}

              {contact.error && (
                <button
                  className="pd-secondary"
                  onClick={contact.retry}
                >
                  Retry Contact
                </button>
              )}

              {contact.data &&
                !contact.data.phone_enabled &&
                !contact.data.whatsapp_enabled && (
                  <p>Direct contact is currently unavailable.</p>
                )}

              <button
                className="pd-secondary"
                onClick={shareProperty}
              >
                Share Property
              </button>

              {message && (
                <p role="status">{message}</p>
              )}

            </section>

            <PropertyCustomerActions property={property} />

            <section className="pd-safety">
              <strong>Safety Reminder</strong>
              <p>
                Visit the property and verify ownership
                before making any advance payment.
              </p>
            </section>

          </aside>

        </div>

        {similar.data?.properties?.length > 0 && (

          <section className="ls-prop-section">

            <span className="ls-prop-kicker">
              MORE OPPORTUNITIES
            </span>

            <h2>Similar Properties</h2>

            <div className="ls-prop-card-grid">

              {similar.data.properties.map(item => (
                <PropertyCard
                  key={item.id}
                  property={item}
                />
              ))}

            </div>

          </section>
        )}

      </div>

      <ReportListing />
    </main>
  );
}


export default function PropertyDetails() {

  const { propertyId } = useParams();

  return (
    <PropertyRecord
      key={propertyId}
      id={propertyId}
    />
  );
}
