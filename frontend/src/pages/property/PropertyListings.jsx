import React, { useCallback, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import propertyApi from "../../services/propertyApi";
import usePropertyData from "../../components/property/usePropertyData";
import { districts } from "../../state/districts.js";
import PropertyCard from "../../components/property/PropertyCard";

import "../../styles/property/propertyListings.css";

function Filters({ params, categories, amenities, apply }) {

  const [values, setValues] = useState(
    Object.fromEntries(params.entries())
  );

  function update(key, value) {
    setValues(old => ({ ...old, [key]: value }));
  }

  function field(label, key, type = "text") {
    return (
      <label className="pl-field">
        <span>{label}</span>
        <input
          type={type}
          min={type === "number" ? 0 : undefined}
          step={type === "number" ? "any" : undefined}
          value={values[key] || ""}
          onChange={e => update(key, e.target.value)}
        />
      </label>
    );
  }

  function select(label, key, options) {
    return (
      <label className="pl-field">
        <span>{label}</span>
        <select
          value={values[key] || ""}
          onChange={e => update(key, e.target.value)}
        >
          <option value="">All</option>
          {options.map(([value, name]) => (
            <option key={value} value={value}>
              {name}
            </option>
          ))}
        </select>
      </label>
    );
  }

  const selectedAmenities =
    (values.amenities || "").split(",").filter(Boolean);

  function toggleAmenity(slug) {
    const next = selectedAmenities.includes(slug)
      ? selectedAmenities.filter(item => item !== slug)
      : [...selectedAmenities, slug];

    update("amenities", next.join(","));
  }

  return (
    <form
      className="pl-filters"
      onSubmit={e => {
        e.preventDefault();
        apply(values);
      }}
    >
      <div className="pl-filter-heading">
        <h2>Filters</h2>
        <button type="button" onClick={() => {
          setValues({});
          apply({});
        }}>
          Reset
        </button>
      </div>

      {field("Search properties", "search", "search")}

      {select("Buy or Rent", "purpose", [
        ["rent", "Rent"],
        ["sale", "Buy"],
      ])}

      {select("District", "district",
        districts.map(d => [d, d])
      )}

      {field("Town", "town")}
      {field("Locality", "locality")}

      {select("Property Type", "category",
        categories.map(c => [c.slug, c.name])
      )}

      <h3>Budget</h3>

      <div className="pl-pair">
        {field("Min ₹", "min_price", "number")}
        {field("Max ₹", "max_price", "number")}
      </div>

      {values.purpose !== "sale" &&
        select("Rental Period", "rent_period", [
          ["monthly", "Monthly"],
          ["daily", "Daily"],
          ["yearly", "Yearly"],
        ])
      }

      <h3>Property Features</h3>

      {select("Bedrooms", "bedrooms", [
        ["1", "1 BHK"],
        ["2", "2 BHK"],
        ["3", "3 BHK"],
        ["4", "4 BHK"],
        ["5", "5 BHK"],
      ])}

      {select("Minimum Bathrooms", "bathrooms", [
        ["1", "1+"],
        ["2", "2+"],
        ["3", "3+"],
        ["4", "4+"],
      ])}

      {select("Minimum Balconies", "balconies", [
        ["1", "1+"],
        ["2", "2+"],
        ["3", "3+"],
      ])}

      {select("Furnishing", "furnishing", [
        ["furnished", "Fully Furnished"],
        ["semi_furnished", "Semi Furnished"],
        ["unfurnished", "Unfurnished"],
      ])}

      <h3>Property Area</h3>

      {select("Area Unit", "area_unit", [
        ["sqft", "Square Feet"],
        ["sqm", "Square Metres"],
        ["acre", "Acre"],
        ["decimal", "Decimal"],
      ])}

      <div className="pl-pair">
        {field("Min Area", "min_area", "number")}
        {field("Max Area", "max_area", "number")}
      </div>

      {select("Negotiable", "negotiable", [
        ["true", "Yes"],
        ["false", "No"],
      ])}

      {field("Available By", "available_by", "date")}

      {select("Posted Within", "posted_within", [
        ["1", "Last 24 hours"],
        ["7", "Last 7 days"],
        ["15", "Last 15 days"],
        ["30", "Last 30 days"],
        ["90", "Last 90 days"],
      ])}

      <h3>Amenities</h3>

      <div className="pl-amenities">
        {amenities.map(item => (
          <label key={item.id}>
            <input
              type="checkbox"
              checked={selectedAmenities.includes(item.slug)}
              disabled={
                selectedAmenities.length >= 15 &&
                !selectedAmenities.includes(item.slug)
              }
              onChange={() => toggleAmenity(item.slug)}
            />
            {item.name}
          </label>
        ))}
      </div>

      <button className="pl-apply" type="submit">
        Apply Filters
      </button>
    </form>
  );
}


export default function PropertyListings() {

  const [params, setParams] = useSearchParams();
  const [mobile, setMobile] = useState(false);
  const [validation, setValidation] = useState("");

  const query = params.toString();

  const categories = usePropertyData(
    useCallback(signal =>
      propertyApi.getCategories(signal), [])
  );

  const amenities = usePropertyData(
    useCallback(signal =>
      propertyApi.getAmenities(signal), [])
  );

  const listings = usePropertyData(
    useCallback(signal =>
      propertyApi.getProperties({
        ...Object.fromEntries(
          new URLSearchParams(query).entries()
        ),
        pageSize: 12,
        signal,
      }), [query])
  );

  function apply(values) {

    const next = new URLSearchParams();

    if (
      values.min_price && values.max_price &&
      Number(values.min_price) > Number(values.max_price)
    ) {
      setValidation("Minimum price exceeds maximum price.");
      return;
    }

    if (
      values.min_area && values.max_area &&
      Number(values.min_area) > Number(values.max_area)
    ) {
      setValidation("Minimum area exceeds maximum area.");
      return;
    }

    Object.entries(values).forEach(([key, value]) => {
      if (value && key !== "page") {
        next.set(key, value);
      }
    });

    if (values.purpose === "sale") {
      next.delete("rent_period");
    }

    if (
      (values.min_area || values.max_area) &&
      !values.area_unit
    ) {
      next.set("area_unit", "sqft");
    }

    setValidation("");
    setParams(next);
    setMobile(false);
    window.scrollTo(0, 0);
  }

  function changePage(page) {
    const next = new URLSearchParams(params);
    next.set("page", String(page));
    setParams(next);
    window.scrollTo(0, 0);
  }

  const data = listings.data;
  const properties = data?.properties || [];

  const active = [...params.entries()].filter(
    ([key]) => !["page", "sort", "page_size"].includes(key)
  );

  return (
    <main className="ls-property-home">

      <section className="pl-hero">
        <div className="ls-property-container">
          <Link to="/property">← Property Home</Link>
          <h1>Explore Properties</h1>
          <p>Find homes, commercial spaces and land across Jharkhand.</p>
        </div>
      </section>

      <div className="ls-property-container pl-layout">

        <button
          className="pl-mobile-button"
          aria-expanded={mobile}
          onClick={() => setMobile(!mobile)}
        >
          {mobile ? "Close Filters" : `Filters (${active.length})`}
        </button>

        <aside className={mobile ? "pl-sidebar open" : "pl-sidebar"}>

          {validation && <p role="alert">{validation}</p>}

          {categories.error && (
            <button onClick={categories.retry}>
              Retry categories
            </button>
          )}

          {amenities.error && (
            <button onClick={amenities.retry}>
              Retry amenities
            </button>
          )}

          <Filters
            key={query}
            params={params}
            categories={categories.data?.categories || []}
            amenities={amenities.data?.amenities || []}
            apply={apply}
          />

        </aside>

        <section className="pl-results">

          <div className="pl-toolbar">

            <h2>
              {listings.loading
                ? "Finding properties..."
                : listings.error
                  ? "Properties unavailable"
                  : `${data?.count ?? 0} Properties`}
            </h2>

            <select
              aria-label="Sort properties"
              value={params.get("sort") || "newest"}
              onChange={e => apply({
                ...Object.fromEntries(params.entries()),
                sort: e.target.value,
              })}
            >
              <option value="newest">Newest First</option>
              <option value="oldest">Oldest First</option>
              <option value="price_low">Price: Low to High</option>
              <option value="price_high">Price: High to Low</option>
              <option value="featured">Featured First</option>
            </select>

          </div>

          <div className="pl-chips">

            {active.map(([key, value]) => (
              <button
                key={key}
                onClick={() => {
                  const next = new URLSearchParams(params);
                  next.delete(key);
                  next.delete("page");
                  setParams(next);
                }}
              >
                {key.replaceAll("_", " ")}: {value} ×
              </button>
            ))}

            {active.length > 0 && (
              <button onClick={() => apply({})}>
                Clear All
              </button>
            )}

          </div>

          {listings.loading ? (

            <div className="pl-grid">
              {[1,2,3,4,5,6].map(item => (
                <div key={item} className="ls-prop-skeleton" />
              ))}
            </div>

          ) : listings.error ? (

            <div className="ls-prop-empty" role="alert">
              <h3>Unable to load properties</h3>
              <p>{listings.error}</p>
              <button className="ls-prop-outline" onClick={listings.retry}>
                Retry
              </button>
              <button className="ls-prop-outline" onClick={() => apply({})}>
                Reset Filters
              </button>
            </div>

          ) : properties.length ? (

            <div className="pl-grid">
              {properties.map(item => (
                <PropertyCard key={item.id} property={item} />
              ))}
            </div>

          ) : (

            <div className="ls-prop-empty">
              <h3>No matching properties</h3>
              <p>Try another location or budget.</p>
              <button className="ls-prop-outline" onClick={() => apply({})}>
                Reset Filters
              </button>
            </div>

          )}

          {data?.total_pages > 1 && (

            <div className="pl-pagination">

              <button
                disabled={!data.previous}
                onClick={() => changePage(data.current_page - 1)}
              >
                Previous
              </button>

              <span>
                Page {data.current_page} of {data.total_pages}
              </span>

              <button
                disabled={!data.next}
                onClick={() => changePage(data.current_page + 1)}
              >
                Next
              </button>

            </div>
          )}

        </section>

      </div>

    </main>
  );
}