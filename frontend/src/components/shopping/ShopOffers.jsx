function formatOfferDate(value) {
  if (!value) return "";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "";

  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  }).format(date);
}

export default function ShopOffers({
  offers = [],
}) {
  return (
    <div className="ls-shop-offer-grid">
      {offers.map((offer) => (
        <article
          className="ls-shop-offer-card"
          key={offer.id}
        >
          <span className="ls-shop-offer-label">
            SPECIAL SHOP OFFER
          </span>

          <h3>{offer.title}</h3>

          <strong>{offer.shop_name}</strong>

          <p>{offer.description}</p>

          <div className="ls-shop-offer-expiry">
            Valid until {formatOfferDate(offer.ends_at)}
          </div>

          {offer.terms_and_conditions && (
            <details>
              <summary>Terms and conditions</summary>

              <p>{offer.terms_and_conditions}</p>
            </details>
          )}
        </article>
      ))}
    </div>
  );
}