import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import {
  getOfferStatus,
  formatOfferDate
} from "./offerTimer.mjs";

import "../../styles/premiumShoppingOffers.css";

function OfferCard({ offer, now }) {

  const [message, setMessage] = useState("");
  const [manualLink, setManualLink] = useState("");

  const status = getOfferStatus(offer, now);

  const shopPath = `/shopping/shops/${offer.shop_id}`;

  const canShare =
    status.type === "active" ||
    status.type === "urgent";

  async function shareOffer() {

    setMessage("");
    setManualLink("");

    const url = new URL(
      `${shopPath}#store-offers`,
      window.location.origin
    ).href;

    const text = `${offer.title} at ${offer.shop_name}. ` +
      `Valid until ${formatOfferDate(offer.ends_at)} IST.`;

    if (navigator.share) {
      try {
        await navigator.share({
          title: offer.title,
          text,
          url
        });

        return;
      } catch (error) {
        if (error.name === "AbortError") return;
      }
    }

    try {
      await navigator.clipboard.writeText(
        `${text}\n${url}`
      );

      setMessage("Offer details copied!");
    } catch {
      setManualLink(`${text} ${url}`);
      setMessage("Copy the offer details below.");
    }
  }

  return (
    <article
      className={`ls-deal-card ls-deal-${status.type}`}
    >

      <div className="ls-deal-banner">

        <div className="ls-deal-pattern" />

        <div className="ls-deal-banner-top">

          <span className="ls-deal-label">
            LOCALSETU OFFERS
          </span>

          <span className="ls-deal-status">
            {status.label}
          </span>

        </div>

        <div className="ls-deal-art" aria-hidden="true">
          <span>%</span>
        </div>

        <h3>{offer.title}</h3>

        <Link
          className="ls-deal-shop"
          to={shopPath}
        >
          {offer.shop_name} &#8594;
        </Link>

      </div>

      <div className="ls-deal-content">

        <p className="ls-deal-description">
          {offer.description}
        </p>

        {status.countdown && (
          <div className="ls-deal-clock">

            <div>
              <span>TIME REMAINING</span>

              <strong>
                {status.countdown}
              </strong>
            </div>

            <svg
              width="31"
              height="31"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.7"
              strokeLinecap="round"
              aria-hidden="true"
            >
              <circle cx="12" cy="12" r="9"/>
              <path d="M12 6v6l4 2"/>
            </svg>

          </div>
        )}

        <div className="ls-deal-validity">

          {status.type === "upcoming" ? (
            <>
              Starts {formatOfferDate(offer.starts_at)} IST
            </>
          ) : status.type === "expired" ? (
            <>
              Expired {formatOfferDate(offer.ends_at)} IST
            </>
          ) : status.type === "unknown" ? (
            "Contact the retailer for validity."
          ) : (
            <>
              Valid until {formatOfferDate(offer.ends_at)} IST
            </>
          )}

        </div>

        {offer.terms_and_conditions && (
          <details className="ls-deal-terms">

            <summary>Terms and conditions</summary>

            <p>{offer.terms_and_conditions}</p>

          </details>
        )}

        <div className="ls-deal-actions">

          <Link
            className="ls-deal-visit"
            to={shopPath}
          >
            Visit Shop
            <span aria-hidden="true">&#8594;</span>
          </Link>

          {canShare && (
            <button
              type="button"
              className="ls-deal-share"
              onClick={shareOffer}
              aria-label={`Share ${offer.title}`}
            >
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                aria-hidden="true"
              >
                <circle cx="18" cy="5" r="3"/>
                <circle cx="6" cy="12" r="3"/>
                <circle cx="18" cy="19" r="3"/>
                <path d="M8.6 10.5l6.8-4M8.6 13.5l6.8 4"/>
              </svg>
              Share
            </button>
          )}

        </div>

        {message && canShare && (
          <p role="status" className="ls-deal-message">
            {message}
          </p>
        )}

        {manualLink && canShare && (
          <textarea
            value={manualLink}
            readOnly
            aria-label="Offer sharing details"
            className="ls-deal-copy"
            onFocus={event => event.target.select()}
          />
        )}

      </div>

    </article>
  );
}

export default function ShopOffers({
  offers = []
}) {

  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {

    if (!offers.length) return;

    const update = () => setNow(Date.now());

    const timer = window.setInterval(update, 1000);

    function refresh() {
      if (!document.hidden) update();
    }

    document.addEventListener("visibilitychange", refresh);

    return () => {
      window.clearInterval(timer);
      document.removeEventListener(
        "visibilitychange",
        refresh
      );
    };

  }, [offers.length]);

  return (
    <div className="ls-shop-offer-grid ls-premium-deals">

      {offers.map(offer => (
        <OfferCard
          key={offer.id}
          offer={offer}
          now={now}
        />
      ))}

    </div>
  );
}
