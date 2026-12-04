import { Link } from "react-router-dom";

export default function ShopCard({
  shop,
  to,
}) {
  const name = shop.business_name || "Retail shop";

  return (
    <article className="ls-shop-card">
      <div className="ls-shop-store-cover">
        <span className="ls-shop-store-initial">
          {name.charAt(0).toUpperCase()}
        </span>

        <span className="ls-shop-approved-label">
          ✓ Approved listing
        </span>
      </div>

      <div className="ls-shop-card-body">
        <span className="ls-shop-eyebrow">
          {shop.category?.name || "Retail shop"}
        </span>

        <h3>{name}</h3>

        <p className="ls-shop-location">
          📍 {[shop.town, shop.district]
            .filter(Boolean)
            .join(", ")}
        </p>

        <p className="ls-shop-description">
          {shop.tagline ||
            shop.description ||
            "Discover products from this local shop."}
        </p>

        <div className="ls-shop-tags">
          {shop.store_pickup_available && (
            <span>Store pickup</span>
          )}

          {shop.home_delivery_available && (
            <span>Home delivery</span>
          )}
        </div>

        {to ? (
          <Link
            to={to}
            className="ls-shop-outline-button"
          >
            View shop →
          </Link>
        ) : (
          <details className="ls-shop-details">
            <summary>Shop information</summary>

            <p>
              {shop.description || "No additional description."}
            </p>

            {shop.address && (
              <p>Address: {shop.address}</p>
            )}

            {shop.opening_time && shop.closing_time && (
              <p>
                Hours: {shop.opening_time.slice(0, 5)}
                {" – "}
                {shop.closing_time.slice(0, 5)}
              </p>
            )}
          </details>
        )}
      </div>
    </article>
  );
}