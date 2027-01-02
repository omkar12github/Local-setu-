import React, { useEffect, useState } from "react";

import { Link } from "react-router-dom";

import FestivalOfferEditor from "./FestivalOfferEditor.jsx";

import {
  festivalOffersApi,
} from "../../services/festivalOffersApi.js";

import {
  money,
  pricingError,
} from "../../services/pricingApi.js";

import "../../styles/pricing/adminFestivalOffers.css";


export default function AdminFestivalOffers() {

  const [offers, setOffers] = useState([]);

  const [campaigns, setCampaigns] = useState([]);

  const [plans, setPlans] = useState([]);

  const [loading, setLoading] = useState(true);

  const [editor, setEditor] = useState(false);

  const [selected, setSelected] = useState(null);

  const [error, setError] = useState("");

  const [message, setMessage] = useState("");

  const [busy, setBusy] = useState(false);

  const [revision, setRevision] = useState(0);

  const [search, setSearch] = useState("");

  const [filter, setFilter] = useState("all");


  useEffect(() => {

    const controller = new AbortController();

    setLoading(true);
    setError("");

    Promise.all([
      festivalOffersApi.list(controller.signal),
      festivalOffersApi.campaigns(controller.signal),
      festivalOffersApi.plans(controller.signal),
    ])
      .then(([records, festivals, pricing]) => {

        if (controller.signal.aborted) return;

        if (
          !Array.isArray(records) ||
          !Array.isArray(festivals) ||
          !Array.isArray(pricing)
        ) {

          throw new Error("Unexpected offer API response.");

        }

        setOffers(records);
        setCampaigns(festivals);
        setPlans(pricing);

      })
      .catch(err => {

        if (!controller.signal.aborted) {

          setError(pricingError(err));
          setOffers([]);
          setCampaigns([]);
          setPlans([]);

        }

      })
      .finally(() => {

        if (!controller.signal.aborted) {
          setLoading(false);
        }

      });

    return () => controller.abort();

  }, [revision]);


  function edit(item = null) {

    setMessage("");
    setError("");
    setSelected(item);
    setEditor(true);

  }


  function saved(text) {

    setEditor(false);
    setSelected(null);
    setMessage(text);

    setRevision(value => value + 1);

  }


  async function disable(item) {

    if (busy) return;

    if (!window.confirm(
      "Disable " + item.headline + "?"
    )) return;

    setBusy(true);
    setError("");
    setMessage("");

    try {

      await festivalOffersApi.update(item, {
        is_enabled: false,
      });

      saved("Festival offer disabled.");

    } catch (err) {

      setError(pricingError(err));

    } finally {

      setBusy(false);

    }

  }


  const visible = offers.filter(item => {

    const text = [
      item.headline,
      item.plan_name,
      item.campaign_name,
      item.status,
    ].join(" ").toLowerCase();

    return (
      text.includes(search.trim().toLowerCase()) &&
      (
        filter === "all" ||
        item.status === filter
      )
    );
  });


  const stats = [
    ["Total offers", offers.length],
    ["Live", offers.filter(item => item.status === "live").length],
    ["Scheduled", offers.filter(item => item.status === "scheduled").length],
    ["Disabled", offers.filter(item => !item.is_enabled).length],
  ];


  return (

    <section className="fo-admin">

      {editor ? (

        <FestivalOfferEditor
          offer={selected}
          campaigns={campaigns}
          plans={plans}
          onClose={() => setEditor(false)}
          onSaved={saved}
        />

      ) : (

        <>

          <div className="fo-hero">

            <div>

              <small>LOCALSETU PROMOTIONS</small>

              <h2>Festival mega offers</h2>

              <p>
                Manage registration discounts for
                upcoming festivals and special occasions.
              </p>

            </div>

            <button
              type="button"
              disabled={
                loading ||
                busy ||
                !campaigns.length ||
                !plans.length
              }
              onClick={() => edit()}
            >
              + Create offer
            </button>

          </div>

          <div className="fo-stats">

            {stats.map(([label, value]) => (

              <article key={label}>

                <span>{label}</span>

                <strong>{loading ? "..." : value}</strong>

              </article>

            ))}

          </div>

          <div className="fo-toolbar">

            <input
              type="search"
              placeholder="Search offers or festivals"
              aria-label="Search offers"
              value={search}
              onChange={event => setSearch(event.target.value)}
            />

            <select
              aria-label="Offer status"
              value={filter}
              onChange={event => setFilter(event.target.value)}
            >

              <option value="all">All offers</option>

              {[
                "live",
                "scheduled",
                "disabled",
                "expired",
                "draft",
                "plan inactive",
                "discount disabled",
                "category inactive",
                "district mismatch",
                "free registration",
              ].map(status => (

                <option key={status} value={status}>
                  {status}
                </option>

              ))}

            </select>

            <button
              disabled={busy || loading}
              onClick={() => setRevision(value => value + 1)}
            >
              Refresh
            </button>

          </div>

          {error && (

            <div className="fo-error" role="alert">
              {error}
            </div>

          )}

          {message && (

            <div className="fo-success" role="status">
              {message}
            </div>

          )}

          {loading ? (

            <div className="fo-panel" role="status">
              Loading festival offers...
            </div>

          ) : !error && (!campaigns.length || !plans.length) ? (

            <div className="fo-panel">

              <h3>Prepare your first festival offer</h3>

              <p>
                Create a festival campaign and a business
                plan with festival discounts enabled.
              </p>

              <div className="fo-actions">

                <Link to="/admin/dashboard?tab=campaigns">
                  Manage festivals
                </Link>

                <Link to="/admin/dashboard?tab=pricing">
                  Manage plans
                </Link>

              </div>

            </div>

          ) : !error && visible.length === 0 ? (

            <div className="fo-panel">

              <h3>No matching offers</h3>

              <p>
                Create an offer or change your search filters.
              </p>

            </div>

          ) : (

            <div className="fo-grid">

              {visible.map(item => (

                <article className="fo-card" key={item.id}>

                  <div className="fo-card-top">

                    <span className={
                      "fo-status" +
                      (item.status === "live"
                        ? " fo-live"
                        : "")
                    }>

                      {item.status}

                    </span>

                    <strong>
                      {item.discount_percentage}% OFF
                    </strong>

                  </div>

                  <h3>{item.headline}</h3>

                  <p>{item.campaign_name}</p>

                  <p>{item.plan_name}</p>

                  <div className="fo-card-price">

                    <del>{money(item.original_price)}</del>

                    <strong>

                      {item.final_price === null
                        ? "Unavailable"
                        : money(item.final_price)}

                    </strong>

                  </div>

                  <p>
                    Expires: {
                      new Date(item.ends_at).toLocaleString(
                        "en-IN",
                        { timeZone: "Asia/Kolkata" }
                      )
                    } IST
                  </p>

                  <div className="fo-actions">

                    <button
                      className="fo-primary"
                      disabled={busy}
                      onClick={() => edit(item)}
                    >

                      {item.is_enabled
                        ? "Edit offer"
                        : "Edit / Enable"}

                    </button>

                    {item.is_enabled && (

                      <button
                        disabled={busy}
                        onClick={() => disable(item)}
                      >
                        Disable
                      </button>

                    )}

                  </div>

                </article>

              ))}

            </div>

          )}

        </>

      )}

    </section>

  );
}
