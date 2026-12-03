
import React, { useState } from "react";
import { Link } from "react-router-dom";
import ListingResults from "../components/ListingResults.jsx";

export default function Home({
  district,
  changeDistrict,
  categories,
  listings,
}) {
  const [search, setSearch] = useState("");
  const query = search.trim().toLowerCase();

  const results = listings.filter((listing) => {
    if (listing.district !== district) return false;

    if (!query) {
      return listing.category === "Businesses";
    }

    return [
      listing.name,
      listing.category,
      listing.location,
      listing.details,
    ]
      .join(" ")
      .toLowerCase()
      .includes(query);
  });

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
            and everything you need in Palamu and Garhwa.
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
              aria-label={`Search in ${district}`}
              placeholder="Search shops, rooms, food..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />

            <button type="submit">Search</button>
          </form>

          <div className="district-buttons">
            {["Palamu", "Garhwa"].map((name) => (
              <button
                key={name}
                aria-pressed={district === name}
                className={
                  district === name ? "active" : ""
                }
                onClick={() => changeDistrict(name)}
              >
                📍 {name}
              </button>
            ))}
          </div>
        </div>
      </section>

      <section className="stats-section">
        <div className="container stats-grid">
          <div>
            <strong>2</strong>
            <p>Districts</p>
          </div>

          <div>
            <strong>{categories.length}</strong>
            <p>Categories</p>
          </div>

          <div>
            <strong>{listings.length}</strong>
            <p>Sample Listings</p>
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
          <p>Everything you need in {district}.</p>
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
        <ListingResults
          listings={listings}
          results={results}
          heading={
            query
              ? `Search results in ${district}`
              : `Local businesses in ${district}`
          }
          search={search}
        />
      </div>

      <section className="container section">
        <div className="business-banner">
          <div>
            <span>SUPPORT LOCAL BUSINESSES</span>

            <h2>Grow together with LocalSetu.</h2>

            <p>
              Connecting businesses with their
              communities in Palamu and Garhwa.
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
