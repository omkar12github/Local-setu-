import React, { useEffect, useState } from "react";

import {
  festivalOffersApi,
} from "../../services/festivalOffersApi.js";

import {
  pricingApi,
  pricingError,
  money,
} from "../../services/pricingApi.js";


function formatDate(value) {

  return new Date(value).toLocaleString("en-IN", {
    timeZone: "Asia/Kolkata",
    dateStyle: "medium",
    timeStyle: "short",
  });

}


export default function FestivalOfferEditor({
  offer,
  campaigns,
  plans,
  onClose,
  onSaved,
}) {

  const [form, setForm] = useState({

    campaign: offer?.campaign ?? "",

    plan: offer?.plan ?? "",

    headline: offer?.headline ?? "",

    discount_percentage:
      offer?.discount_percentage ?? 50,

    is_enabled: offer?.is_enabled ?? false,

    show_countdown: offer?.show_countdown ?? true,

    show_registration_banner:
      offer?.show_registration_banner ?? true,

  });

  const [busy, setBusy] = useState(false);

  const [error, setError] = useState("");

  const [preview, setPreview] = useState(null);

  const [previewError, setPreviewError] = useState("");

  const [calculating, setCalculating] = useState(false);


  const campaign = campaigns.find(
    item => item.id === Number(form.campaign)
  );

  const plan = plans.find(
    item => item.id === Number(form.plan)
  );

  const percentage = Number(form.discount_percentage);

  const validPercentage =
    Number.isInteger(percentage) &&
    percentage >= 1 &&
    percentage <= 100;

  const districtMismatch = Boolean(
    plan?.district &&
    campaign?.district &&
    plan.district !== campaign.district
  );


  function update(key, value) {

    if (
      key === "plan" ||
      key === "discount_percentage"
    ) {
      setPreview(null);
      setPreviewError("");
    }

    setForm(previous => ({
      ...previous,
      [key]: value,
    }));

  }


  useEffect(() => {

    setPreview(null);

    setPreviewError("");

    setCalculating(false);

    if (
      !plan ||
      !validPercentage ||
      !plan.allow_festival_discounts ||
      Number(plan.registration_price) <= 0
    ) return;

    const controller = new AbortController();

    setCalculating(true);

    const timer = setTimeout(async () => {

      try {

        const result = await pricingApi.preview(
          plan.id,
          percentage,
          false,
          controller.signal
        );

        if (!controller.signal.aborted) {
          setPreview(result);
        }

      } catch (err) {

        if (!controller.signal.aborted) {
          setPreviewError(pricingError(err));
        }

      } finally {

        if (!controller.signal.aborted) {
          setCalculating(false);
        }

      }

    }, 300);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };

  }, [plan, percentage, validPercentage]);


  async function save(event) {

    event.preventDefault();

    if (busy) return;

    setError("");

    if (!campaign || !plan) {
      setError("Select a festival and business plan.");
      return;
    }

    if (!form.headline.trim()) {
      setError("Enter an offer headline.");
      return;
    }

    if (!validPercentage) {
      setError("Enter a whole percentage from 1 to 100.");
      return;
    }

    if (form.is_enabled) {

      if (!plan.is_active) {
        setError("Activate the business plan first.");
        return;
      }

      if (!plan.allow_festival_discounts) {
        setError("Enable festival discounts in this plan.");
        return;
      }

      if (districtMismatch) {
        setError("Festival and plan districts do not match.");
        return;
      }

      if (Number(plan.registration_price) <= 0) {
        setError("Select a plan with a registration price.");
        return;
      }

      if (Date.parse(campaign.ends_at) <= Date.now()) {
        setError("This festival campaign has expired.");
        return;
      }

      if (!preview || calculating) {
        setError("Wait for a valid price preview.");
        return;
      }

      if (!window.confirm(
        "Enable this offer at " +
        money(preview.final_price) +
        " under the festival schedule?"
      )) return;

    }

    const body = {

      campaign: Number(form.campaign),

      plan: Number(form.plan),

      headline: form.headline.trim(),

      discount_percentage: percentage,

      is_enabled: form.is_enabled,

      show_countdown: form.show_countdown,

      show_registration_banner:
        form.show_registration_banner,

    };

    setBusy(true);

    try {

      if (offer) {

        await festivalOffersApi.update(offer, body);

      } else {

        await festivalOffersApi.create(body);

      }

      onSaved(
        offer
          ? "Festival offer updated."
          : "Festival offer created."
      );

    } catch (err) {

      setError(pricingError(err));

    } finally {

      setBusy(false);

    }

  }


  return (

    <div className="fo-editor">

      <form className="fo-panel" onSubmit={save}>

        <h3>
          {offer ? "Edit festival offer" : "Create festival offer"}
        </h3>

        <fieldset disabled={busy}>

          <label className="fo-field">

            <span>Select festival campaign</span>

            <select
              required
              value={form.campaign}
              onChange={event =>
                update("campaign", event.target.value)
              }
            >

              <option value="">Choose festival</option>

              {campaigns.map(item => (

                <option key={item.id} value={item.id}>

                  {item.name} - {item.campaign_status}

                </option>

              ))}

            </select>

          </label>

          <label className="fo-field">

            <span>Select business plan</span>

            <select
              required
              value={form.plan}
              onChange={event =>
                update("plan", event.target.value)
              }
            >

              <option value="">Choose plan</option>

              {plans.map(item => (

                <option key={item.id} value={item.id}>

                  {item.name} - {money(item.registration_price)}
                  {!item.is_active ? " (Inactive)" : ""}
                  {!item.allow_festival_discounts
                    ? " (Discount disabled)"
                    : ""}

                </option>

              ))}

            </select>

          </label>

          <label className="fo-field">

            <span>Offer headline</span>

            <input
              required
              maxLength={150}
              value={form.headline}
              placeholder="Diwali Mega Business Offer"
              onChange={event =>
                update("headline", event.target.value)
              }
            />

          </label>

          <label className="fo-field">

            <span>Discount percentage</span>

            <input
              type="number"
              min="1"
              max="100"
              step="1"
              required
              value={form.discount_percentage}
              onChange={event =>
                update(
                  "discount_percentage",
                  event.target.value
                )
              }
            />

          </label>

          <div className="fo-quick">

            {[10, 20, 25, 30, 50, 70, 90, 100].map(value => (

              <button
                type="button"
                key={value}
                className={
                  percentage === value
                    ? "fo-selected"
                    : ""
                }
                aria-pressed={percentage === value}
                onClick={() =>
                  update("discount_percentage", value)
                }
              >

                {value}%

              </button>

            ))}

          </div>

          {campaign && (

            <div className="fo-schedule">

              <strong>Festival schedule</strong>

              <p>
                Starts: {formatDate(campaign.starts_at)} IST
              </p>

              <p>
                Expires: {formatDate(campaign.ends_at)} IST
              </p>

              <p>
                District: {
                  campaign.district ||
                  plan?.district ||
                  "All Jharkhand"
                }
              </p>

              <p>
                Category: {
                  plan?.category_name ||
                  "All categories"
                }
              </p>

              {!campaign.is_published && (

                <p>
                  Publish the festival campaign to make
                  eligible offers visible.
                </p>

              )}

            </div>

          )}

          {districtMismatch && (

            <div className="fo-error">

              Selected festival and plan target
              different districts.

            </div>

          )}

          {plan && !plan.allow_festival_discounts && (

            <div className="fo-error">

              Festival discounts are disabled for this plan.
              Enable them under Business Plans.

            </div>

          )}

          <div className="fo-switches">

            {[
              ["show_countdown", "Show countdown timer"],
              ["show_registration_banner", "Show registration banner"],
              ["is_enabled", "Enable festival offer"],
            ].map(([key, label]) => (

              <label key={key} className="fo-switch">

                <span>{label}</span>

                <input
                  type="checkbox"
                  checked={form[key]}
                  onChange={event =>
                    update(key, event.target.checked)
                  }
                />

              </label>

            ))}

          </div>

          {error && (

            <div className="fo-error" role="alert">
              {error}
            </div>

          )}

          <div className="fo-actions">

            <button type="button" onClick={onClose}>
              Cancel
            </button>

            <button
              type="submit"
              className="fo-primary"
            >

              {busy
                ? "Saving..."
                : form.is_enabled
                  ? "Save enabled offer"
                  : "Save disabled offer"}

            </button>

          </div>

        </fieldset>

      </form>

      <aside className="fo-preview">

        <span className="fo-preview-label">
          FESTIVAL OFFER PREVIEW
        </span>

        <h2>
          {form.headline || "Your festival offer"}
        </h2>

        <div className="fo-percent">

          {validPercentage ? percentage : "--"}% OFF

        </div>

        <h3>
          {plan?.name || "Select a business plan"}
        </h3>

        {calculating && (
          <p role="status">Calculating discount...</p>
        )}

        {previewError && (
          <p role="alert">{previewError}</p>
        )}

        {preview && (

          <>

            <del>{money(preview.original_price)}</del>

            <strong className="fo-final-price">

              {Number(preview.final_price) === 0
                ? "FREE"
                : money(preview.final_price)}

            </strong>

            <div className="fo-savings">

              Save {money(preview.discount_amount)}

            </div>

          </>

        )}

        {campaign && form.show_countdown && (

          <div className="fo-expiry">

            Offer ends
            <br />
            {formatDate(campaign.ends_at)} IST

          </div>

        )}

        <div className="fo-preview-cta">

          List Your Business &rarr;

        </div>

        <p>
          Registration offer preview. Payment collection
          remains disabled.
        </p>

      </aside>

    </div>

  );
}
