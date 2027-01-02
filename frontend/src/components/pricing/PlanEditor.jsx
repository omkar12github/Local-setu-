import React, { useState } from "react";

import {
  pricingApi,
  pricingError,
  money,
  cycleLabel,
} from "../../services/pricingApi.js";

const features = [
  ["priority_listing", "Priority search listing"],
  ["featured_listing", "Featured business listing"],
  ["premium_badge", "Premium business badge"],
  ["homepage_visibility", "Homepage visibility"],
  ["allow_festival_discounts", "Festival discounts"],
  ["allow_coupon_codes", "Coupon codes"],
  ["is_recommended", "Recommended plan"],
  ["is_active", "Activate plan"],
];

const defaults = {
  name: "",
  code: "",
  description: "",
  registration_price: "0.00",
  renewal_price: "0.00",
  billing_cycle: "yearly",
  trial_days: 0,
  district: "",
  category: "",
  analytics_level: "basic",
  max_images: 5,
  display_order: 10,
  highlight_text: "",
  priority_listing: false,
  featured_listing: false,
  premium_badge: false,
  homepage_visibility: false,
  allow_festival_discounts: false,
  allow_coupon_codes: false,
  is_recommended: false,
  is_active: false,
};

export default function PlanEditor({
  plan,
  options,
  onClose,
  onSaved,
}) {

  const [form, setForm] = useState(() => {

    const record = { ...defaults };

    if (plan) {
      for (const key of Object.keys(defaults)) {
        record[key] = plan[key] ?? defaults[key];
      }
    }

    return record;
  });

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  function update(key, value) {

    setForm(previous => ({
      ...previous,
      [key]: value,
      ...(key === "billing_cycle" && value === "lifetime"
        ? { renewal_price: "0.00" }
        : {}),
    }));
  }

  async function save(event) {

    event.preventDefault();

    if (busy) return;

    const body = {
      ...form,
      name: form.name.trim(),
      code: form.code.trim().toLowerCase(),
      description: form.description.trim(),
      highlight_text: form.highlight_text.trim(),
      category: form.category === ""
        ? null
        : Number(form.category),
      trial_days: Number(form.trial_days),
      max_images: Number(form.max_images),
      display_order: Number(form.display_order),
    };

    if (!body.name || !body.code) {
      setError("Please enter a plan name and code.");
      return;
    }

    if (
      body.is_active &&
      !window.confirm(
        "Save this plan as active?"
      )
    ) return;

    setBusy(true);
    setError("");

    try {

      if (plan) {
        await pricingApi.update(plan, body);
      } else {
        await pricingApi.create(body);
      }

      onSaved(
        plan
          ? "Plan updated successfully."
          : "Plan created successfully."
      );

    } catch (err) {

      setError(pricingError(err));

    } finally {

      setBusy(false);
    }
  }

  function input(key, label, attributes = {}) {

    return (
      <label className="bp-field">
        <span>{label}</span>

        <input
          {...attributes}
          value={form[key]}
          onChange={event =>
            update(key, event.target.value)
          }
        />
      </label>
    );
  }

  return (
    <div className="bp-editor-layout">

      <form onSubmit={save} className="bp-panel">

        <div className="bp-panel-heading">
          <h3>{plan ? "Edit plan" : "Create new plan"}</h3>
        </div>

        <fieldset disabled={busy}>

          <div className="bp-fields">

            {input("name", "Plan name", {
              required: true,
              maxLength: 80,
              placeholder: "Premium",
            })}

            {input("code", "Unique plan code", {
              required: true,
              maxLength: 80,
              pattern: "[a-z0-9_\\-]+",
              placeholder: "premium-yearly",
              readOnly: Boolean(plan),
            })}

            <label className="bp-field bp-wide">
              <span>Plan description</span>

              <textarea
                rows={3}
                maxLength={600}
                value={form.description}
                onChange={event =>
                  update("description", event.target.value)
                }
              />
            </label>

            {input("highlight_text", "Highlight label", {
              maxLength: 60,
              placeholder: "Best value",
            })}

            {input("display_order", "Display order", {
              type: "number",
              min: 0,
              max: 1000,
              required: true,
            })}

          </div>

          <h4>Pricing and validity</h4>

          <div className="bp-fields">

            {input(
              "registration_price",
              "Registration price (INR)",
              {
                type: "number",
                min: 0,
                max: 99999999.99,
                step: "0.01",
                required: true,
              }
            )}

            {input(
              "renewal_price",
              "Renewal price (INR)",
              {
                type: "number",
                min: 0,
                max: 99999999.99,
                step: "0.01",
                required: true,
                disabled: form.billing_cycle === "lifetime",
              }
            )}

            <label className="bp-field">
              <span>Billing cycle</span>

              <select
                value={form.billing_cycle}
                onChange={event =>
                  update("billing_cycle", event.target.value)
                }
              >

                {options.billing_cycles.map(item => (
                  <option
                    key={item.value}
                    value={item.value}
                  >
                    {item.label}
                  </option>
                ))}

              </select>
            </label>

            {input("trial_days", "Free trial days", {
              type: "number",
              min: 0,
              max: 365,
              required: true,
            })}

          </div>

          <h4>District and category targeting</h4>

          <div className="bp-fields">

            <label className="bp-field">
              <span>District</span>

              <select
                value={form.district}
                onChange={event =>
                  update("district", event.target.value)
                }
              >

                <option value="">All Jharkhand</option>

                {options.districts.map(name => (
                  <option key={name} value={name}>
                    {name}
                  </option>
                ))}

              </select>
            </label>

            <label className="bp-field">
              <span>Business category</span>

              <select
                value={form.category}
                onChange={event =>
                  update("category", event.target.value)
                }
              >

                <option value="">All categories</option>

                {plan?.category &&
                  !options.categories.some(
                    item => item.id === plan.category
                  ) && (
                    <option value={plan.category}>
                      {plan.category_name} (Inactive)
                    </option>
                  )}

                {options.categories.map(item => (
                  <option key={item.id} value={item.id}>
                    {item.display_name}
                  </option>
                ))}

              </select>
            </label>

            {input("max_images", "Maximum images", {
              type: "number",
              min: 0,
              max: 100,
              required: true,
            })}

            <label className="bp-field">
              <span>Business analytics</span>

              <select
                value={form.analytics_level}
                onChange={event =>
                  update("analytics_level", event.target.value)
                }
              >

                {options.analytics_levels.map(item => (
                  <option key={item.value} value={item.value}>
                    {item.label}
                  </option>
                ))}

              </select>
            </label>

          </div>

          <h4>Plan features</h4>

          <div className="bp-features">

            {features.map(([key, label]) => (

              <label key={key} className="bp-toggle">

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
            <div className="bp-error" role="alert">
              {error}
            </div>
          )}

          <div className="bp-actions">

            <button
              type="button"
              onClick={onClose}
            >
              Cancel
            </button>

            <button
              type="submit"
              className="bp-primary"
            >
              {busy ? "Saving..." : "Save plan"}
            </button>

          </div>

        </fieldset>

      </form>

      <aside className="bp-preview">

        <small>PLAN PREVIEW</small>

        <h2>{form.name || "Your business plan"}</h2>

        <p>{form.description || "Plan description"}</p>

        <strong className="bp-preview-price">
          {money(form.registration_price || 0)}
        </strong>

        <p>{cycleLabel(form.billing_cycle)}</p>

        {form.billing_cycle !== "lifetime" && (
          <p>
            Renewal {money(form.renewal_price || 0)}
          </p>
        )}

        <p>
          {form.district || "All Jharkhand"}
        </p>

        {Number(form.trial_days) > 0 && (
          <p>{form.trial_days} days free trial</p>
        )}

        <ul>
          {features.slice(0, 6)
            .filter(([key]) => form[key])
            .map(([key, label]) => (
              <li key={key}>&#10003; {label}</li>
            ))}
        </ul>

        <p>{form.max_images} business images</p>

      </aside>

    </div>
  );
}
