
import React, { useState } from "react";
import { Link, useParams } from "react-router-dom";
import ListingResults from "../components/ListingResults.jsx";

export default function Explore({
  district,
  categories,
  listings,
}) {
  const { slug } = useParams();
  const [search, setSearch] = useState("");

  const category = categories.find(
    (item) => item.slug === slug
  );

  const query = search.trim().toLowerCase();

  const results = listings.filter((listing) => {
    if (listing.district !== district) return false;

    if (category && listing.category !== category.name) {
      return false;
    }

    return [
      listing.name,
      listing.location,
      listing.category,
      listing.details,
    ]
      .join(" ")
      .toLowerCase()
      .includes(query);
  });

  if (slug && !category) {
    return (
      <main className="container section directory-page">
        <h1>Category not found</h1>

        <Link to="/explore" className="outline-button">
          Explore all categories
        </Link>
      </main>
    );
  }

  return (
    <main className="directory-page">
      <section className="page-hero">
        <div className="container">
          <div className="breadcrumbs">
            <Link to="/">Home</Link>
            <span>/</span>
            <Link to="/explore">Explore</Link>

            {category && (
              <>
                <span>/</span>
                <span>{category.name}</span>
              </>
            )}
          </div>

          <div className="page-hero-icon">
            {category?.icon || "📍"}
          </div>

          <h1>
            {category?.name || "Explore Local"}
          </h1>

          <p>
            Discover local opportunities and services
            in {district}, Jharkhand.
          </p>
        </div>
      </section>

      <section className="container section">
        <div className="directory-search">
          <span>🔍</span>

          <input
            type="search"
            aria-label="Search listings"
            placeholder={`Search ${
              category?.name || "listings"
            } in ${district}...`}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />

          {search && (
            <button onClick={() => setSearch("")}>
              Clear
            </button>
          )}
        </div>

        <div className="category-filters">
          <Link
            to="/explore"
            className={!slug ? "active" : ""}
          >
            All Categories
          </Link>

          {categories.map((item) => (
            <Link
              key={item.slug}
              to={`/explore/${item.slug}`}
              className={
                slug === item.slug ? "active" : ""
              }
            >
              {item.icon} {item.name}
            </Link>
          ))}
        </div>

        <ListingResults
          listings={listings}
          results={results}
          heading={`${
            category?.name || "All listings"
          } in ${district}`}
          search={search}
        />
      </section>
    </main>
  );
}
