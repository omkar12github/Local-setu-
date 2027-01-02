import { currentOffer } from "../../services/offerClock.mjs";
import React from "react";

import { Link } from "react-router-dom";

import {
  money,
  cycleLabel,
} from "../../services/pricingApi.js";

import {
  planRegistrationUrl,
} from "../../services/publicPricing.js";


export function planBenefits(plan) {

  const benefits = [
    "Local business listing",
    "Business profile",
    `${plan.max_images} business images`,
  ];

  if (plan.priority_listing) {
    benefits.push("Priority search visibility");
  }

  if (plan.featured_listing) {
    benefits.push("Featured business placement");
  }

  if (plan.premium_badge) {
    benefits.push("Premium business badge");
  }

  if (plan.homepage_visibility) {
    benefits.push("Homepage visibility");
  }

  if (plan.allow_festival_discounts) {
    benefits.push("Eligible for festival offers");
  }

  if (plan.allow_coupon_codes) {
    benefits.push("Coupon eligibility");
  }

  if (plan.analytics_level === "advanced") {
    benefits.push("Advanced business analytics");
  }

  if (plan.analytics_level === "basic") {
    benefits.push("Basic business analytics");
  }

  return benefits;
}


export default function PricingCards({
  plans,
  district,
  category,
}) {

  return (

    <div className="pp-grid">

      {plans.map(plan => (

        <article
          key={plan.code}
          className={
            "pp-card" +
            (plan.is_recommended
              ? " pp-recommended"
              : "")
          }
        >

          <div className="pp-card-header">

            {plan.is_recommended && (

              <span className="pp-recommended-label">
                &#9733; Recommended
              </span>

            )}

            <h2>{plan.name}</h2>

            {plan.highlight_text && (

              <span className="pp-highlight">
                {plan.highlight_text}
              </span>

            )}

            <p>{plan.description}</p>

          </div>

          {currentOffer(plan) && (

            <div className="mo-card-offer">

              <strong>
                {plan.offer.percentage}% OFF
              </strong>

              <del>
                {money(plan.offer.original_price)}
              </del>

              <span>
                Save {money(plan.offer.savings)}
              </span>

            </div>

          )}

          <div className="pp-price-block">

            <strong>

              {currentOffer(plan)
                ? Number(plan.offer.final_price) === 0
                  ? "FREE"
                  : money(plan.offer.final_price)
                : plan.is_free
                  ? "Free"
                  : money(plan.registration_price)}

            </strong>

            <span>
              {cycleLabel(plan.billing_cycle)}
            </span>

          </div>

          {plan.billing_cycle !== "lifetime" && (

            <p className="pp-renewal">

              Renewal {money(plan.renewal_price)}

            </p>

          )}

          {plan.trial_days > 0 && (

            <div className="pp-trial">

              {plan.trial_days} days free trial

            </div>

          )}

          <div className="pp-scope">

            <span>
              {plan.district || "All Jharkhand"}
            </span>

            <span>
              {plan.category_name || "All categories"}
            </span>

          </div>

          <ul className="pp-benefits">

            {planBenefits(plan).map(feature => (

              <li key={feature}>

                <span aria-hidden="true">
                  &#10003;
                </span>

                {feature}

              </li>

            ))}

          </ul>

          <Link
            className="pp-select"
            to={planRegistrationUrl(
              plan,
              district,
              category
            )}
          >

            {currentOffer(plan)
              ? "Claim Offer"
              : "Select " + plan.name} &rarr;

          </Link>

        </article>

      ))}

    </div>

  );
}
