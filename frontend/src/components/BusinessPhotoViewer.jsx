import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import "../styles/businessPhotoViewer.css";

function GalleryImage({ src, alt, className, eager = false }) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <span className="ls-photo-unavailable">
        Image unavailable
      </span>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      className={className}
      loading={eager ? "eager" : "lazy"}
      decoding="async"
      draggable="false"
      onError={() => setFailed(true)}
    />
  );
}

export default function BusinessPhotoViewer({
  images,
  businessName
}) {
  const [active, setActive] = useState(0);
  const [open, setOpen] = useState(false);

  const dialogRef = useRef(null);
  const touchStart = useRef(null);
  const triggerRef = useRef(null);

  const total = images.length;

  function previous() {
    setActive(index => (index - 1 + total) % total);
  }

  function next() {
    setActive(index => (index + 1) % total);
  }

  function openViewer(index, event) {
    triggerRef.current = event.currentTarget;
    setActive(index);
    setOpen(true);
  }

  function closeViewer() {
    setOpen(false);
  }

  useEffect(() => {
    if (!open) return;

    const dialog = dialogRef.current;

    if (!dialog) return;

    const oldOverflow = document.body.style.overflow;

    if (!dialog.open) {
      dialog.showModal();
    }

    document.body.style.overflow = "hidden";

    function handleKeyboard(event) {
      if (event.key === "ArrowRight") {
        event.preventDefault();
        setActive(index => (index + 1) % total);
      }

      if (event.key === "ArrowLeft") {
        event.preventDefault();
        setActive(index => (index - 1 + total) % total);
      }

      if (event.key === "Home") {
        event.preventDefault();
        setActive(0);
      }

      if (event.key === "End") {
        event.preventDefault();
        setActive(total - 1);
      }
    }

    dialog.addEventListener("keydown", handleKeyboard);

    return () => {
      dialog.removeEventListener("keydown", handleKeyboard);

      document.body.style.overflow = oldOverflow;

      if (dialog.open) {
        dialog.close();
      }

      triggerRef.current?.focus({ preventScroll: true });
    };

  }, [open, total]);

  function handleTouchStart(event) {
    if (event.touches.length !== 1) {
      touchStart.current = null;
      return;
    }

    touchStart.current = {
      x: event.touches[0].clientX,
      y: event.touches[0].clientY
    };
  }

  function handleTouchEnd(event) {
    if (!touchStart.current || total < 2) return;

    const dx =
      event.changedTouches[0].clientX - touchStart.current.x;

    const dy =
      event.changedTouches[0].clientY - touchStart.current.y;

    touchStart.current = null;

    if (Math.abs(dx) < 55 || Math.abs(dx) <= Math.abs(dy)) {
      return;
    }

    if (dx < 0) {
      next();
    } else {
      previous();
    }
  }

  if (!total) return null;

  return (
    <>
      <div className={`ls-photo-grid ls-photo-count-${total}`}>

        {images.map((image, index) => (
          <button
            type="button"
            key={image.id}
            className="ls-photo-tile"
            onClick={event => openViewer(index, event)}
            aria-label={`View ${businessName} photo ${index + 1}`}
          >
            <GalleryImage
              src={image.url}
              alt={`${businessName} photograph ${index + 1}`}
              className="ls-gallery-image"
            />

            <span className="ls-photo-overlay">

              <span className="ls-photo-number">
                {String(index + 1).padStart(2, "0")}
              </span>

              <span className="ls-photo-expand">
                <svg
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth="2"
                  fill="none"
                  aria-hidden="true"
                >
                  <path d="M8 3H3v5M16 3h5v5M3 16v5h5M21 16v5h-5"/>
                </svg>
              </span>

            </span>

          </button>
        ))}

      </div>

      {open && createPortal(
        <dialog
          ref={dialogRef}
          className="ls-photo-dialog"
          aria-label={`${businessName} photo gallery`}
          onCancel={event => {
            event.preventDefault();
            closeViewer();
          }}
        >

          <div className="ls-viewer-header">

            <div className="ls-viewer-title">
              <strong>{businessName}</strong>

              <span aria-live="polite">
                Photo {active + 1} of {total}
              </span>
            </div>

            <button
              type="button"
              className="ls-viewer-close"
              onClick={closeViewer}
              aria-label="Close gallery"
              autoFocus
            >
              &times;
            </button>

          </div>

          <div
            className="ls-viewer-stage"
            onTouchStart={handleTouchStart}
            onTouchEnd={handleTouchEnd}
            onTouchCancel={() => {
              touchStart.current = null;
            }}
            onClick={event => {
              if (event.target === event.currentTarget) {
                closeViewer();
              }
            }}
          >

            {total > 1 && (
              <button
                type="button"
                className="ls-viewer-nav ls-viewer-prev"
                onClick={previous}
                aria-label="Previous photograph"
              >
                &#8249;
              </button>
            )}

            <GalleryImage
              key={images[active].url}
              src={images[active].url}
              alt={`${businessName} photo ${active + 1}`}
              className="ls-viewer-main-image"
              eager
            />

            {total > 1 && (
              <button
                type="button"
                className="ls-viewer-nav ls-viewer-next"
                onClick={next}
                aria-label="Next photograph"
              >
                &#8250;
              </button>
            )}

          </div>

          {total > 1 && (
            <div className="ls-viewer-thumbnails">

              {images.map((image, index) => (
                <button
                  key={image.id}
                  type="button"
                  aria-label={`Select photograph ${index + 1}`}
                  aria-pressed={active === index}
                  onClick={() => setActive(index)}
                  className="ls-viewer-thumbnail"
                >
                  <GalleryImage
                    src={image.url}
                    alt=""
                    className="ls-thumbnail-image"
                  />
                </button>
              ))}

            </div>
          )}

        </dialog>,
        document.body
      )}
    </>
  );
}
