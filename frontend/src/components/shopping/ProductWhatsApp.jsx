import { formatShoppingPrice } from "./ProductCard";

export default function ProductWhatsApp({
  product,
  phone
}) {

  const number = String(phone || "").trim();

  if (!/^[6-9][0-9]{9}$/.test(number)) {
    return null;
  }

  const productUrl = new URL(
    `/shopping/products/${encodeURIComponent(product.id)}`,
    window.location.origin
  ).href;

  const price = formatShoppingPrice(
    product.selling_price ??
    product.discounted_price ??
    product.price
  );

  const location = [
    product.town,
    product.district
  ].filter(Boolean).join(", ");

  const message = [
    "Johar! " + String.fromCodePoint(0x1F64F),
    "I found your product on LocalSetu.",
    "",
    `Product: ${product.name}`,
    `Shop: ${product.shop_name}`,
    `Price: ${price}`,
    location ? `Location: ${location}` : "",
    "",
    product.stock_status === "out_of_stock"
      ? "When will this product be available again?"
      : "Is this product available? Please share more details.",
    "",
    `Product link: ${productUrl}`
  ].join("\n");

  const url =
    `https://wa.me/91${number}?text=` +
    encodeURIComponent(message);

  return (
    <div className="ls-product-whatsapp-panel">

      <div className="ls-whatsapp-heading">

        <div className="ls-whatsapp-symbol">

          <svg
            width="28"
            height="28"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.9"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M21 11.5a9 9 0 0 1-9 9 9 9 0 0 1-4-.94L3 21l1.45-5A9 9 0 1 1 21 11.5z"/>
            <path d="M8 10h8M8 14h5"/>
          </svg>

        </div>

        <div>
          <strong>Interested in this product?</strong>

          <p>
            Ask {product.shop_name} about availability,
            delivery or pricing.
          </p>
        </div>

      </div>

      <a
        href={url}
        target="_blank"
        rel="noopener noreferrer"
        className="ls-product-whatsapp-button"
        aria-label={`Enquire about ${product.name} on WhatsApp`}
      >

        <svg
          width="21"
          height="21"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.9"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M21 11.5a9 9 0 0 1-9 9 9 9 0 0 1-4-.94L3 21l1.45-5A9 9 0 1 1 21 11.5z"/>
          <path d="M8 10h8M8 14h5"/>
        </svg>

        Enquire on WhatsApp

        <span aria-hidden="true">&#8599;</span>

      </a>

      <small className="ls-whatsapp-disclaimer">
        Opens WhatsApp with a prefilled message.
        You can edit it before sending.
      </small>

    </div>
  );
}
