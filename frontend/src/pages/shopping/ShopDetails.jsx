import { ReportListing } from "../../components/LaunchTools.jsx";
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
import "../../styles/premiumShopProfiles.css";
import BusinessStatus from "../../components/BusinessStatus.jsx";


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

      <section className="ls-detail-shop-hero ls-storefront-hero">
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

              <div className="ls-storefront-status">
                <BusinessStatus
                  opening={shop.opening_time}
                  closing={shop.closing_time}
                />
              </div>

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

        <div className="ls-shop-container">

          <div className="ls-storefront-actions">

            <a
              href="#shop-catalogue"
              className="ls-storefront-primary"
            >
              &#128717; Browse Products
            </a>

            <a
              href="#shop-offers"
              className="ls-storefront-secondary"
            >
              &#127991; Current Offers
            </a>

            <a
              href="#shop-enquiry"
              className="ls-storefront-secondary"
            >
              Send Enquiry &#8594;
            </a>

          </div>

          <div className="ls-storefront-stats">

            <div>
              <strong>
                {products.loading || products.error
                  ? "--"
                  : products.data?.count ?? 0}
              </strong>
              <span>Products</span>
            </div>

            <div>
              <strong>
                {offers.loading || offers.error
                  ? "--"
                  : offers.data?.count ?? 0}
              </strong>
              <span>Active Offers</span>
            </div>

            <div>
              <strong>
                {shop.store_pickup_available
                  ? "Available"
                  : "Not listed"}
              </strong>
              <span>Store Pickup</span>
            </div>

            <div>
              <strong>
                {shop.home_delivery_available
                  ? "Available"
                  : "Not listed"}
              </strong>
              <span>Home Delivery</span>
            </div>

          </div>

        </div>

      </section>


      <div className="ls-shop-container ls-detail-content">


        <section
          className="ls-storefront-contact"
          aria-label="Retailer contact options"
        >

          <div className="ls-storefront-contact-title">

            <span>CONNECT WITH THE RETAILER</span>

            <h2>Contact this shop</h2>

          </div>

          <div className="ls-storefront-contact-buttons">

            {shop.phone &&
              /^[6-9][0-9]{9}$/.test(shop.phone) && (
              <a
                href={`tel:+91${shop.phone}`}
                className="ls-store-call"
              >
                &#9742; Call Now
              </a>
            )}

            {shop.contact_whatsapp &&
              /^[6-9][0-9]{9}$/.test(shop.contact_whatsapp) && (
              <a
                href={
                  `https://wa.me/91${shop.contact_whatsapp}?text=` +
                  encodeURIComponent(
                    `Johar! I found ${shop.business_name} on LocalSetu. ` +
                    "I would like to enquire about your products."
                  )
                }
                target="_blank"
                rel="noopener noreferrer"
                className="ls-store-whatsapp"
              >
                WhatsApp
              </a>
            )}

            {shop.address && (
              <a
                href={
                  "https://www.google.com/maps/dir/?api=1&destination=" +
                  encodeURIComponent(
                    [
                      shop.business_name,
                      shop.address,
                      shop.town,
                      shop.district,
                      "Jharkhand",
                      "India"
                    ].filter(Boolean).join(", ")
                  )
                }
                target="_blank"
                rel="noopener noreferrer"
                className="ls-store-directions"
              >
                &#128205; Directions
              </a>
            )}

            <a
              href="#shop-enquiry"
              className="ls-store-enquiry"
            >
              Send Enquiry &#8594;
            </a>

          </div>

        </section>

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

        <section id="shop-catalogue" className="ls-shop-section ls-storefront-section">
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

        <section id="shop-offers" className="ls-shop-section ls-storefront-section">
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

        <div id="shop-enquiry" className="ls-detail-enquiry-section">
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
      <ReportListing />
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
