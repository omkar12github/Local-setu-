
import { useState } from "react";
import "../styles/businessContactSettings.css";

export default function BusinessContactSettings({
  business = null
}) {
  const [whatsappEnabled, setWhatsappEnabled] =
    useState(Boolean(business?.show_public_whatsapp));

  return (
    <section className="ls-contact-settings">

      <div className="ls-contact-intro">
        <span>CONTACT PREFERENCES</span>

        <h3>Help customers reach your business</h3>

        <p>
          Choose which contact details customers can see
          on your public business listing.
        </p>
      </div>

      <div className="ls-contact-options">

        <label className="ls-contact-option">

          <input
            type="checkbox"
            name="show_public_phone"
            defaultChecked={Boolean(
              business?.show_public_phone
            )}
          />

          <span>
            <strong>Enable Call Now</strong>
            <small>
              Display your business phone number publicly.
            </small>
          </span>

        </label>

        <label className="ls-contact-option">

          <input
            type="checkbox"
            name="show_public_whatsapp"
            checked={whatsappEnabled}
            onChange={event =>
              setWhatsappEnabled(event.target.checked)
            }
          />

          <span>
            <strong>Enable WhatsApp enquiries</strong>
            <small>
              Allow customers to contact you on WhatsApp.
            </small>
          </span>

        </label>

        <div className="ls-whatsapp-field">

          <label htmlFor="ls-whatsapp-number">
            WhatsApp Business Number
          </label>

          <div className="ls-phone-input">

            <span>+91</span>

            <input
              id="ls-whatsapp-number"
              type="tel"
              inputMode="numeric"
              name="whatsapp_number"
              maxLength={10}
              pattern="[6-9][0-9]{9}"
              placeholder="10-digit mobile number"
              defaultValue={business?.whatsapp_number || ""}
              required={whatsappEnabled}
            />

          </div>

          <small>
            This can be different from your calling number.
          </small>

        </div>

        <label className="ls-contact-option">

          <input
            type="checkbox"
            name="show_public_address"
            defaultChecked={Boolean(
              business?.show_public_address
            )}
          />

          <span>
            <strong>Enable Google Maps directions</strong>
            <small>
              Publish your business address for navigation.
            </small>
          </span>

        </label>

      </div>

      <div className="ls-contact-privacy">
        Only enable details you are authorized to publish.
        Customers can view enabled contact information
        after business approval.
      </div>

    </section>
  );
}
