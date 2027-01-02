import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import { cycleLabel } from "../../services/pricingApi.js";

import {
  registrationQuote,
  selectionFromQuote,
  verifySelection,
  registrationPayload,
  registrationCountdown,
  formatRegistrationPrice,
} from "../../services/registrationQuote.mjs";

import useFestivalPlans from "../../hooks/useFestivalPlans.js";

import "../../styles/pricing/publicPricing.css";
import "../../styles/pricing/registrationOffers.css";

const money = formatRegistrationPrice;

function PriceCard({ plan, quote, active, onSelect, now }) {

  const remaining = quote.showCountdown
    ? registrationCountdown(quote.expiresAt, now)
    : null;

  return (
    <label
      className={
        "rgo-card" +
        (active ? " rgo-selected" : "") +
        (quote.discounted ? " rgo-festival" : "")
      }
    >
      <div className="rgo-row">

        <input
          type="radio"
          name="registration_choice"
          value={plan.code}
          checked={active}
          onChange={onSelect}
        />

        <div className="rgo-title">
          <strong>{plan.name}</strong>

          <small>
            {cycleLabel(plan.billing_cycle)}
          </small>
        </div>

        {plan.is_recommended && (
          <span className="rgo-recommended">
            Recommended
          </span>
        )}

      </div>

      {quote.discounted && (
        <div className="rgo-offer">

          <span className="rgo-discount">
            {quote.percentage}% OFF
          </span>

          <strong>{quote.headline}</strong>

          <small>{quote.festival}</small>

        </div>
      )}

      <div className="rgo-price">

        {quote.discounted && (
          <del>{money(quote.originalPrice)}</del>
        )}

        <strong>
          {quote.finalPrice === 0
            ? "FREE"
            : money(quote.finalPrice)}
        </strong>

      </div>

      {quote.discounted && (
        <div className="rgo-savings">
          You save {money(quote.savings)}
        </div>
      )}

      {remaining && (
        <div className="rgo-countdown" role="timer" aria-live="off">
          <span>Offer ends in</span>
          <b>{remaining}</b>
        </div>
      )}

      {Number(plan.renewal_price) > 0 && (
        <small className="rgo-renewal">
          Renewal: {money(Number(plan.renewal_price))}
          {" / "}{cycleLabel(plan.billing_cycle)}
        </small>
      )}

      {Number(plan.trial_days) > 0 && (
        <small className="rgo-renewal">
          {plan.trial_days} trial days
        </small>
      )}

    </label>
  );
}


export default function RegistrationPlans({
  district,
  category,
  requestedCode,
  requestedVersion,
  requestedOfferVersion,
}) {

  const [revision, setRevision] = useState(0);
  const [now, setNow] = useState(Date.now);

  const scope = JSON.stringify([district, category]);

  const [choice, setChoice] = useState(() => ({
    scope,
    selection: requestedCode
      ? {
          code: requestedCode,
          planVersion: requestedVersion,
          offerVersion: requestedOfferVersion || "",
        }
      : null,
  }));

  const {
    plans = [],
    loading,
    error,
  } = useFestivalPlans(
    district || "",
    category || "",
    revision
  );

  useEffect(() => {

    const timer = setInterval(() => {
      setNow(Date.now());
    }, 1000);

    const refreshTime = () => setNow(Date.now());

    document.addEventListener(
      "visibilitychange",
      refreshTime
    );

    return () => {
      clearInterval(timer);
      document.removeEventListener(
        "visibilitychange",
        refreshTime
      );
    };

  }, []);

  const changedScope =
    Boolean(choice.selection) &&
    choice.scope !== scope;

  const verification = verifySelection(
    plans,
    choice.selection,
    now
  );

  const blocked = Boolean(
    choice.selection &&
    (
      changedScope ||
      loading ||
      error ||
      !verification.valid
    )
  );

  const payload = blocked
    ? {}
    : registrationPayload(verification);

  const selectedQuote = blocked
    ? null
    : verification.quote;

  const options = plans
    .map(plan => ({
      plan,
      quote: registrationQuote(plan, now),
    }))
    .filter(item => item.quote);

  function select(quote) {
    setChoice({
      scope,
      selection: selectionFromQuote(quote),
    });
  }

  return (
    <section
      className="rp-section rgo-section"
      aria-label="Business registration plans"
    >

      <div className="rp-heading">

        <div>
          <h3>Choose your business plan</h3>
          <p>Optional during registration</p>
        </div>

        <Link
          to="/business-plans"
          target="_blank"
          rel="noopener noreferrer"
        >
          Compare plans
        </Link>

      </div>

      <input
        type="hidden"
        name="plan_loading"
        value={blocked ? "yes" : "no"}
      />

      {Object.entries(payload).map(([name, value]) => (
        <input
          key={name}
          type="hidden"
          name={name}
          value={value}
        />
      ))}

      {loading && (
        <p className="rgo-info" role="status">
          Checking available plans and offers...
        </p>
      )}

      {error && (
        <p className="rgo-warning" role="alert">
          Pricing is temporarily unavailable.
          Refresh or continue without a plan.
        </p>
      )}

      {!loading && !error && blocked && (
        <p className="rgo-warning" role="alert">
          {changedScope
            ? "Your district or category changed. Please confirm your plan again."
            : verification.message}
        </p>
      )}

      <div className="rgo-grid">

        <label
          className={
            "rgo-card rgo-basic" +
            (!choice.selection ? " rgo-selected" : "")
          }
        >

          <div className="rgo-row">

            <input
              type="radio"
              name="registration_choice"
              value=""
              checked={!choice.selection}
              onChange={() => select(null)}
            />

            <div className="rgo-title">
              <strong>Continue without a plan</strong>
              <small>Standard business registration</small>
            </div>

          </div>

          <p>
            Submit your business for administrator approval.
          </p>

        </label>

        {!loading && !error && options.map(({plan, quote}) => (

          <PriceCard
            key={plan.code}
            plan={plan}
            quote={quote}
            now={now}
            active={
              !blocked &&
              choice.selection?.code === plan.code
            }
            onSelect={() => select(quote)}
          />

        ))}

      </div>

      {!loading && !error && options.length === 0 && (
        <p className="rgo-info">
          No pricing plans are currently available
          for this selection.
        </p>
      )}

      {selectedQuote && (
        <div className="rgo-summary">

          <h4>Registration summary</h4>

          <div>
            <span>Selected plan</span>
            <strong>{selectedQuote.name}</strong>
          </div>

          <div>
            <span>Original price</span>
            <strong>
              {money(selectedQuote.originalPrice)}
            </strong>
          </div>

          {selectedQuote.discounted && (
            <div className="rgo-summary-saving">
              <span>
                Festival discount ({selectedQuote.percentage}%)
              </span>
              <strong>
                -{money(selectedQuote.savings)}
              </strong>
            </div>
          )}

          <div className="rgo-total">
            <span>Registration price</span>
            <strong>
              {money(selectedQuote.finalPrice)}
            </strong>
          </div>

          <div>
            <span>Amount payable now</span>
            <strong>{money(0)}</strong>
          </div>

        </div>
      )}

      <p className="rgo-info">
        Plan selection records your interest.
        No payment is collected at this stage.
        Business listings require administrator approval.
      </p>

      <button
        type="button"
        className="rgo-refresh"
        disabled={loading}
        onClick={() => setRevision(value => value + 1)}
      >
        {loading ? "Refreshing..." : "Refresh plans and offers"}
      </button>

    </section>
  );
}
