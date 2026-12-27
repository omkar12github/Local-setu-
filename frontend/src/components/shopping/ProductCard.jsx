import SaveProductButton from "./SaveProductButton.jsx";
import "../../styles/premiumProductCards.css";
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


function ProductGallery({ product, to }) {
  const [active, setActive] = useState(0);
  const [failed, setFailed] = useState([]);

  const images = Array.isArray(product.images)
    ? [...product.images]
        .sort((a, b) => a.slot - b.slot)
        .map(item => ({
          ...item,
          url: shoppingImageUrl(item.public_url)
        }))
        .filter(item =>
          item.url && !failed.includes(item.url)
        )
    : [];

  const index = Math.min(
    active,
    Math.max(0, images.length - 1)
  );

  const image = images[index];

  const picture = image ? (
    <img
      key={image.url}
      src={image.url}
      alt={image.alt_text || product.name}
      loading="lazy"
      decoding="async"
      className="ls-product-photo"
      onError={() => {
        setFailed(previous => [...previous, image.url]);
      }}
    />
  ) : (
    <div className="ls-product-placeholder">
      <span aria-hidden="true">&#128230;</span>
      <small>Product image unavailable</small>
    </div>
  );

  return (
    <>
      {to ? (
        <Link
          to={to}
          className="ls-product-photo-link"
          aria-label={`View ${product.name}`}
        >
          {picture}
        </Link>
      ) : picture}

      {images.length > 1 && (
        <div
          className="ls-product-photo-controls"
          role="group"
          aria-label="Product photographs"
        >
          <button
            type="button"
            aria-label="Previous product image"
            onClick={() =>
              setActive(
                (index - 1 + images.length) % images.length
              )
            }
          >
            &#8249;
          </button>

          <span aria-live="polite">
            {index + 1} / {images.length}
          </span>

          <button
            type="button"
            aria-label="Next product image"
            onClick={() =>
              setActive((index + 1) % images.length)
            }
          >
            &#8250;
          </button>
        </div>
      )}
    </>
  );
}

export default function ProductCard({
  product,
  to,
  saved = false,
  saving = false,
  onToggleSave,
}) {

  const sellingPrice =
    product.selling_price ??
    product.discounted_price ??
    product.price;

  const original = Number(product.price);
  const current = Number(sellingPrice);

  const hasDiscount =
    product.price != null &&
    product.price !== "" &&
    sellingPrice != null &&
    sellingPrice !== "" &&
    Number.isFinite(original) &&
    Number.isFinite(current) &&
    original > current &&
    current >= 0;

  const savings = hasDiscount
    ? original - current
    : 0;

  const discount = hasDiscount
    ? Math.floor((savings / original) * 100)
    : 0;

  const stockLabels = {
    in_stock: "In stock",
    out_of_stock: "Out of stock",
    on_request: "On request"
  };

  const stock = Object.prototype.hasOwnProperty.call(
    stockLabels,
    product.stock_status
  )
    ? product.stock_status
    : "unknown";

  const location = [
    product.town,
    product.district
  ].filter(Boolean).join(", ");

  return (
    <article className="ls-shop-product-card ls-premium-product">

      <div className="ls-product-visual">

        <ProductGallery
          key={product.id}
          product={product}
          to={to}
        />

        {discount > 0 && (
          <span className="ls-product-discount">
            {discount}% OFF
          </span>
        )}

        {!onToggleSave && (
          <SaveProductButton
            productId={product.id}
            productName={product.name}
            compact
          />
        )}

        {onToggleSave && (
          <button
            type="button"
            className={
              "ls-product-wishlist" +
              (saved ? " ls-product-saved" : "")
            }
            disabled={saving}
            aria-pressed={saved}
            aria-label={
              saved
                ? `Remove ${product.name} from wishlist`
                : `Save ${product.name} to wishlist`
            }
            onClick={() => onToggleSave(product.id)}
          >
            <svg
              width="22"
              height="22"
              viewBox="0 0 24 24"
              fill={saved ? "currentColor" : "none"}
              stroke="currentColor"
              strokeWidth="1.9"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78L12 21.23l8.84-8.84a5.5 5.5 0 0 0 0-7.78z"/>
            </svg>
          </button>
        )}

      </div>

      <div className="ls-product-body">

        <div className="ls-product-topline">

          <span className="ls-product-category">
            {product.category_name || "Local product"}
          </span>

          <span className={`ls-product-stock ls-${stock}`}>
            <span aria-hidden="true" />
            {stockLabels[stock] || "Check availability"}
          </span>

        </div>

        {product.brand && (
          <span className="ls-product-brand">
            {product.brand}
          </span>
        )}

        <h3 className="ls-product-title">
          {to ? (
            <Link to={to}>
              {product.name}
            </Link>
          ) : product.name}
        </h3>

        {product.shop_name && (
          <div className="ls-product-seller">

            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M3 10v11h18V10M3 3h18l2 7H1L3 3z"/>
              <path d="M9 21v-7h6v7"/>
            </svg>

            {product.shop_id ? (
              <Link to={`/shopping/shops/${product.shop_id}`}>
                {product.shop_name}
              </Link>
            ) : (
              <span>{product.shop_name}</span>
            )}

          </div>
        )}

        {location && (
          <p className="ls-product-location">
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              aria-hidden="true"
            >
              <path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0z"/>
              <circle cx="12" cy="10" r="2.5"/>
            </svg>

            {location}
          </p>
        )}

        <div className="ls-product-pricing">

          <div className="ls-product-price-line">

            <strong>
              {formatShoppingPrice(sellingPrice)}
            </strong>

            {hasDiscount && (
              <del>
                {formatShoppingPrice(product.price)}
              </del>
            )}

          </div>

          {hasDiscount && (
            <span className="ls-product-savings">
              You save {formatShoppingPrice(savings)}
            </span>
          )}

        </div>

        {to ? (
          <div className="ls-product-actions">

            <Link
              to={to}
              className="ls-product-view"
            >
              View Product
              <span aria-hidden="true">&#8594;</span>
            </Link>

            <Link
              to={`/shopping/products/${product.id}#product-enquiry`}
              className="ls-product-enquiry"
              aria-label={`Enquire about ${product.name}`}
              title="Send enquiry"
            >
              <svg
                width="21"
                height="21"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M21 11.5a9 9 0 0 1-9 9 9 9 0 0 1-4-.94L3 21l1.45-5A9 9 0 1 1 21 11.5z"/>
                <path d="M8 10h8M8 14h5"/>
              </svg>
            </Link>

          </div>
        ) : (
          <details className="ls-shop-details">

            <summary>Product information</summary>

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
