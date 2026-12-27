import {districts as areas} from "../../state/districts.js";
import {
  useEffect,
  useMemo,
  useState,
} from "react";

import {
  Link,
  useSearchParams,
} from "react-router-dom";

import shoppingApi from "../../services/shoppingApi";

import ShoppingFilters from "../../components/shopping/ShoppingFilters";
import ShopCard from "../../components/shopping/ShopCard";
import ProductCard from "../../components/shopping/ProductCard";

import "../../styles/shopping.css";


// ==========================================
// FILTER CONFIGURATION
// ==========================================

const COMMON_FILTERS = [
  "search",
  "district",
  "category",
  "town",
  "sort",
  "page",
  "page_size",
];

const PRODUCT_FILTERS = [
  "discount_only",
  "min_price",
  "max_price",
  "stock_status",
];

const COMMON_SORTS = [
  "newest",
  "oldest",
  "name_asc",
  "name_desc",
];


// ==========================================
// READ FILTERS FROM WEBSITE URL
// ==========================================

function readFilters(query, mode) {
  const params = new URLSearchParams(query);

  const allowedKeys = [
    ...COMMON_FILTERS,
    ...(mode === "products" ? PRODUCT_FILTERS : []),
  ];

  const filters = {};

  allowedKeys.forEach((key) => {
    const value = params.get(key);

    if (value !== null && value !== "") {
      filters[key] = value;
    }
  });

  const districts = ["all", ...areas];

  if (!districts.includes(filters.district)) {
    filters.district = "all";
  }

  const sorts = [
    ...COMMON_SORTS,
    ...(mode === "products"
      ? ["price_low", "price_high"]
      : []),
  ];

  if (!sorts.includes(filters.sort)) {
    filters.sort = "newest";
  }

  const page = Number(filters.page);

  filters.page =
    Number.isSafeInteger(page) && page > 0
      ? page
      : 1;

  if (
    !["12", "24", "48"].includes(
      filters.page_size
    )
  ) {
    filters.page_size = "12";
  }

  if (
    filters.stock_status &&
    ![
      "all",
      "in_stock",
      "out_of_stock",
      "on_request",
    ].includes(filters.stock_status)
  ) {
    delete filters.stock_status;
  }

  return filters;
}


// ==========================================
// BUILD SHAREABLE FILTER URL
// ==========================================

function buildParams(filters, mode) {
  const params = new URLSearchParams();

  const allowedKeys = [
    ...COMMON_FILTERS,
    ...(mode === "products" ? PRODUCT_FILTERS : []),
  ];

  allowedKeys.forEach((key) => {
    const value = filters[key];

    if (
      value === undefined ||
      value === null ||
      value === "" ||
      value === "all"
    ) {
      return;
    }

    if (key === "page" && Number(value) === 1) {
      return;
    }

    if (
      key === "page_size" &&
      Number(value) === 12
    ) {
      return;
    }

    if (key === "sort" && value === "newest") {
      return;
    }

    params.set(key, String(value));
  });

  return params;
}


// ==========================================
// MAIN LISTINGS PAGE
// ==========================================

