import { useState } from "react";
import { shoppingImageUrl } from "../../services/shoppingApi";

export default function ProductGallery({
  images = [],
  productName = "Product",
}) {
  const [selectedSlot, setSelectedSlot] = useState(null);
  const [failed, setFailed] = useState([]);

  const photos = [...images]
    .sort((a, b) => a.slot - b.slot)
    .map((image) => ({
      ...image,
      url: shoppingImageUrl(image.public_url),
    }))
    .filter((image) => image.url);

  const selected =
    photos.find((image) => image.slot === selectedSlot) ||
    photos[0];

  function markFailed(url) {
    setFailed((previous) =>
      previous.includes(url)
        ? previous
        : [...previous, url]
    );
  }

  return (
    <div className="ls-detail-gallery">
      <div className="ls-detail-main-image">
        {selected && !failed.includes(selected.url) ? (
          <img
            src={selected.url}
            alt={selected.alt_text || productName}
            onError={() => markFailed(selected.url)}
          />
        ) : (
          <div className="ls-shop-image-placeholder">
            <span aria-hidden="true">📦</span>
            <small>Product image unavailable</small>
          </div>
        )}
      </div>

      {photos.length > 1 && (
        <div className="ls-detail-thumbnails">
          {photos.map((image) => (
            <button
              type="button"
              key={image.id}
              className={
                selected?.slot === image.slot
                  ? "is-selected"
                  : ""
              }
              aria-label={`View product photo ${image.slot}`}
              aria-pressed={selected?.slot === image.slot}
              onClick={() => setSelectedSlot(image.slot)}
            >
              {!failed.includes(image.url) ? (
                <img
                  src={image.url}
                  alt={image.alt_text || `Photo ${image.slot}`}
                  onError={() => markFailed(image.url)}
                />
              ) : (
                <span>📦</span>
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}