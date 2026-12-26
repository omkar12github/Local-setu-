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
                  defaultValue={filters.min_price || ""}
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
                  defaultValue={filters.max_price || ""}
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