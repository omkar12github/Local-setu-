import React from "react";
import { publicRequest } from "../services/publicApi.js";
import "../styles/advancedSearch.css";

export default function AdvancedSearch({
  filterOptions,
  town,
  setTown,
  category,
  setCategory,
  subcategory,
  setSubcategory,
  sort,
  setSort,
  setSearch,
  loading = false,
  resultCount
}) {

  const [expanded, setExpanded] = React.useState(false);
  const panelId = React.useId();
  const [catalogue, setCatalogue] = React.useState(null);
  const [categoryError, setCategoryError] = React.useState(false);
  const [categoryAttempt, setCategoryAttempt] = React.useState(0);

  React.useEffect(() => {
    const controller = new AbortController();

    setCategoryError(false);

    publicRequest(
      "businesses/public/categories/",
      controller.signal
    )
      .then(data => {
        if (controller.signal.aborted) return;

        if (!Array.isArray(data.categories)) {
          throw new Error("Invalid category catalogue.");
        }

        setCatalogue(data.categories);
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setCategoryError(true);
        }
      });

    return () => controller.abort();
  }, [categoryAttempt]);

  const towns = filterOptions?.towns || [];

  const categories = catalogue ?? (
    filterOptions?.categories || []
  ).map(code => ({
    code,
    display_name: code,
    subcategories: []
  }));

  const selectedCategory = categories.find(
    item => item.code === category
  );

  const subcategories = selectedCategory?.subcategories || [];

  const selectedSubcategory = subcategories.find(
    item => String(item.id) === String(subcategory)
  );

  const filters = [
    town,
    selectedCategory?.display_name || category,
    selectedSubcategory?.name,
    sort === "name"
      ? "Name A-Z"
      : sort === "oldest"
        ? "Oldest first"
        : ""
  ].filter(Boolean);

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
              <option key={item.code} value={item.code}>
                {item.display_name || item.code}
              </option>
            ))}

            {category && !selectedCategory && (
              <option value={category}>{category}</option>
            )}
          </select>
        </label>

        <label>
          Subcategory

          <select
            value={subcategory}
            disabled={!category || !subcategories.length}
            onChange={e => setSubcategory(e.target.value)}
          >
            <option value="">
              {!category
                ? "Select category first"
                : categoryError
                  ? "Unavailable"
                  : catalogue === null
                    ? "Loading..."
                    : subcategories.length
                      ? "All subcategories"
                      : "No subcategories"}
            </option>

            {subcategories.map(item => (
              <option key={item.id} value={String(item.id)}>
                {item.name}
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

      {categoryError && (
        <div className="as-category-warning" role="alert">
          Subcategories could not be loaded.
          <button
            type="button"
            onClick={() => setCategoryAttempt(value => value + 1)}
          >
            Retry
          </button>
        </div>
      )}

      <div className="as-result-count" aria-live="polite">
        {loading ? "Searching…" : resultCount + " matching " +
          (resultCount === 1 ? "business" : "businesses")}
      </div>

    </section>
  );
}
