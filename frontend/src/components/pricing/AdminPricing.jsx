import React, { useEffect, useState } from "react";

import PlanEditor from "./PlanEditor.jsx";
import PlanTools from "./PlanTools.jsx";

import {
  pricingApi,
  pricingError,
  money,
  cycleLabel,
} from "../../services/pricingApi.js";

import "../../styles/pricing/adminPricing.css";

export default function AdminPricing() {

  const [plans, setPlans] = useState([]);
  const [options, setOptions] = useState(null);

  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  const [mode, setMode] = useState("list");
  const [selected, setSelected] = useState(null);

  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");

  const [revision, setRevision] = useState(0);

  useEffect(() => {

    const controller = new AbortController();

    setLoading(true);
    setError("");

    Promise.all([
      pricingApi.list(controller.signal),
      pricingApi.options(controller.signal),
    ])
      .then(([data, config]) => {

        if (controller.signal.aborted) return;

        if (
          !Array.isArray(data) ||
          !Array.isArray(config?.districts) ||
          !Array.isArray(config?.categories) ||
          !Array.isArray(config?.billing_cycles) ||
          !Array.isArray(config?.analytics_levels)
        ) {
          throw new Error("Invalid pricing API response.");
        }

        setPlans(data);
        setOptions(config);

      })
      .catch(err => {

        if (!controller.signal.aborted) {
          setError(pricingError(err));
          setOptions(null);
        }

      })
      .finally(() => {

        if (!controller.signal.aborted) {
          setLoading(false);
        }

      });

    return () => controller.abort();

  }, [revision]);

  function open(nextMode, plan = null) {

    setSelected(plan);
    setMode(nextMode);
    setError("");
    setMessage("");
  }

  function close() {

    setSelected(null);
    setMode("list");
  }

  function saved(text) {

    close();
    setMessage(text);
    setRevision(value => value + 1);
  }

  async function toggle(plan) {

    if (busy) return;

    const action = plan.is_active
      ? "Deactivate"
      : "Activate";

    if (!window.confirm(action + " " + plan.name + "?")) {
      return;
    }

    setBusy(true);
    setError("");
    setMessage("");

    try {

      await pricingApi.update(plan, {
        is_active: !plan.is_active,
      });

      saved("Plan status updated successfully.");

    } catch (err) {

      setError(pricingError(err));

    } finally {

      setBusy(false);
    }
  }

  const visible = plans.filter(plan => {

    const text = [
      plan.name,
      plan.code,
      plan.category_name,
      plan.district,
    ].filter(Boolean).join(" ").toLowerCase();

    return (
      text.includes(search.trim().toLowerCase()) &&
      (
        filter === "all" ||
        (filter === "active" && plan.is_active) ||
        (filter === "inactive" && !plan.is_active)
      )
    );
  });

  const stats = [
    ["Total plans", plans.length],
    ["Active", plans.filter(p => p.is_active).length],
    ["Free", plans.filter(p => p.is_free).length],
    ["Paid", plans.filter(p => !p.is_free).length],
  ];

  return (

    <section className="bp-admin">

      {mode === "list" && (

        <>

          <div className="bp-hero">

            <div>

              <small>LOCALSETU BUSINESS</small>

              <h2>Plans and pricing</h2>

              <p>
                Manage membership prices, visibility and
                festival discount eligibility.
              </p>

            </div>

            <button
              disabled={loading || busy || !options}
              onClick={() => open("editor")}
            >
              + Create plan
            </button>

          </div>

          <div className="bp-stats">

            {stats.map(([label, value]) => (

              <article key={label}>

                <span>{label}</span>

                <strong>
                  {loading ? "..." : value}
                </strong>

              </article>

            ))}

          </div>

          <div className="bp-toolbar">

            <input
              type="search"
              aria-label="Search plans"
              placeholder="Search plans, districts or categories"
              value={search}
              onChange={event => setSearch(event.target.value)}
            />

            <select
              aria-label="Plan status"
              value={filter}
              onChange={event => setFilter(event.target.value)}
            >
              <option value="all">All plans</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>

            <button
              disabled={loading || busy}
              onClick={() => setRevision(value => value + 1)}
            >
              Refresh
            </button>

          </div>

          {error && (
            <div className="bp-error" role="alert">
              {error}
            </div>
          )}

          {message && (
            <div className="bp-success" role="status">
              {message}
            </div>
          )}

          {loading ? (

            <div className="bp-panel">
              Loading business plans...
            </div>

          ) : options && !visible.length ? (

            <div className="bp-empty">

              <h3>
                {plans.length
                  ? "No matching plans"
                  : "Create your first business plan"}
              </h3>

              <p>
                {plans.length
                  ? "Try another search or filter."
                  : "Start with Free, Premium or Pro."}
              </p>

            </div>

          ) : options && (

            <div className="bp-cards">

              {visible.map(plan => (

                <article
                  className={
                    "bp-card" +
                    (plan.is_recommended
                      ? " bp-recommended"
                      : "")
                  }
                  key={plan.id}
                >

                  <div className="bp-card-top">

                    <span className={
                      plan.is_active
                        ? "bp-active"
                        : "bp-inactive"
                    }>
                      {plan.is_active ? "Active" : "Inactive"}
                    </span>

                    {plan.is_recommended && (
                      <span className="bp-popular">
                        Recommended
                      </span>
                    )}

                  </div>

                  <h3>{plan.name}</h3>

                  {plan.highlight_text && (
                    <strong>{plan.highlight_text}</strong>
                  )}

                  <p>{plan.description}</p>

                  <div className="bp-price">

                    {money(plan.registration_price)}

                  </div>

                  <p>{cycleLabel(plan.billing_cycle)}</p>

                  {plan.billing_cycle !== "lifetime" && (
                    <p>
                      Renewal {money(plan.renewal_price)}
                    </p>
                  )}

                  <ul>

                    <li>
                      {plan.district || "All Jharkhand"}
                    </li>

                    <li>
                      {plan.category_name || "All categories"}
                    </li>

                    <li>
                      {plan.max_images} business images
                    </li>

                    {plan.trial_days > 0 && (
                      <li>{plan.trial_days} free trial days</li>
                    )}

                    {plan.priority_listing && (
                      <li>Priority listing</li>
                    )}

                    {plan.premium_badge && (
                      <li>Premium badge</li>
                    )}

                    {plan.featured_listing && (
                      <li>Featured listing</li>
                    )}

                    {plan.allow_festival_discounts && (
                      <li>Festival discounts enabled</li>
                    )}

                  </ul>

                  <div className="bp-card-actions">

                    <button
                      disabled={busy}
                      className="bp-primary"
                      onClick={() => open("editor", plan)}
                    >
                      Edit plan
                    </button>

                    <button
                      disabled={busy}
                      onClick={() => toggle(plan)}
                    >
                      {plan.is_active
                        ? "Deactivate"
                        : "Activate"}
                    </button>

                    <button
                      disabled={busy}
                      onClick={() => open("history", plan)}
                    >
                      History
                    </button>

                    <button
                      disabled={
                        busy || !plan.allow_festival_discounts
                      }
                      onClick={() => open("preview", plan)}
                    >
                      Offer preview
                    </button>

                  </div>

                </article>

              ))}

            </div>

          )}

        </>

      )}

      {mode === "editor" && options && (

        <PlanEditor
          plan={selected}
          options={options}
          onClose={close}
          onSaved={saved}
        />

      )}

      {(mode === "history" || mode === "preview") &&
        selected && (

          <PlanTools
            key={mode + selected.id}
            plan={selected}
            mode={mode}
            onClose={close}
          />

        )}

    </section>
  );
}
