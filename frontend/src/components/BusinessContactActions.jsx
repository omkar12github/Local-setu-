import { useState } from "react";
import "../styles/businessContactActions.css";

function validNumber(number) {
  const value = String(number || "").trim();
  return /^[6-9][0-9]{9}$/.test(value) ? value : "";
}

function Icon({ type }) {
  const paths = {
    phone: (
      <path d="M22 16.92v3a2 2 0 0 1-2.18 2A19.79 19.79 0 0 1 2.1 4.18 2 2 0 0 1 4.09 2h3a2 2 0 0 1 2 1.72c.12.96.35 1.9.69 2.81a2 2 0 0 1-.45 2.11L8.06 9.91a16 16 0 0 0 6.03 6.03l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.57 2.81.69A2 2 0 0 1 22 16.92z"/>
    ),
    chat: (
      <>
        <path d="M21 11.5a9 9 0 0 1-9 9 9 9 0 0 1-4-.94L3 21l1.45-5A9 9 0 1 1 21 11.5z"/>
        <path d="M8 10h8M8 14h5"/>
      </>
    ),
    map: (
      <>
        <path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0z"/>
        <circle cx="12" cy="10" r="2.5"/>
      </>
    ),
    share: (
      <>
        <circle cx="18" cy="5" r="3"/>
        <circle cx="6" cy="12" r="3"/>
        <circle cx="18" cy="19" r="3"/>
        <path d="M8.6 10.5l6.8-4M8.6 13.5l6.8 4"/>
      </>
    )
  };

  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {paths[type]}
    </svg>
  );
}

export default function BusinessContactActions({ business, showDetails = false }) {
  const [message, setMessage] = useState("");
  const [manualLink, setManualLink] = useState("");

  const phone = validNumber(business.contact_phone);
  const whatsapp = validNumber(business.contact_whatsapp);

  const address = String(
    business.contact_address || ""
  ).trim();

  const demoAddress = address.startsWith("DEMO ONLY - ");

  const name = business.name || business.business_name;

  const fullAddress = [
    name,
    address,
    business.location || business.town,
    business.district,
    "Jharkhand",
    "India"
  ].filter(Boolean).join(", ");

  const directions =
    "https://www.google.com/maps/dir/?api=1&destination=" +
    encodeURIComponent(fullAddress);

  const enquiry =
    `Johar! I found ${name} on LocalSetu. ` +
    "I would like to know more about your products or services.";

  const whatsappUrl =
    `https://wa.me/91${whatsapp}?text=` +
    encodeURIComponent(enquiry);

  async function shareBusiness() {
    setMessage("");
    setManualLink("");

    const url = new URL(
      `/business/${encodeURIComponent(business.id)}`,
      window.location.origin
    ).href;

    if (navigator.share) {
      try {
        await navigator.share({
          title: name,
          text: `Discover ${name} on LocalSetu`,
          url
        });

        return;
      } catch (error) {
        if (error.name === "AbortError") return;
      }
    }

    try {
      await navigator.clipboard.writeText(url);
      setMessage("Business link copied!");
    } catch {
      setManualLink(url);
      setMessage("Copy the business link below.");
    }
  }

  return (
    <div className="ls-business-contact">

      {showDetails && (address || phone || whatsapp) && (
        <dl className="ls-contact-details">

          {demoAddress ? (
            <>
              <div>
                <dt>Demo contact number</dt>
                <dd>00000 00000 (Demo only)</dd>
              </div>

              <div>
                <dt>Demo email</dt>
                <dd>contact-{business.id}@example.invalid</dd>
              </div>
            </>
          ) : (
            <>
              {phone && (
                <div>
                  <dt>Contact number</dt>
                  <dd>+91 {phone}</dd>
                </div>
              )}

              {whatsapp && (
                <div>
                  <dt>WhatsApp</dt>
                  <dd>+91 {whatsapp}</dd>
                </div>
              )}
            </>
          )}

          {address && (
            <div className="ls-full-address">
              <dt>Full business address</dt>
              <dd>{address}</dd>
            </div>
          )}

        </dl>
      )}

      <div className="ls-contact-buttons">

        {phone && !demoAddress && (
          <a
            className="ls-quick-action ls-action-call"
            href={`tel:+91${phone}`}
            aria-label={`Call ${name}`}
          >
            <Icon type="phone" />
            Call Now
          </a>
        )}

        {whatsapp && !demoAddress && (
          <a
            className="ls-quick-action ls-action-whatsapp"
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`Contact ${name} on WhatsApp`}
          >
            <Icon type="chat" />
            WhatsApp
          </a>
        )}

        {address && !demoAddress && (
          <a
            className="ls-quick-action ls-action-directions"
            href={directions}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`Get directions to ${name}`}
          >
            <Icon type="map" />
            Directions
          </a>
        )}

        <button
          type="button"
          className="ls-quick-action ls-action-share"
          onClick={shareBusiness}
          aria-label={`Share ${name}`}
        >
          <Icon type="share" />
          Share
        </button>

      </div>

      {message && (
        <p className="ls-share-message" role="status">
          {message}
        </p>
      )}

      {manualLink && (
        <input
          className="ls-share-link"
          value={manualLink}
          readOnly
          aria-label="Business link"
          onFocus={event => event.target.select()}
        />
      )}

    </div>
  );
}
