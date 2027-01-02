import React from "react";

import { Link } from "react-router-dom";

import OfferCountdown from "./OfferCountdown.jsx";

import useFestivalPlans from "../../hooks/useFestivalPlans.js";

import { artworks } from "../../services/festivalThemes.mjs";

import {
  bestOffer,
  currentOffer,
} from "../../services/offerClock.mjs";

import {
  planRegistrationUrl,
} from "../../services/publicPricing.js";

import { money } from "../../services/pricingApi.js";

import "../../styles/pricing/festivalMegaOffer.css";


export function MegaOfferBanner({
  plans,
  district = "",
  category = "",
  placement = "home",
}) {

  const plan = bestOffer(plans);

  if (!plan) return null;

  const offer = currentOffer(plan);

  if (!offer) return null;

  const art = artworks[offer.theme] || artworks.classic;

  const registration = planRegistrationUrl(
    plan,
    district,
    category
  );

  return (

    <section
      className={"mo-banner mo-" + placement}
      aria-label="Festival business registration offer"
      style={{
        "--mo-first": art[1],
        "--mo-second": art[2],
      }}
    >

      <div className="mo-decoration" aria-hidden="true">

        {Array.from({ length: 10 }, (_, index) => (

          <span
            key={index}
            style={{ "--mo-index": index }}
          >
            &#10022;
          </span>

        ))}

      </div>

      <div className="mo-content">

        <div className="mo-label">

          <span aria-hidden="true">
            {art[0]}
          </span>

          FESTIVAL MEGA OFFER

        </div>

        <h2>{offer.headline}</h2>

        <p className="mo-festival">
          {offer.festival}
        </p>

        <div className="mo-discount">

          <span>FLAT</span>

          <strong>{offer.percentage}%</strong>

          <span>OFF</span>

        </div>

        <p className="mo-plan-name">

          {plan.name} Business Registration

        </p>

        <div className="mo-prices">

          <del>{money(offer.original_price)}</del>

          <strong>

            {Number(offer.final_price) === 0
              ? "FREE"
              : money(offer.final_price)}

          </strong>

        </div>

        <div className="mo-saving">

          You save {money(offer.savings)}

        </div>

      </div>

      <div className="mo-action-panel">

        <div className="mo-art" aria-hidden="true">
          {art[0]}
        </div>

        {offer.show_countdown && (

          <OfferCountdown
            expiry={offer.localExpiry}
          />

        )}

        <div className="mo-location">

          {offer.district || "All Jharkhand"}

          {plan.category_name &&
            " | " + plan.category_name}

        </div>

        {placement === "entry" ? (

          <Link
            to={registration}
            className="mo-claim"
            onClick={event => {

              if (!currentOffer(plan)) {
                event.preventDefault();
                return;
              }

              window.requestAnimationFrame(() => {
                document.querySelector(".be-tabs")
                  ?.scrollIntoView({
                    block: "center",
                    behavior: "auto",
                  });
              });

            }}
          >

            Select Offer &rarr;

          </Link>

        ) : (

          <Link
            to={registration}
            className="mo-claim"
            onClick={event => {

              if (!currentOffer(plan)) {
                event.preventDefault();
              }

            }}
          >

            Claim Offer Now &rarr;

          </Link>

        )}

        <small>

          New registration offer. Selection records
          your interest. No payment is collected.

        </small>

      </div>

    </section>

  );
}


export default function FestivalMegaOffer({
  district = "",
  category = "",
  placement = "home",
}) {

  const { plans } = useFestivalPlans(
    district,
    category
  );

  return (

    <MegaOfferBanner
      plans={plans}
      district={district}
      category={category}
      placement={placement}
    />

  );

}
