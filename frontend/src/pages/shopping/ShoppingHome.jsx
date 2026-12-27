import {districts as areas} from "../../state/districts.js";
import { useEffect, useState } from "react";

import shoppingApi from "../../services/shoppingApi";

import ShoppingCategories from "../../components/shopping/ShoppingCategories";
import ShopCard from "../../components/shopping/ShopCard";
import ProductCard from "../../components/shopping/ProductCard";
import ShopOffers from "../../components/shopping/ShopOffers";

import "../../styles/shopping.css";
import "../../styles/premiumShoppingHome.css";


// ==========================================
// HELPERS
// ==========================================

function getInitialDistrict() {
  const saved = (
    localStorage.getItem("localsetu-district") || ""
  ).toLowerCase();

  return areas.find(d => d.toLowerCase() === saved) || "all";
}

function emptyResult() {
  return {
    items: [],
    count: 0,
    loading: true,
    error: "",
  };
}

function readResult(result, key) {
  if (result.status === "rejected") {
    return {
      items: [],
      count: 0,
      loading: false,
      error: "Unable to load this section.",
    };
  }

  const data = result.value;

  if (!Array.isArray(data?.[key])) {
    return {
      items: [],
      count: 0,
      loading: false,
      error: "The server returned an unexpected response.",
    };
  }

  return {
    items: data[key],
    count: data.count ?? data[key].length,
    loading: false,
    error: "",
  };
}


// ==========================================
// REUSABLE SECTION
// ==========================================

function ShoppingSection({
  id,
  eyebrow,
  title,
  description,
  result,
  emptyMessage,
  onRetry,
  children,
}) {
  return (
    <section
      id={id}
      className="ls-shop-section"
      aria-busy={result.loading}
    >
      <div className="ls-shop-section-heading">
        <div>
          <span className="ls-shop-eyebrow">
            {eyebrow}
          </span>

          <h2>{title}</h2>

          <p>{description}</p>
        </div>

        {!result.loading && !result.error && (
          <span className="ls-shop-result-count">
            {result.count} available
          </span>
        )}
      </div>

      {result.loading ? (
        <div className="ls-shop-loading-grid">
          {[1, 2, 3, 4].map((item) => (
            <div
              key={item}
              className="ls-shop-skeleton"
            />
          ))}

          <span className="ls-shop-sr-only">
            Loading {title}
          </span>
        </div>
      ) : result.error ? (
        <div className="ls-shop-state">
          <strong>{result.error}</strong>

          <button
            type="button"
            className="ls-shop-outline-button"
            onClick={onRetry}
          >
            Try again
          </button>
        </div>
      ) : result.items.length === 0 ? (
        <div className="ls-shop-state">
          <span
            className="ls-shop-empty-icon"
            aria-hidden="true"
          >
            🛍️
          </span>

          <strong>{emptyMessage}</strong>

          <p>
            Try another district or category, or check again later.
          </p>
        </div>
      ) : (
        children
      )}
    </section>
  );
}


// ==========================================
// SHOPPING HOMEPAGE
// ==========================================

