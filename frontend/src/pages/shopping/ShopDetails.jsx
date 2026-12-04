import { useCallback, useState } from "react";
import { Link, useParams } from "react-router-dom";

import shoppingApi from "../../services/shoppingApi";

import ShopCard from "../../components/shopping/ShopCard";
import ProductCard from "../../components/shopping/ProductCard";
import ShopOffers from "../../components/shopping/ShopOffers";
import EnquiryForm from "../../components/shopping/EnquiryForm";

import {
  useShoppingResource,
  DetailState,
  DetailPagination,
} from "../../components/shopping/ShoppingDetailShared";

import "../../styles/shopping.css";
import "../../styles/shoppingDetails.css";


function ShopProfile({ shopId }) {
  const [productPage, setProductPage] = useState(1);
  const [offerPage, setOfferPage] = useState(1);

  const loadShop = useCallback(
    (signal) => shoppingApi.getShop(shopId, { signal }),
    [shopId]
  );

  const loadProducts = useCallback(
    (signal) =>
      shoppingApi.getShopProducts(shopId, {
        page: productPage,
        pageSize: 12,
        sort: "newest",
        signal,
      }),
    [shopId, productPage]
  );

  const loadOffers = useCallback(
    (signal) =>
      shoppingApi.getShopOffers(shopId, {
        page: offerPage,
        pageSize: 6,
        sort: "ending_soon",
        signal,
      }),
    [shopId, offerPage]
  );

  const shopResource = useShoppingResource(loadShop);
  const products = useShoppingResource(loadProducts);
  const offers = useShoppingResource(loadOffers);

  const shop = shopResource.data?.shop;

  const relatedShops =
    shopResource.data?.related_shops || [];

  const productItems = products.data?.products || [];
  const offerItems = offers.data?.offers || [];

  if (shopResource.loading || shopResource.error || !shop) {
    return (
      <main className="ls-shopping ls-detail-page">
        <div className="ls-shop-container ls-detail-content">
          <DetailState
            loading={shopResource.loading}
            error={shopResource.error}
            empty="This shop is unavailable."
            onRetry={shopResource.retry}
          />
        </div>
      </main>
    );
  }

  return (
    <main className="ls-shopping ls-detail-page">

      {/* SHOP HERO */}

      <section className="ls-detail-shop-hero">
        <div className="ls-shop-container">

          <nav
            className="ls-listing-breadcrumb"
            aria-label="Breadcrumb"
          >
            <Link to="/">Home</Link>
            <span>/</span>
            <Link to="/shopping">Shopping</Link>
            <span>/</span>
            <Link to="/shopping/shops">Shops</Link>
            <span>/</span>
            <span>{shop.business_name}</span>
          </nav>

          <div className="ls-detail-shop-heading">
            <div
              className="ls-detail-shop-logo"
              aria-hidden="true"
            >
              {(shop.business_name || "S")
                .charAt(0)
                .toUpperCase()}
            </div>

            <div>
              <span className="ls-shop-hero-kicker">
                {shop.category?.name || "LOCAL RETAIL STORE"}
              </span>

              <h1>{shop.business_name}</h1>

              <p>
                📍 {[shop.town, shop.district]
                  .filter(Boolean)
                  .join(", ")}
              </p>

              {shop.tagline && <p>{shop.tagline}</p>}

              <span className="ls-detail-approved">
                ✓ Approved listing
              </span>
            </div>
          </div>
        </div>
      </section>


      <div className="ls-shop-container ls-detail-content">

        {/* SHOP INFORMATION */}

        <div className="ls-detail-shop-info-grid">

          <section className="ls-detail-panel">
            <span className="ls-shop-eyebrow">
              ABOUT THE RETAILER
            </span>

            <h2>About this shop</h2>

            <p className="ls-detail-description">
              {shop.description ||
                "No shop description available."}
            </p>

            <div className="ls-shop-tags">
              {shop.store_pickup_available && (
                <span>Store pickup available</span>
              )}

              {shop.home_delivery_available && (
                <span>Home delivery available</span>
              )}

              {shop.established_year && (
                <span>
                  Established {shop.established_year}
                </span>
              )}
            </div>
          </section>

          <section className="ls-detail-panel">
            <span className="ls-shop-eyebrow">
              STORE INFORMATION
            </span>

            <h2>Location & hours</h2>

            <dl className="ls-detail-specifications">
              <dt>Address</dt>
              <dd>{shop.address || "Not provided"}</dd>

              <dt>Town</dt>
              <dd>{shop.town || "Not provided"}</dd>

              <dt>District</dt>
              <dd>{shop.district}</dd>

              <dt>Pincode</dt>
              <dd>{shop.pincode || "Not provided"}</dd>

              <dt>Business hours</dt>
              <dd>
                {shop.opening_time && shop.closing_time
                  ? `${shop.opening_time.slice(0, 5)} – ${shop.closing_time.slice(0, 5)}`
                  : "Contact the retailer through an enquiry"}
              </dd>
            </dl>
          </section>
        </div>


        {/* COMPLETE PRODUCT CATALOGUE */}

        <section className="ls-shop-section">
          <div className="ls-shop-section-heading">
            <div>
              <span className="ls-shop-eyebrow">
                SHOP CATALOGUE
              </span>

              <h2>Products from this shop</h2>

              <p>
                Browse products currently published by this retailer.
              </p>
            </div>

            {!products.loading && !products.error && (
              <span className="ls-shop-result-count">
                {products.data?.count || 0} products
              </span>
            )}
          </div>

          {products.loading ||
          products.error ||
          !productItems.length ? (
            <DetailState
              loading={products.loading}
              error={products.error}
              empty="No published products available yet."
              onRetry={products.retry}
            />
          ) : (
            <div className="ls-shop-product-grid">
              {productItems.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  to={`/shopping/products/${product.id}`}
                />
              ))}
            </div>
          )}

          <DetailPagination
            page={productPage}
            data={products.data}
            onChange={setProductPage}
          />
        </section>


        {/* SHOP OFFERS */}

        <section className="ls-shop-section">
          <div className="ls-shop-section-heading">
            <div>
              <span className="ls-shop-eyebrow">
                SPECIAL PROMOTIONS
              </span>

              <h2>Current shop offers</h2>
            </div>
          </div>

          {offers.loading ||
          offers.error ||
          !offerItems.length ? (
            <DetailState
              loading={offers.loading}
              error={offers.error}
              empty="No current offers from this retailer."
              onRetry={offers.retry}
            />
          ) : (
            <ShopOffers offers={offerItems} />
          )}

          <DetailPagination
            page={offerPage}
            data={offers.data}
            onChange={setOfferPage}
          />
        </section>


        {/* GENERAL SHOP ENQUIRY */}

        <div className="ls-detail-enquiry-section">
          <EnquiryForm shopId={shop.id} />
        </div>


        {/* RELATED SHOPS */}

        {relatedShops.length > 0 && (
          <section className="ls-shop-section">
            <div className="ls-shop-section-heading">
              <div>
                <span className="ls-shop-eyebrow">
                  EXPLORE MORE
                </span>

                <h2>Related retail shops</h2>
              </div>
            </div>

            <div className="ls-shop-store-grid">
              {relatedShops.map((item) => (
                <ShopCard
                  key={item.id}
                  shop={item}
                  to={`/shopping/shops/${item.id}`}
                />
              ))}
            </div>
          </section>
        )}

        <p className="ls-shop-disclaimer">
          Store details and product availability may change.
          Administrative approval is not a guarantee of retailer quality.
        </p>
      </div>
    </main>
  );
}

export default function ShopDetails() {
  const { shopId } = useParams();

  return (
    <ShopProfile
      key={shopId}
      shopId={shopId}
    />
  );
}