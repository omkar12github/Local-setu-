
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { shoppingImageUrl } from "../../services/shoppingApi";

export default function ProductGallery({
  images = [],
  productName = "Product",
}) {
  const [selectedSlot, setSelectedSlot] = useState(null);
  const [failed, setFailed] = useState([]);
  const [open, setOpen] = useState(false);

  const dialogRef = useRef(null);
  const touchRef = useRef(null);
  const triggerRef = useRef(null);

  const photos = (Array.isArray(images) ? [...images] : [])
    .sort((a, b) => a.slot - b.slot)
    .map(image => ({
      ...image,
      url: shoppingImageUrl(image.public_url)
    }))
    .filter(image => image.url && !failed.includes(image.url));

  const selected =
    photos.find(image => image.slot === selectedSlot) ||
    photos[0];

  const index = selected ? photos.indexOf(selected) : 0;

  function move(direction) {
    if (photos.length < 2) return;

    const next =
      (index + direction + photos.length) % photos.length;

    setSelectedSlot(photos[next].slot);
  }

  function markFailed(url) {
    setFailed(previous =>
      previous.includes(url)
        ? previous
        : [...previous, url]
    );

    if (photos.length <= 1) {
      setOpen(false);
    }
  }

  useEffect(() => {
    if (!open) return;

    const dialog = dialogRef.current;

    if (!dialog) return;

    const previousOverflow = document.body.style.overflow;

    if (!dialog.open) dialog.showModal();

    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = previousOverflow;

      if (dialog.open) dialog.close();

      triggerRef.current?.focus({preventScroll: true});
    };
  }, [open]);

  function handleKeyboard(event) {
    if (event.key === "ArrowRight") {
      event.preventDefault();
      move(1);
    }

    if (event.key === "ArrowLeft") {
      event.preventDefault();
      move(-1);
    }
  }

  function handleTouchStart(event) {
    if (event.touches.length !== 1) {
      touchRef.current = null;
      return;
    }

    touchRef.current = {
      x: event.touches[0].clientX,
      y: event.touches[0].clientY
    };
  }

  function handleTouchEnd(event) {
    if (!touchRef.current) return;

    const dx =
      event.changedTouches[0].clientX - touchRef.current.x;

    const dy =
      event.changedTouches[0].clientY - touchRef.current.y;

    touchRef.current = null;

    if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy)) {
      move(dx < 0 ? 1 : -1);
    }
  }

  return (
    <div className="ls-detail-gallery ls-premium-gallery">

      <div className="ls-detail-main-image">

        {selected ? (
          <button
            type="button"
            className="ls-product-zoom-trigger"
            ref={triggerRef}
            onClick={() => setOpen(true)}
            aria-label={`Open fullscreen gallery for ${productName}`}
          >

            <img
              key={selected.url}
              src={selected.url}
              alt={selected.alt_text || productName}
              onError={() => markFailed(selected.url)}
              decoding="async"
            />

            <span className="ls-product-zoom-icon">
              <svg
                width="22"
                height="22"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                aria-hidden="true"
              >
                <circle cx="10" cy="10" r="7"/>
                <path d="M15 15l6 6M7 10h6M10 7v6"/>
              </svg>
            </span>

            <span className="ls-gallery-counter">
              {index + 1} / {photos.length}
            </span>

          </button>
        ) : (
          <div className="ls-shop-image-placeholder">
            <span aria-hidden="true">&#128230;</span>
            <small>Product image unavailable</small>
          </div>
        )}

      </div>

      {photos.length > 1 && (
        <div className="ls-detail-thumbnails">

          {photos.map((image, position) => (
            <button
              type="button"
              key={image.id || image.slot}
              className={
                selected?.slot === image.slot
                  ? "is-selected"
                  : ""
              }
              aria-label={`View product photo ${position + 1}`}
              aria-pressed={selected?.slot === image.slot}
              onClick={() => setSelectedSlot(image.slot)}
            >
              <img
                src={image.url}
                alt=""
                loading="lazy"
                onError={() => markFailed(image.url)}
              />
            </button>
          ))}

        </div>
      )}

      {open && selected && createPortal(
        <dialog
          className="ls-product-lightbox"
          ref={dialogRef}
          aria-label={`${productName} fullscreen photographs`}
          onKeyDown={handleKeyboard}
          onCancel={event => {
            event.preventDefault();
            setOpen(false);
          }}
        >

          <div className="ls-product-lightbox-header">

            <div>
              <strong>{productName}</strong>

              <span aria-live="polite">
                Image {index + 1} of {photos.length}
              </span>
            </div>

            <button
              type="button"
              className="ls-product-lightbox-close"
              aria-label="Close gallery"
              onClick={() => setOpen(false)}
              autoFocus
            >
              &times;
            </button>

          </div>

          <div
            className="ls-product-lightbox-stage"
            onTouchStart={handleTouchStart}
            onTouchEnd={handleTouchEnd}
            onTouchCancel={() => {
              touchRef.current = null;
            }}
            onClick={event => {
              if (event.target === event.currentTarget) {
                setOpen(false);
              }
            }}
          >

            {photos.length > 1 && (
              <button
                type="button"
                className="ls-lightbox-arrow ls-lightbox-left"
                onClick={() => move(-1)}
                aria-label="Previous photograph"
              >
                &#8249;
              </button>
            )}

            <img
              key={selected.url}
              src={selected.url}
              alt={selected.alt_text || productName}
              onError={() => markFailed(selected.url)}
              draggable="false"
            />

            {photos.length > 1 && (
              <button
                type="button"
                className="ls-lightbox-arrow ls-lightbox-right"
                onClick={() => move(1)}
                aria-label="Next photograph"
              >
                &#8250;
              </button>
            )}

          </div>

        </dialog>,
        document.body
      )}

    </div>
  );
}
