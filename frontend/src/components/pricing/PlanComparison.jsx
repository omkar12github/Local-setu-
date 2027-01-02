import { currentOffer } from "../../services/offerClock.mjs";
import React from "react";

import {
  money,
  cycleLabel,
} from "../../services/pricingApi.js";


const rows = [
  ["Original registration price", p =>
    money(p.registration_price)
  ],
  ["Festival discount", p =>
    currentOffer(p)
      ? p.offer.percentage + "%"
      : "-"
  ],
  ["Current registration price", p =>
    money(
      currentOffer(p)
        ? p.offer.final_price
        : p.registration_price
    )
  ],
  ["Validity", p => cycleLabel(p.billing_cycle)],
  ["Renewal price", p =>
    p.billing_cycle === "lifetime"
      ? "Not required"
      : money(p.renewal_price)
  ],
  ["Free trial", p =>
    p.trial_days ? p.trial_days + " days" : "-"
  ],
  ["Business images", p => p.max_images],
  ["Priority listing", p => p.priority_listing],
  ["Featured placement", p => p.featured_listing],
  ["Premium badge", p => p.premium_badge],
  ["Homepage visibility", p => p.homepage_visibility],
  ["Festival discounts", p => p.allow_festival_discounts],
  ["Coupon eligibility", p => p.allow_coupon_codes],
  ["Business analytics", p => p.analytics_level],
];


function display(value) {

  if (value === true) {
    return (
      <span className="pp-yes" aria-label="Included">
        &#10003;
      </span>
    );
  }

  if (value === false) {
    return (
      <span className="pp-no" aria-label="Not included">
        &mdash;
      </span>
    );
  }

  return value;
}


export default function PlanComparison({ plans }) {

  if (plans.length < 2) return null;

  return (

    <section className="pp-comparison">

      <h2>Compare business plans</h2>

      <p>Choose the features that suit your business.</p>

      <div
        className="pp-table-scroll"
        tabIndex={0}
        role="region"
        aria-label="Business plan comparison"
      >

        <table>

          <thead>

            <tr>

              <th scope="col">Features</th>

              {plans.map(plan => (

                <th key={plan.code} scope="col">
                  {plan.name}
                </th>

              ))}

            </tr>

          </thead>

          <tbody>

            {rows.map(([label, getValue]) => (

              <tr key={label}>

                <th scope="row">{label}</th>

                {plans.map(plan => (

                  <td key={plan.code}>
                    {display(getValue(plan))}
                  </td>

                ))}

              </tr>

            ))}

          </tbody>

        </table>

      </div>

    </section>

  );
}
