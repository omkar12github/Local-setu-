import React from "react";

import {
  formatRegistrationPrice,
} from "../../services/registrationQuote.mjs";

import "../../styles/pricing/adminRegistrationPrice.css";


function amount(value) {

  if (
    value === null ||
    value === undefined ||
    value === "" ||
    !Number.isFinite(Number(value))
  ) {
    return "Unavailable";
  }

  return formatRegistrationPrice(Number(value));
}


function dateLabel(value) {

  if (!value) return "Unavailable";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Unavailable";
  }

  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
    timeZone: "Asia/Kolkata",
  }).format(date) + " IST";
}


export default function AdminRegistrationPrice({
  business,
}) {

  const pricing = business?.registration_pricing;

  const offer = pricing?.offer;

  if (!pricing) {
    return (
      <section className="arp-panel">

        <h3>Registration pricing</h3>

        <p className="arp-empty">
          No registration plan was recorded for this business.
        </p>

        <p className="arp-date">
          Registered {dateLabel(business?.created_at)}
        </p>

      </section>
    );
  }

  const finalPrice = offer
    ? offer.final_price
    : pricing.original_price;

  return (
    <section className="arp-panel">

      <div className="arp-header">

        <div>
          <span className="arp-eyebrow">
            REGISTRATION HISTORY
          </span>

          <h3>{pricing.plan_name}</h3>
        </div>

        {offer ? (
          <span className="arp-discount">
            {offer.percentage}% OFF
          </span>
        ) : (
          <span className="arp-standard">
            Standard price
          </span>
        )}

      </div>

      {offer && (
        <div className="arp-festival">

          <span>Festival offer</span>

          <strong>
            {offer.headline || "Registration discount"}
          </strong>

          <small>{offer.festival}</small>

        </div>
      )}

      <div className="arp-grid">

        <div className="arp-item">
          <span>Business owner</span>
          <strong>{business.owner_name}</strong>
        </div>

        <div className="arp-item">
          <span>Business name</span>
          <strong>{business.business_name}</strong>
        </div>

        <div className="arp-item">
          <span>Original registration price</span>
          <strong>{amount(pricing.original_price)}</strong>
        </div>

        <div className="arp-item arp-saving">
          <span>Total savings</span>
          <strong>{amount(offer ? offer.savings : 0)}</strong>
        </div>

        <div className="arp-item">
          <span>Business registration date</span>
          <strong>{dateLabel(business.created_at)}</strong>
        </div>

        <div className="arp-item">
          <span>Plan selection date</span>
          <strong>{dateLabel(pricing.selected_at)}</strong>
        </div>

      </div>

      <div className="arp-total">

        <span>Final registration price</span>

        <strong>{amount(finalPrice)}</strong>

      </div>

      <div className="arp-notice">
        This is the price recorded at registration.
        Plan selection does not confirm payment or activate
        premium benefits.
      </div>

    </section>
  );
}
