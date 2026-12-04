import { useState } from "react";
import { Link } from "react-router-dom";
import { shoppingImageUrl } from "../../services/shoppingApi";

const currencyFormatter = new Intl.NumberFormat(
  "en-IN",
  {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }
);

export function formatShoppingPrice(value) {
  if (value === null || value === undefined || value === "") {
    return "Price on request";
  }

  const amount = Number(value);

  return Number.isFinite(amount)
    ? currencyFormatter.format(amount)
    : "Price on request";
}

export default function ProductCard({
  product,
  to,
  saved = false,
  saving = false,
  onToggleSave,
}) {
  const images = Array.isArray(product.images)
    ? [...product.images].sort((a, b) => a.slot - b.slot)
    : [];

  const image = images[0];

  const imageUrl = shoppingImageUrl(
    image?.public_url
  );

  const [failedImage, setFailedImage] = useState("");

  const discount = Number(
    product.discount_percentage || 0
  );

  const hasDiscount =
    product.discounted_price !== null &&
    product.discounted_price !== undefined &&
    Number(product.discounted_price) < Number(product.price);

  const stockLabels = {
    in_stock: "In stock",
    out_of_stock: "Out of stock",
    on_request: "On request",
  };

  return (
    <article className="ls-shop-product-card">
      <div className="ls-shop-product-image">
        {imageUrl && failedImage !== imageUrl ? (
          <img
            src={imageUrl}
            alt={image.alt_text || product.name}
            loading="lazy"
            decoding="async"
            onError={() => setFailedImage(imageUrl)}
          />
        ) : (
          <div className="ls-shop-image-placeholder">
            <span aria-hidden="true">📦</span>
            <small>Product image unavailable</small>
          </div>
        )}

        {hasDiscount && discount > 0 && (
          <span className="ls-shop-discount">
            {discount}% OFF
          </span>
        )}

        {onToggleSave && (
          <button
            type="button"
            className={`ls-shop-save-button ${
              saved ? "is-saved" : ""
            }`}
            disabled={saving}
            aria-pressed={saved}
            aria-label={
              saved ? "Remove saved product" : "Save product"
            }
            onClick={() => onToggleSave(product.id)}
          >
            {saved ? "♥" : "♡"}
          </button>
        )}
      </div>

      <div className="ls-shop-card-body">
        <span className="ls-shop-eyebrow">
          {product.category_name || "Local product"}
        </span>

        <h3>{product.name}</h3>

        <p className="ls-shop-location">
          {product.shop_name}
        </p>

        <p className="ls-shop-location">
          {[product.town, product.district]
            .filter(Boolean)
            .join(", ")}
        </p>

        <div className="ls-shop-price-row">
          <strong>
            {formatShoppingPrice(
              product.selling_price ??
              product.discounted_price ??
              product.price
            )}
          </strong>

          {hasDiscount && (
            <del>
              {formatShoppingPrice(product.price)}
            </del>
          )}
        </div>

        <span
          className={`ls-shop-stock ${
            product.stock_status || "on_request"
          }`}
        >
          {stockLabels[product.stock_status] || "Check availability"}
        </span>

        {to ? (
          <Link
            to={to}
            className="ls-shop-outline-button"
          >
            View product →
          </Link>
        ) : (
          <details className="ls-shop-details">
            <summary>Product information</summary>

            {product.brand && (
              <p>Brand: {product.brand}</p>
            )}

            <p>
              {product.description ||
                "No additional product information."}
            </p>
          </details>
        )}
      </div>
    </article>
  );
}