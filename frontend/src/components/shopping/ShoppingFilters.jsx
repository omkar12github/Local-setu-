import "../../styles/premiumShoppingFilters.css";
import {districts as areas} from "../../state/districts.js";
import { useState } from "react";

export default function ShoppingFilters({
  mode = "shops",
  filters = {},
  categories = [],
  onApply,
  onReset,
}) {
  const [error, setError] = useState("");

  const isProducts = mode === "products";

  const priceRanges = [
    { label: "Up to \\u20B9500", min: "", max: "500" },
    { label: "\\u20B9500 - \\u20B91,000", min: "500", max: "1000" },
    { label: "\\u20B91,000 - \\u20B95,000", min: "1000", max: "5000" },
    { label: "\\u20B95,000 - \\u20B910,000", min: "5000", max: "10000" },
    { label: "\\u20B910,000+", min: "10000", max: "" }
  ];

  const [minimum, setMinimum] = useState(
    filters.min_price || ""
  );

  const [maximum, setMaximum] = useState(
    filters.max_price || ""
  );

  function selectPriceRange(range) {
    const selected =
      minimum === range.min &&
      maximum === range.max;

    setMinimum(selected ? "" : range.min);
    setMaximum(selected ? "" : range.max);
    setError("");
  }

  function handleSubmit(event) {
    event.preventDefault();

    const form = new FormData(event.currentTarget);

    const values = Object.fromEntries(
      form.entries()
    );

    const minPrice = values.min_price;
    const maxPrice = values.max_price;

    if (
      isProducts &&
      minPrice !== "" &&
      maxPrice !== "" &&
      Number(minPrice) > Number(maxPrice)
    ) {
      setError(
        "Minimum price cannot exceed maximum price."
      );
      return;
    }

    setError("");

    onApply({
      ...values,
      search: values.search.trim(),
      town: values.town.trim(),
    });
  }

  return (
    <form
      className="ls-listing-filter-form"
      onSubmit={handleSubmit}
    >
      <div className="ls-listing-filter-heading">
        <h2>Filters</h2>

        <button
          type="button"
          className="ls-listing-clear"
          onClick={() => {
            setError("");
            onReset();
          }}
        >
          Clear all
        </button>
      </div>

      {/* SEARCH */}

      <div className="ls-listing-field">
        <label htmlFor="shopping-search">
          Search
        </label>

        <input
          id="shopping-search"
          name="search"
          type="search"
          maxLength={100}
          defaultValue={filters.search || ""}
          placeholder={
            isProducts
              ? "Product, brand..."
              : "Shop name..."
          }
        />
      </div>

      {/* DISTRICT */}

      <div className="ls-listing-field">
        <label htmlFor="shopping-district">
          District
        </label>

        <select
          id="shopping-district"
          name="district"
          defaultValue={filters.district || "all"}
        >
          <option value="all">All districts</option>
          {areas.map(d => <option key={d} value={d}>{d}</option>)}
        </select>
      </div>

      {/* CATEGORY */}

      <div className="ls-listing-field">
        <label htmlFor="shopping-category">
          Retail category
        </label>

        <select
          id="shopping-category"
          name="category"
          defaultValue={filters.category || ""}
        >
          <option value="">All categories</option>

          {categories.map((category) => (
            <option
              key={category.id}
              value={category.slug}
            >
              {category.name}
            </option>
          ))}

          {filters.category &&
            !categories.some(
              (item) => item.slug === filters.category
            ) && (
              <option value={filters.category}>
                {filters.category}
              </option>
            )}
        </select>
      </div>

      {/* TOWN */}

      <div className="ls-listing-field">
        <label htmlFor="shopping-town">
          Town or locality
        </label>

        <input
          id="shopping-town"
          name="town"
          type="text"
          maxLength={100}
          defaultValue={filters.town || ""}
          placeholder="Enter town name"
        />
      </div>

      {/* PREMIUM PRODUCT FILTERS */}

      {isProducts && (
        <div className="ls-smart-shopping-filters">

          <div className="ls-filter-block">

            <div className="ls-filter-title">
              <strong>Shop by budget</strong>

              {(minimum || maximum) && (
                <button
                  type="button"
                  className="ls-budget-clear"
                  onClick={() => {
                    setMinimum("");
                    setMaximum("");
                    setError("");
                  }}
                >
                  Clear
                </button>
              )}
            </div>

            <div
              className="ls-budget-options"
              role="group"
              aria-label="Quick price ranges"
            >

              {priceRanges.map(range => (

                <button
                  type="button"
                  key={range.label}
                  className="ls-budget-option"
                  aria-pressed={
                    minimum === range.min &&
                    maximum === range.max
                  }
                  onClick={() => selectPriceRange(range)}
                >

                  <span>{range.label}</span>

                  <span aria-hidden="true">
                    {minimum === range.min &&
                     maximum === range.max
                      ? "\\u2713"
                      : "\\u2192"}
                  </span>

                </button>

              ))}

            </div>

          </div>

          <div className="ls-filter-block">

            <label className="ls-discount-filter">

              <input
                type="checkbox"
                name="discount_only"
                value="true"
                defaultChecked={
                  filters.discount_only === "true"
                }
              />

              <span className="ls-discount-icon">
                %
              </span>

              <span className="ls-discount-text">
                <strong>Discounted only</strong>
                <small>Show products with lower prices</small>
              </span>

            </label>

          </div>

        </div>
      )}

      {/* PRODUCT-SPECIFIC FILTERS */}

      {isProducts && (
        <>
          <div className="ls-listing-field">
            <span className="ls-listing-label">
              Price range (₹)
            </span>

            <div className="ls-listing-price-inputs">
              <div>
                <label htmlFor="shopping-min-price">
                  Minimum
                </label>

                <input
                  id="shopping-min-price"
                  name="min_price"
                  type="number"
                  min="0"
                  max="9999999999.99"
                  step="0.01"
                  value={minimum}
                  onChange={event => {
                    setMinimum(event.target.value);
                    setError("");
                  }}
                  placeholder="Min"
                />
              </div>

              <div>
                <label htmlFor="shopping-max-price">
                  Maximum
                </label>

                <input
                  id="shopping-max-price"
                  name="max_price"
                  type="number"
                  min="0"
                  max="9999999999.99"
                  step="0.01"
                  value={maximum}
                  onChange={event => {
                    setMaximum(event.target.value);
                    setError("");
                  }}
                  placeholder="Max"
                />
              </div>
            </div>
          </div>

          <div className="ls-listing-field">
            <label htmlFor="shopping-stock">
              Availability
            </label>

            <select
              id="shopping-stock"
              name="stock_status"
              defaultValue={
                filters.stock_status || "all"
              }
            >
              <option value="all">
                All availability
              </option>

              <option value="in_stock">
                In stock
              </option>

              <option value="out_of_stock">
                Out of stock
              </option>

              <option value="on_request">
                On request
              </option>
            </select>
          </div>
        </>
      )}

      {/* SORTING */}

      <div className="ls-listing-field">
        <label htmlFor="shopping-sort">
          Sort by
        </label>

        <select
          id="shopping-sort"
          name="sort"
          defaultValue={filters.sort || "newest"}
        >
          <option value="newest">
            Newest first
          </option>

          <option value="oldest">
            Oldest first
          </option>

          <option value="name_asc">
            Name: A to Z
          </option>

          <option value="name_desc">
            Name: Z to A
          </option>

          {isProducts && (
            <>
              <option value="price_low">
                Price: Low to high
              </option>

              <option value="price_high">
                Price: High to low
              </option>
            </>
          )}
        </select>
      </div>

      {/* PAGE SIZE */}

      <div className="ls-listing-field">
        <label htmlFor="shopping-page-size">
          Results per page
        </label>

        <select
          id="shopping-page-size"
          name="page_size"
          defaultValue={filters.page_size || "12"}
        >
          <option value="12">12 results</option>
          <option value="24">24 results</option>
          <option value="48">48 results</option>
        </select>
      </div>

      {error && (
        <p
          className="ls-listing-error"
          role="alert"
        >
          {error}
        </p>
      )}

      <button
        type="submit"
        className="ls-listing-primary"
      >
        Apply filters
      </button>
    </form>
  );
}
