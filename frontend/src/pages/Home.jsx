import {districts as areas} from "../state/districts.js";
import useDirectory from "./useDirectory.js";
import {matches} from "./directory.mjs";

import React, { useState } from "react";
import { Link } from "react-router-dom";
import ListingResults from "../components/ListingResults.jsx";

export default function Home({
  district,
  changeDistrict,
  categories,
}) {
  const [search, setSearch] = useState("");
  const { rows, loading, error, retry } = useDirectory(district);
  const query = search.trim();
  const results = matches(rows, query);
  const label = district || "Jharkhand";

  return (
    <main>
      <section className="hero">
        <div className="container hero-content">
          <div className="hero-label">
            YOUR DISTRICT. YOUR COMMUNITY.
          </div>

          <h1>
            Discover everything
            <br />
            <span>local.</span>
          </h1>

          <p>
            Find businesses, jobs, properties, services
            and everything you need in Jharkhand.
          </p>

          <form
            className="search-box"
            onSubmit={(e) => {
              e.preventDefault();

              document
                .getElementById("listings")
                ?.scrollIntoView({ behavior: "smooth" });
            }}
          >
            <span>🔍</span>

            <input
              type="search"
              aria-label={`Search in ${label}`}
              placeholder="Search businesses, towns and services"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />

            <button type="submit">Search</button>
          </form>

          <div className="district-buttons">
            <select aria-label="Search district" className="district-select" value={district}
              onChange={e=>changeDistrict(e.target.value)}>
              <option value="">All districts</option>
              {areas.map(d=><option key={d}>{d}</option>)}
            </select>
          </div>
        </div>
      </section>

      <section className="stats-section">
        <div className="container stats-grid">
          <div>
            <strong>{areas.length}</strong>
            <p>Districts</p>
          </div>

          <div>
            <strong>{categories.length}</strong>
            <p>Categories</p>
          </div>

          <div>
            <strong>{loading || error ? "—" : rows.length}</strong>
            <p>Businesses</p>
          </div>

          <div>
            <strong>Free</strong>
            <p>Local Discovery</p>
          </div>
        </div>
      </section>

      <section
        className="container section"
        id="categories"
      >
        <div className="section-heading">
          <span>DISCOVER LOCAL</span>
          <h2>Explore by category</h2>
          <p>Everything you need in {label}.</p>
        </div>

        <div className="category-grid">
          {categories.map((item) => (
            <Link
              key={item.slug}
              to={`/explore/${item.slug}`}
              className="category-card"
            >
              <div className="category-icon">
                {item.icon}
              </div>

              <strong>{item.name}</strong>
              <small>Explore now →</small>
            </Link>
          ))}
        </div>
      </section>

      <div className="container section" id="listings">
        {loading ? <p role="status">Loading businesses…</p> :
         error ? <div role="alert">Directory unavailable. <button onClick={retry}>Try again</button></div> :
         <ListingResults
          results={results}
          heading={
            query
              ? `Search results in ${label}`
              : `Local businesses in ${label}`
          }
          search={search}
        />}
      </div>

      <section className="container section">
        <div className="business-banner">
          <div>
            <span>SUPPORT LOCAL BUSINESSES</span>

            <h2>Grow together with LocalSetu.</h2>

            <p>
              Connecting businesses with their
              communities in Jharkhand.
            </p>

            <Link
              to="/explore/businesses"
              className="banner-button"
            >
              Explore Businesses →
            </Link>
          </div>

          <div className="banner-icon">🏪</div>
        </div>
      </section>
    </main>
  );
}
