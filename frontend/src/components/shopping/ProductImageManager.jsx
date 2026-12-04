import {
  useCallback,
  useEffect,
  useState,
} from "react";

import shoppingApi from "../../services/shoppingApi";

import {
  useShoppingResource,
  useOwnerAction,
  OwnerMessages,
  OwnerState,
} from "./OwnerShoppingShared";


function PrivatePreview({ productId, slot }) {
  const [preview, setPreview] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    let active = true;
    let objectUrl = "";

    setPreview("");
    setError("");

    async function loadImage() {
      try {
        const blob = await shoppingApi.getOwnerProductImage(
          productId,
          slot,
          { signal: controller.signal }
        );

        if (!active) return;

        if (!(blob instanceof Blob)) {
          throw new Error("Invalid image response.");
        }

        objectUrl = URL.createObjectURL(blob);

        setPreview(objectUrl);

      } catch (err) {
        if (!active || controller.signal.aborted) return;

        setError(err.message || "Preview unavailable.");
      }
    }

    loadImage();

    return () => {
      active = false;

      controller.abort();

      if (objectUrl) {
        URL.revokeObjectURL(objectUrl);
      }
    };
  }, [productId, slot]);

  return (
    <div className="os-image-preview">
      {preview ? (
        <img src={preview} alt={`Product photo ${slot}`} />
      ) : (
        <span>{error || "Loading photograph..."}</span>
      )}
    </div>
  );
}


function ImageSlot({
  productId,
  slot,
  image,
  onChanged,
}) {
  const action = useOwnerAction();

  const [file, setFile] = useState(null);
  const [altText, setAltText] = useState(
    image?.alt_text || ""
  );

  async function upload(event) {
    event.preventDefault();

    if (!file) return;

    const saved = await action.run(
      () =>
        shoppingApi.uploadProductImage(
          productId,
          slot,
          file,
          altText
        ),

      "Photograph saved."
    );

    if (saved) onChanged();
  }

  async function remove() {
    if (!window.confirm(`Delete photograph ${slot}?`)) {
      return;
    }

    const deleted = await action.run(
      () =>
        shoppingApi.deleteProductImage(productId, slot),

      "Photograph deleted."
    );

    if (deleted) onChanged();
  }

  return (
    <article className="os-image-card">

      <div className="os-panel-heading">
        <strong>Photograph {slot}</strong>

        <span className="os-small">
          {slot === 1 ? "Main photo" : "Gallery"}
        </span>
      </div>

      {image ? (
        <PrivatePreview
          productId={productId}
          slot={slot}
        />
      ) : (
        <div className="os-image-preview">
          <span>＋ Add photograph</span>
        </div>
      )}

      <form className="os-form" onSubmit={upload}>
        <fieldset disabled={action.busy}>

          <label>
            Select image

            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              required
              onChange={(event) =>
                setFile(event.target.files?.[0] || null)
              }
            />
          </label>

          <label>
            Image description

            <input
              value={altText}
              maxLength={200}
              placeholder="Describe this product photograph"
              onChange={(event) =>
                setAltText(event.target.value)
              }
            />
          </label>

          <button
            type="submit"
            className="os-primary"
            disabled={!file || action.busy}
          >
            {action.busy
              ? "Processing..."
              : image
                ? "Replace photo"
                : "Upload photo"}
          </button>

          {image && (
            <button
              type="button"
              className="os-danger"
              disabled={action.busy}
              onClick={remove}
            >
              Delete photo
            </button>
          )}

        </fieldset>
      </form>

      <OwnerMessages action={action} />
    </article>
  );
}


export default function ProductImageManager({
  productId,
  onClose,
  onChanged,
}) {
  const load = useCallback(
    () => shoppingApi.getOwnerProductImages(productId),
    [productId]
  );

  const resource = useShoppingResource(load);

  const images = resource.data?.images || [];

  function refresh() {
    resource.retry();
    onChanged?.();
  }

  return (
    <section className="os-panel">

      <div className="os-panel-heading">
        <div>
          <h2>Product photographs</h2>

          {!resource.loading && !resource.error && (
            <p>{images.length} of 5 photographs uploaded</p>
          )}
        </div>

        <button type="button" onClick={onClose}>
          Close
        </button>
      </div>

      <p className="os-note">
        JPEG, PNG and WebP images are accepted.
        Maximum upload size is 5 MB per photograph.
        The backend optimizes images automatically.
        Image changes may reset product approval to pending.
      </p>

      <OwnerState resource={resource} />

      {!resource.loading && !resource.error && (
        <div className="os-image-grid">
          {[1, 2, 3, 4, 5].map((slot) => {
            const image = images.find(
              (item) => Number(item.slot) === slot
            );

            return (
              <ImageSlot
                key={`${slot}:${image?.updated_at || "empty"}`}
                productId={productId}
                slot={slot}
                image={image}
                onChanged={refresh}
              />
            );
          })}
        </div>
      )}

    </section>
  );
}