export default function ShopListings({
  mode = "shops",
}) {
  const isProducts = mode === "products";

  const [searchParams, setSearchParams] =
    useSearchParams();

  const query = searchParams.toString();

  const filters = useMemo(
    () => readFilters(query, mode),
    [query, mode]
  );

  const [categories, setCategories] = useState([]);

  const [categoryError, setCategoryError] =
    useState("");

  const [revision, setRevision] = useState(0);

  const [filterRevision, setFilterRevision] =
    useState(0);

  const [result, setResult] = useState(null);

  const requestKey = `${mode}:${query}:${revision}`;

  const currentResult =
    result?.key === requestKey
      ? result
      : null;

  const loading = !currentResult;

  const items = currentResult?.items || [];

  const count = currentResult?.count || 0;

  const error = currentResult?.error || "";

  const page = filters.page;

  const pageSize = Number(filters.page_size);

  const totalPages = Math.max(
    1,
    Math.ceil(count / pageSize)
  );

  const title = isProducts
    ? "Discover local products"
    : "Explore local retail shops";

  const description = isProducts
    ? "Browse product catalogues, compare prices and discover local deals."
    : "Find approved retail shops across Jharkhand.";


  // ========================================
  // LOAD CATEGORIES
  // ========================================

  useEffect(() => {
    const controller = new AbortController();

    let active = true;

    setCategoryError("");

    async function loadCategories() {
      try {
        const response =
          await shoppingApi.getCategories({
            signal: controller.signal,
          });

        if (!active) return;

        if (!Array.isArray(response?.categories)) {
          throw new Error(
            "Invalid category response."
          );
        }

        setCategories(response.categories);

      } catch (error) {
        if (!active || controller.signal.aborted) {
          return;
        }

        setCategoryError(
          "Retail categories could not be loaded."
        );
      }
    }

    loadCategories();

    return () => {
      active = false;
      controller.abort();
    };
  }, [revision]);


  // ========================================
  // LOAD SHOPS OR PRODUCTS
  // ========================================

  useEffect(() => {
    const controller = new AbortController();

    let active = true;

    async function loadListings() {
      try {
        const requestFilters = {
          ...filters,
          signal: controller.signal,
        };

        const response = isProducts
          ? await shoppingApi.getProducts(
              requestFilters
            )
          : await shoppingApi.getShops(
              requestFilters
            );

        if (!active) return;

        const records = isProducts
          ? response?.products
          : response?.shops;

        if (!Array.isArray(records)) {
          throw new Error(
            "Unexpected server response."
          );
        }

        setResult({
          key: requestKey,
          items: records,
          count: Number(response.count) || 0,
          next: Boolean(response.next),
          previous: Boolean(response.previous),
          error: "",
        });

      } catch (error) {
        if (!active || controller.signal.aborted) {
          return;
        }

        setResult({
          key: requestKey,
          items: [],
          count: 0,
          next: false,
          previous: false,
          error:
            error?.message ||
            "Unable to load shopping listings.",
        });
      }
    }

    loadListings();

    return () => {
      active = false;
      controller.abort();
    };
  }, [
    filters,
    isProducts,
    requestKey,
  ]);


  // ========================================
  // FILTER ACTIONS
  // ========================================

  function applyFilters(values) {
    const params = buildParams(
      {
        ...values,
        page: 1,
      },
      mode
    );

    setSearchParams(params);

    setFilterRevision(
      (previous) => previous + 1
    );
  }

  function resetFilters() {
    setSearchParams(new URLSearchParams());

    setFilterRevision(
      (previous) => previous + 1
    );
  }

  function changePage(nextPage) {
    if (
      nextPage < 1 ||
      nextPage > totalPages
    ) {
      return;
    }

    setSearchParams(
      buildParams(
        {
          ...filters,
          page: nextPage,
        },
        mode
      )
    );

    window.scrollTo({
      top: 0,
      behavior: "auto",
    });
  }

  function firstPage() {
    setSearchParams(
      buildParams(
        {
          ...filters,
          page: 1,
        },
        mode
      )
    );

    setRevision((previous) => previous + 1);
  }

  function getTabUrl(nextMode) {
    const nextFilters = {
      ...filters,
      page: 1,
    };

    if (
      nextMode === "shops" &&
      !COMMON_SORTS.includes(nextFilters.sort)
    ) {
      nextFilters.sort = "newest";
    }

    const params = buildParams(
      nextFilters,
      nextMode
    ).toString();

    return (
      `/shopping/${nextMode}` +
      (params ? `?${params}` : "")
    );
  }

  const selectedCategory = categories.find(
    (category) =>
      category.slug === filters.category
  );

  const activeFilters = [

    isProducts && filters.discount_only === "true"
      ? "Discounted products"
      : null,
    filters.district !== "all"
      ? filters.district
      : "",

    selectedCategory?.name ||
      filters.category,

    filters.town
      ? `Town: ${filters.town}`
      : "",

    filters.search
      ? `Search: ${filters.search}`
      : "",

    isProducts && filters.min_price
      ? `From ₹${filters.min_price}`
      : "",

    isProducts && filters.max_price
      ? `Up to ₹${filters.max_price}`
      : "",

    isProducts &&
    filters.stock_status &&
    filters.stock_status !== "all"
      ? filters.stock_status.replaceAll("_", " ")
      : "",
  ].filter(Boolean);


  // ========================================
  // PAGE CONTENT
  // ========================================

  return (
    <main className="ls-shopping ls-listing-page">

      {/* PAGE HEADER */}

      <section className="ls-listing-banner">
        <div className="ls-shop-container">

          <nav
            className="ls-listing-breadcrumb"
            aria-label="Breadcrumb"
          >
            <Link to="/">Home</Link>
            <span>/</span>
            <Link to="/shopping">Shopping</Link>
            <span>/</span>
            <span>
              {isProducts ? "Products" : "Shops"}
            </span>
          </nav>

          <span className="ls-shop-hero-kicker">
            LOCALSETU • SHOPPING DIRECTORY
          </span>

          <h1>{title}</h1>

          <p>{description}</p>

        </div>
      </section>

      <div className="ls-shop-container">

        {/* SHOP AND PRODUCT TABS */}

        <nav
          className="ls-listing-tabs"
          aria-label="Shopping listings"
        >
          <Link
            to={getTabUrl("shops")}
            className={
              !isProducts ? "is-selected" : ""
            }
            aria-current={
              !isProducts ? "page" : undefined
            }
          >
            🏪 Retail shops
          </Link>

          <Link
            to={getTabUrl("products")}
            className={
              isProducts ? "is-selected" : ""
            }
            aria-current={
              isProducts ? "page" : undefined
            }
          >
            🛍️ Products
          </Link>
        </nav>

        <div className="ls-listing-layout">

          {/* FILTER SIDEBAR */}

          <aside className="ls-listing-sidebar">

            {categoryError && (
              <div className="ls-listing-error">
                {categoryError}

                <button
                  type="button"
                  onClick={() =>
                    setRevision(
                      (previous) => previous + 1
                    )
                  }
                >
                  Retry
                </button>
              </div>
            )}

            <ShoppingFilters
              key={`${mode}:${query}:${filterRevision}:${categories.length}`}
              mode={mode}
              filters={filters}
              categories={categories}
              onApply={applyFilters}
              onReset={resetFilters}
            />

          </aside>

          {/* LISTING RESULTS */}

          <section
            className="ls-listing-results"
            aria-busy={loading}
          >
            <div className="ls-listing-results-heading">
              <div>
                <span className="ls-shop-eyebrow">
                  EXPLORE LOCAL
                </span>

                <h2>
                  {isProducts
                    ? "All products"
                    : "All retail shops"}
                </h2>

                <p role="status">
                  {loading
                    ? "Loading results..."
                    : error
                      ? "Results unavailable"
                      : `${count} ${
                          isProducts
                            ? "products"
                            : "shops"
                        } found`}
                </p>
              </div>
            </div>

            {/* ACTIVE FILTERS */}

            {activeFilters.length > 0 && (
              <div className="ls-shop-active-filters">

                {activeFilters.map((value, index) => (
                  <span key={`${value}-${index}`}>
                    {value}
                  </span>
                ))}

                <button
                  type="button"
                  onClick={resetFilters}
                >
                  Clear filters
                </button>
              </div>
            )}

            {/* LOADING */}

            {loading ? (
              <div className="ls-shop-loading-grid">
                {[1, 2, 3, 4, 5, 6].map((item) => (
                  <div
                    className="ls-shop-skeleton"
                    key={item}
                  />
                ))}
              </div>

            ) : error ? (

              /* ERROR STATE */

              <div className="ls-shop-state">
                <strong>Unable to load listings</strong>

                <p>{error}</p>

                <button
                  type="button"
                  className="ls-shop-outline-button"
                  onClick={() =>
                    setRevision(
                      (previous) => previous + 1
                    )
                  }
                >
                  Try again
                </button>

                {page > 1 && (
                  <button
                    type="button"
                    className="ls-shop-outline-button"
                    onClick={firstPage}
                  >
                    Return to first page
                  </button>
                )}
              </div>

            ) : items.length === 0 ? (

              /* EMPTY STATE */

              <div className="ls-shop-state">
                <span
                  className="ls-shop-empty-icon"
                  aria-hidden="true"
                >
                  🔎
                </span>

                <strong>
                  No matching {isProducts ? "products" : "shops"}
                </strong>

                <p>
                  Try another category, district or search term.
                </p>

                <button
                  type="button"
                  className="ls-shop-outline-button"
                  onClick={resetFilters}
                >
                  Reset filters
                </button>
              </div>

            ) : (

              /* ACTUAL DATABASE RECORDS */

              <>
                <div
                  className={
                    isProducts
                      ? "ls-shop-product-grid ls-listing-products"
                      : "ls-shop-store-grid ls-listing-shops"
                  }
                >
                  {items.map((item) =>
                    isProducts ? (
                      <ProductCard
                        key={item.id}
                        product={item}
                to={`/shopping/products/${item.id}`}
                      />
                    ) : (
                      <ShopCard
                        key={item.id}
                        shop={item}
                to={`/shopping/shops/${item.id}`}
                      />
                    )
                  )}
                </div>

                {/* PAGINATION */}

                <div className="ls-listing-pagination">

                  <p>
                    Showing {(page - 1) * pageSize + 1}
                    {" – "}
                    {Math.min(page * pageSize, count)}
                    {" of "}
                    {count}
                  </p>

                  <div className="ls-listing-page-buttons">

                    <button
                      type="button"
                      disabled={
                        !currentResult.previous ||
                        page <= 1
                      }
                      onClick={() =>
                        changePage(page - 1)
                      }
                    >
                      ← Previous
                    </button>

                    <span aria-live="polite">
                      Page {page} of {totalPages}
                    </span>

                    <button
                      type="button"
                      disabled={
                        !currentResult.next ||
                        page >= totalPages
                      }
                      onClick={() =>
                        changePage(page + 1)
                      }
                    >
                      Next →
                    </button>

                  </div>
                </div>
              </>
            )}
          </section>
        </div>

        <p className="ls-shop-disclaimer">
          Product information and availability are
          supplied by local retailers and may change.
        </p>
      </div>
    </main>
  );
}
