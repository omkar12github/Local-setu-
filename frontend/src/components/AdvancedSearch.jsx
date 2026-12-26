import React from "react";
import "../styles/advancedSearch.css";

export default function AdvancedSearch({
  filterOptions,
  town,
  setTown,
  category,
  setCategory,
  sort,
  setSort,
  setSearch,
  resultCount
}) {

  const towns = filterOptions?.towns || [];

  const categories = filterOptions?.categories || [];

  function clearFilters() {
    setTown("");
    setCategory("");
    setSort("newest");
    setSearch("");
  }

  return (
    <section className="as-panel">

      <div className="as-heading">
        <div>
          <span className="as-label">
            LOCAL DISCOVERY
          </span>

          <h2>Find what you need</h2>
        </div>

        <button
          type="button"
          className="as-clear"
          onClick={clearFilters}
        >
          Clear filters
        </button>
      </div>

      <div className="as-grid">

        <label>
          Town / Locality

          <select
            value={town}
            onChange={e => setTown(e.target.value)}
          >
            <option value="">All locations</option>

            {towns.map(item => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </label>

        <label>
          Category

          <select
            value={category}
            onChange={e => setCategory(e.target.value)}
          >
            <option value="">All categories</option>

            {categories.map(item => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </label>

        <label>
          Sort By

          <select
            value={sort}
            onChange={e => setSort(e.target.value)}
          >
            <option value="newest">Newest First</option>
            <option value="oldest">Oldest First</option>
            <option value="name">Name A-Z</option>
          </select>
        </label>

      </div>

      <div className="as-result-count" aria-live="polite">
        {resultCount} matching {
          resultCount === 1 ? "business" : "businesses"
        }
      </div>

    </section>
  );
}