export default function ShoppingHome() {
  const [district, setDistrict] = useState(
    getInitialDistrict
  );

  const [category, setCategory] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [revision, setRevision] = useState(0);

  const [categories, setCategories] = useState(
    emptyResult
  );

  const [shops, setShops] = useState(
    emptyResult
  );

  const [products, setProducts] = useState(
    emptyResult
  );

  const [offers, setOffers] = useState(
    emptyResult
  );


  // ========================================
  // LOAD RETAIL CATEGORIES
  // ========================================

  useEffect(() => {
    const controller = new AbortController();

    let active = true;

    setCategories(emptyResult());

    async function loadCategories() {
      try {
        const response =
          await shoppingApi.getCategories({
            signal: controller.signal,
          });

        if (!active) return;

        setCategories(
          readResult(
            {
              status: "fulfilled",
              value: response,
            },
            "categories"
          )
        );
      } catch (error) {
        if (!active || controller.signal.aborted) {
          return;
        }

        setCategories({
          items: [],
          count: 0,
          loading: false,
          error: "Unable to load retail categories.",
        });
      }
    }

    loadCategories();

    return () => {
      active = false;
      controller.abort();
    };
  }, [revision]);


  // ========================================
  // LOAD SHOPS, PRODUCTS AND OFFERS
  // ========================================

  useEffect(() => {
    const controller = new AbortController();

    let active = true;

    setShops(emptyResult());
    setProducts(emptyResult());
    setOffers(emptyResult());

    async function loadShoppingData() {
      const filters = {
        district,
        category,
        search,
        signal: controller.signal,
      };

      const results = await Promise.allSettled([
        shoppingApi.getShops({
          ...filters,
          page: 1,
          pageSize: 6,
          sort: "newest",
        }),

        shoppingApi.getProducts({
          ...filters,
          page: 1,
          pageSize: 8,
          sort: "newest",
        }),

        shoppingApi.getOffers({
          ...filters,
          page: 1,
          pageSize: 3,
          sort: "ending_soon",
        }),
      ]);

      if (!active) return;

      setShops(
        readResult(results[0], "shops")
      );

      setProducts(
        readResult(results[1], "products")
      );

      setOffers(
        readResult(results[2], "offers")
      );
    }

    loadShoppingData();

    return () => {
      active = false;
      controller.abort();
    };
  }, [
    district,
    category,
    search,
    revision,
  ]);


  // ========================================
  // SEARCH AND FILTER HANDLERS
  // ========================================

  function handleSearch(event) {
    event.preventDefault();

    setSearch(searchInput.trim());
  }

  function resetFilters() {
    setDistrict("all");
    setCategory("");
    setSearchInput("");
    setSearch("");
  }

  function refreshData() {
    setRevision((previous) => previous + 1);
  }

  const selectedCategory = categories.items.find(
    (item) => item.slug === category
  );

  const hasFilters =
    district !== "all" ||
    Boolean(category) ||
    Boolean(search);


  // ========================================
  // PAGE CONTENT
  // ========================================

  return (
    <main className="ls-shopping">

      {/* ==================================
          HERO SECTION
      ================================== */}

      <section className="ls-shop-hero ls-market-hero">
        <div className="ls-shop-container ls-shop-hero-inner">

          <div className="ls-shop-hero-content">
            <div className="ls-market-greeting">

              <span aria-hidden="true">
                &#128591;
              </span>

              <strong>
                Johar {district === "all" ? "Jharkhand" : district}
              </strong>

            </div>

            <span className="ls-shop-hero-kicker">
              LOCALSETU &bull; SHOPPING &amp; RETAIL
            </span>

            <h1>
              Shop local.
              <br />
              <span>Discover more.</span>
            </h1>

            <p>
              Discover products, explore trusted local shops
              and find exciting offers across{" "}
              {district === "all" ? "Jharkhand" : district}.
            </p>

            <form
              className="ls-shop-search"
              onSubmit={handleSearch}
            >
              <span
                className="ls-shop-search-icon"
                aria-hidden="true"
              >
                <svg
                  width="24"
                  height="24"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                >
                  <circle cx="10.5" cy="10.5" r="7.5"/>
                  <path d="M16 16l5 5"/>
                </svg>
              </span>

              <input
                type="search"
                aria-label="Search shops and products"
                placeholder="Search products, shops and offers..."
                value={searchInput}
                maxLength={100}
                onChange={(event) =>
                  setSearchInput(event.target.value)
                }
              />

              <button type="submit">
                Search
              </button>
            </form>

            <div className="ls-shop-hero-links">
              <a href="#local-shops">
                Explore shops →
              </a>

              <a href="#local-products">
                Browse products →
              </a>
            </div>
          </div>

          <div
            className="ls-shop-hero-art"
            aria-hidden="true"
          >
            <div className="ls-shop-art-circle" />

            <div className="ls-market-orbit ls-orbit-one" />
            <div className="ls-market-orbit ls-orbit-two" />

            <span className="ls-market-spark ls-spark-one">
              &#10022;
            </span>

            <span className="ls-market-spark ls-spark-two">
              &#10022;
            </span>

            <span className="ls-market-spark ls-spark-three">
              &#10022;
            </span>

            <div className="ls-shop-art-main">

              <div className="ls-market-bag">

                <div className="ls-market-handle" />

                <div className="ls-market-bag-side" />

                <div className="ls-market-bag-front">

                  <div className="ls-market-bag-logo">
                    LS
                  </div>

                  <strong>LocalSetu</strong>

                  <small>SHOP LOCAL</small>

                </div>

              </div>

              <div className="ls-market-shadow" />

            </div>

            <div className="ls-shop-art-tile tile-one">
              <span>👕</span>
              <small>Fashion</small>
            </div>

            <div className="ls-shop-art-tile tile-two">
              <span>📱</span>
              <small>Electronics</small>
            </div>

            <div className="ls-shop-art-tile tile-three">
              <span>💎</span>
              <small>Jewellery</small>
            </div>

            <div className="ls-shop-art-tile tile-four">
              <span>🏪</span>
              <small>Local shops</small>
            </div>
          </div>
        </div>
      </section>


      {/* ==================================
          MAIN SHOPPING CONTENT
      ================================== */}

      <div className="ls-shop-container">

        {/* DISTRICT SELECTION */}

        <section className="ls-shop-filter-bar">
          <div>
            <span className="ls-shop-eyebrow">
              YOUR SHOPPING LOCATION
            </span>

            <h2>Discover what's near you</h2>
          </div>

          <div className="ls-shop-districts">
            <select aria-label="Filter shopping district" value={district} onChange={e=>setDistrict(e.target.value)}>
              <option value="all">All districts</option>
              {areas.map(d=><option key={d}>{d}</option>)}
            </select>
          </div>
        </section>


        {/* ACTIVE FILTERS */}

        {hasFilters && (
          <div className="ls-shop-active-filters">
            <strong>Showing results for:</strong>

            {district !== "all" && (
              <span>{district}</span>
            )}

            {category && (
              <span>
                {selectedCategory?.name || category}
              </span>
            )}

            {search && (
              <span>{search}</span>
            )}

            <button
              type="button"
              onClick={resetFilters}
            >
              Clear filters
            </button>
          </div>
        )}


        {/* SHOPPING CATEGORIES */}

        <ShoppingSection
          id="shopping-categories"
          eyebrow="EXPLORE RETAIL"
          title="Shop by category"
          description="Find the right store for everything you need."
          result={categories}
          emptyMessage="No retail categories available yet."
          onRetry={refreshData}
        >
          <ShoppingCategories
            categories={categories.items}
            selected={category}
            onSelect={setCategory}
          />
        </ShoppingSection>


        {/* LOCAL SHOPS */}

        <ShoppingSection
          id="local-shops"
          eyebrow="DISCOVER LOCAL"
          title="Explore local shops"
          description="Discover approved retail listings in your district."
          result={shops}
          emptyMessage="No matching shops available yet."
          onRetry={refreshData}
        >
          <div className="ls-shop-store-grid">
            {shops.items.map((shop) => (
              <ShopCard
                key={shop.id}
                shop={shop}
                to={`/shopping/shops/${shop.id}`}
              />
            ))}
          </div>
        </ShoppingSection>


        {/* PRODUCTS */}

        <ShoppingSection
          id="local-products"
          eyebrow="LOCAL PRODUCT CATALOGUE"
          title="Latest products & deals"
          description="Explore products and compare listed prices from local retailers."
          result={products}
          emptyMessage="No matching products available yet."
          onRetry={refreshData}
        >
          <div className="ls-shop-product-grid">
            {products.items.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                to={`/shopping/products/${product.id}`}
              />
            ))}
          </div>
        </ShoppingSection>


        {/* OFFERS */}

        <ShoppingSection
          id="local-offers"
          eyebrow="SAVE WHILE SHOPPING"
          title="Special offers near you"
          description="Discover current promotions from local shops."
          result={offers}
          emptyMessage="No current offers available."
          onRetry={refreshData}
        >
          <ShopOffers offers={offers.items} />
        </ShoppingSection>


        {/* BOTTOM INFORMATION BANNER */}

        <section className="ls-shop-benefits">
          <div>
            <span aria-hidden="true">🏪</span>
            <h3>Support local businesses</h3>
            <p>Discover shops in your own district.</p>
          </div>

          <div>
            <span aria-hidden="true">✓</span>
            <h3>Moderated listings</h3>
            <p>Public listings require administrator approval.</p>
          </div>

          <div>
            <span aria-hidden="true">🏷️</span>
            <h3>Discover local savings</h3>
            <p>Explore current offers and product prices.</p>
          </div>
        </section>

        <p className="ls-shop-disclaimer">
          Product prices, availability and store services
          are supplied by retailers and may change.
          LocalSetu provides local discovery, not online checkout.
        </p>
      </div>
    </main>
  );
}
