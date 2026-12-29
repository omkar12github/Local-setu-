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
  loading = false,
  resultCount
}) {

  const [expanded, setExpanded] = React.useState(false);
  const panelId = React.useId();
  const filters = [town, category, sort === "name" ? "Name A–Z" : sort === "oldest" ? "Oldest first" : ""].filter(Boolean);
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

      <div className="as-mobile">
        <button type="button" aria-controls={panelId} aria-expanded={expanded}
          onClick={() => setExpanded(value => !value)}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <path d="M2 7h5m4 0h11M2 17h11m4 0h5"/><circle cx="9" cy="7" r="2"/><circle cx="15" cy="17" r="2"/>
          </svg>
          Filters &amp; sort{filters.length ? " (" + filters.length + ")" : ""}
          <span aria-hidden="true">{expanded ? "−" : "+"}</span>
        </button>
        {filters.length > 0 && !expanded && <p>{filters.join(" · ")}</p>}
      </div>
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

      <div id={panelId} className="as-grid" data-expanded={expanded}>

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
        {loading ? "Searching…" : resultCount + " matching " +
          (resultCount === 1 ? "business" : "businesses")}
      </div>

    </section>
  );
}
