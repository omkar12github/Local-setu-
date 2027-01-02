import useFestivalPlans from "../hooks/useFestivalPlans.js";
import { MegaOfferBanner } from "../components/pricing/FestivalMegaOffer.jsx";
import React, { useEffect, useState } from "react";

import { Link } from "react-router-dom";

import PricingCards from "../components/pricing/PricingCards.jsx";

import PlanComparison from "../components/pricing/PlanComparison.jsx";

import { districts } from "../state/districts.js";

import {
  getPricingCategories,
  planRegistrationUrl,
} from "../services/publicPricing.js";

import "../styles/pricing/publicPricing.css";


export default function BusinessPricing({
  district: initialDistrict,
}) {

  const [district, setDistrict] = useState(
    districts.includes(initialDistrict)
      ? initialDistrict
      : ""
  );

  const [category, setCategory] = useState("");

  const [categories, setCategories] = useState([]);







  const [categoryError, setCategoryError] = useState("");

  const [revision, setRevision] = useState(0);

  const { plans, loading, error } = useFestivalPlans(
    district,
    category,
    revision
  );


  useEffect(() => {

    const controller = new AbortController();

    setCategoryError("");

    getPricingCategories(controller.signal)
      .then(data => {
        if (!controller.signal.aborted) {
          setCategories(data);
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setCategoryError(
            "Category filters are temporarily unavailable."
          );
        }
      });

    return () => controller.abort();

  }, [revision]);





  return (

    <main className="pp-page">

      <section className="pp-hero">

        <div className="pp-container">

          <span className="pp-eyebrow">
            LOCALSETU FOR BUSINESS
          </span>

          <h1>
            Grow your business.
            <br />
            <span>Reach more local customers.</span>
          </h1>

          <p>
            Discover business listing plans across
            all 24 districts of Jharkhand.
          </p>

          <div className="pp-hero-tags">

            <span>&#10003; Local discovery</span>

            <span>&#10003; Business profiles</span>

            <span>&#10003; Flexible plans</span>

          </div>

        </div>

      </section>

      <div className="pp-container">

        <section className="pp-filters">

          <label>

            <span>Select district</span>

            <select
              value={district}
              onChange={event => {
                setDistrict(event.target.value);
              }}
            >

              <option value="">All Jharkhand</option>

              {districts.map(item => (

                <option key={item} value={item}>
                  {item}
                </option>

              ))}

            </select>

          </label>

          <label>

            <span>Business category</span>

            <select
              value={category}
              onChange={event => {
                setCategory(event.target.value);
              }}
            >

              <option value="">All categories</option>

              {categories.map(item => (

                <option key={item.id} value={item.code}>
                  {item.display_name}
                </option>

              ))}

            </select>

          </label>

          <button
            type="button"
            onClick={() => {
              setDistrict("");
              setCategory("");
              setRevision(value => value + 1);
            }}
          >
            Reset filters
          </button>

        </section>

        {categoryError && (

          <p role="alert" className="pp-notice">
            {categoryError}
          </p>

        )}

        <MegaOfferBanner
          plans={plans}
          district={district}
          category={category}
          placement="pricing"
        />

        <section className="pp-heading">

          <h2>Choose your business plan</h2>

          <p>
            {district
              ? "Available plans for " + district
              : "Statewide business plans"}
          </p>

        </section>

        <div className="pp-notice">

          Registration is currently free. Choosing a plan
          records your preference. No payment is collected
          and premium features are not activated yet.

        </div>

        {loading ? (

          <div className="pp-loading" role="status">

            Loading available plans...

          </div>

        ) : error ? (

          <div className="pp-empty" role="alert">

            <p>{error}</p>

            <button
              onClick={() => setRevision(value => value + 1)}
            >
              Try again
            </button>

          </div>

        ) : plans.length > 0 ? (

          <>

            <PricingCards
              plans={plans}
              district={district}
              category={category}
            />

            <PlanComparison plans={plans} />

          </>

        ) : (

          <div className="pp-empty">

            <h2>Business registration is open</h2>

            <p>
              No active plans match these filters.
              You can still submit your business for approval.
            </p>

          </div>

        )}

        <section className="pp-bottom">

          <h2>Ready to list your business?</h2>

          <p>
            Start your LocalSetu business profile today.
          </p>

          <Link
            to={planRegistrationUrl(
              null,
              district,
              category
            )}
          >
            Continue without a plan &rarr;
          </Link>

        </section>

      </div>

    </main>

  );
}
