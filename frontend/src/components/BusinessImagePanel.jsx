
import { useEffect, useState } from "react";

import imageApi from "../services/imageApi.js";

import { getAuthError } from "../services/authHelpers.js";

import "../styles/businessImages.css";


// ==========================================
// IMAGE SLOTS
// ==========================================

const slots = [

  {
    id: "logo",
    title: "Business Logo",
    description: "Recommended: square image",
    icon: "🏪",
  },

  {
    id: "cover",
    title: "Cover Photograph",
    description: "Recommended: landscape image",
    icon: "🖼️",
  },

  ...[1, 2, 3, 4].map((number) => ({
    id: `gallery${number}`,
    title: `Gallery Image ${number}`,
    description: "Business or product photograph",
    icon: "📷",
  })),

];


// ==========================================
// BUSINESS IMAGE PANEL
// ==========================================

export default function BusinessImagePanel({
  businessId,
  readOnly = false,
  onReady,
}) {

  const [images, setImages] = useState([]);

  const [businessStatus, setBusinessStatus] = useState("");

  const [loading, setLoading] = useState(true);

  const [busySlot, setBusySlot] = useState("");

  const [revision, setRevision] = useState(0);

  const [error, setError] = useState("");

  const [message, setMessage] = useState("");


// ==========================================
// FETCH BUSINESS IMAGES
// ==========================================

  useEffect(() => {

    let active = true;

    setLoading(true);
    setError("");

    onReady?.(false);

    imageApi.getImages(businessId)

      .then((data) => {

        if (!active) return;

        setImages(data.images);

        setBusinessStatus(
          data.business_status
        );

        onReady?.(
          data.images.every(
            (image) => Boolean(image.preview)
          )
        );

      })

      .catch((err) => {

        if (!active) return;

        setImages([]);

        setError(getAuthError(err));

        onReady?.(false);

      })

      .finally(() => {

        if (active) {
          setLoading(false);
        }

      });

    return () => {
      active = false;
    };

  }, [businessId, revision, onReady]);


// ==========================================
// UPLOAD OR REPLACE IMAGE
// ==========================================

  async function uploadImage(slot, file) {

    if (!file || busySlot || readOnly) {
      return;
    }

    setError("");
    setMessage("");

    if (file.size > 5 * 1024 * 1024) {

      setError(
        "Maximum image size is 5 MB."
      );

      return;

    }

    setBusySlot(slot);

    try {

      const response =
        await imageApi.uploadImage(
          businessId,
          slot,
          file
        );

      setMessage(response.message);

      setBusinessStatus(
        response.business_status
      );

      setRevision(
        (previous) => previous + 1
      );

    } catch (err) {

      setError(getAuthError(err));

    } finally {

      setBusySlot("");

    }
  }


// ==========================================
// REMOVE IMAGE
// ==========================================

  async function removeImage(slot) {

    if (busySlot || readOnly) return;

    const confirmed = window.confirm(
      "Remove this image? Your business will require another approval."
    );

    if (!confirmed) return;

    setBusySlot(slot);
    setError("");
    setMessage("");

    try {

      const response =
        await imageApi.removeImage(
          businessId,
          slot
        );

      setMessage(response.message);

      setBusinessStatus(
        response.business_status
      );

      setRevision(
        (previous) => previous + 1
      );

    } catch (err) {

      setError(getAuthError(err));

    } finally {

      setBusySlot("");

    }
  }


// ==========================================
// MAIN COMPONENT
// ==========================================

  return (

    <section className="bi-panel">

      {/* HEADING */}

      <div className="bi-heading">

        <div>

          <h2>
            {readOnly
              ? "Photographs for Review"
              : "Business Photographs"}
          </h2>

          <p>
            {readOnly
              ? "Review the uploaded business photographs."
              : "Manage your logo, cover and gallery images."}
          </p>

        </div>

        <button
          type="button"
          className="bi-secondary"
          disabled={loading || Boolean(busySlot)}
          onClick={() => {

            onReady?.(false);

            setRevision(
              (previous) => previous + 1
            );

          }}
        >
          ↻ Refresh
        </button>

      </div>


      {/* APPROVAL STATUS */}

      {businessStatus && (

        <p className="bi-status">

          Current listing status:{" "}

          <strong>
            {businessStatus}
          </strong>

        </p>

      )}


      {/* UPLOAD INFORMATION */}

      {!readOnly && (

        <div className="bi-notice">

          Accepted formats: JPG, PNG and WebP.

          Maximum file size: 5 MB per image.

          <br />

          Upload only photographs you have permission
          to publish. Do not upload private documents,
          personal addresses or photographs of people
          without their permission.

          <br />

          All image changes require administrator approval.

        </div>

      )}


      {/* SUCCESS MESSAGE */}

      {message && (

        <div
          className="bi-success"
          role="status"
        >
          {message}
        </div>

      )}


      {/* ERROR MESSAGE */}

      {error && (

        <div
          className="bi-error"
          role="alert"
        >
          {error}
        </div>

      )}


      {/* LOADING STATE */}

      {loading ? (

        <div
          className="bi-loading"
          role="status"
        >
          Loading photographs...
        </div>

      ) : (

        <>

          {readOnly &&
            images.length === 0 &&
            !error && (

              <div className="bi-loading">
                No photographs have been uploaded.
              </div>

            )}


          {/* IMAGE GRID */}

          <div className="bi-image-grid">

            {slots.map((slot) => {

              const image = images.find(
                (item) => item.slot === slot.id
              );

              if (readOnly && !image) {
                return null;
              }

              const busy = busySlot === slot.id;

              return (

                <article
                  key={slot.id}
                  className="bi-image-card"
                >

                  {/* IMAGE PREVIEW */}

                  <div className="bi-preview">

                    {image?.preview ? (

                      <img
                        src={image.preview}
                        alt={slot.title}
                      />

                    ) : (

                      <div className="bi-placeholder">

                        <span>{slot.icon}</span>

                        <p>
                          {image?.preview_error
                            ? "Image unavailable"
                            : "No image uploaded"}
                        </p>

                      </div>

                    )}

                  </div>


                  {/* IMAGE INFORMATION */}

                  <div className="bi-card-content">

                    <h3>{slot.title}</h3>

                    <p>{slot.description}</p>


                    {/* OWNER ACTIONS */}

                    {!readOnly && (

                      <div className="bi-card-actions">

                        <label className="bi-upload">

                          {busy
                            ? "Processing..."
                            : image
                              ? "Replace Image"
                              : "Upload Image"}

                          <input
                            type="file"
                            accept=".jpg,.jpeg,.png,.webp"
                            aria-label={`Upload ${slot.title}`}
                            disabled={Boolean(busySlot)}
                            onChange={(event) => {

                              const file =
                                event.target.files?.[0];

                              event.target.value = "";

                              uploadImage(
                                slot.id,
                                file
                              );

                            }}
                          />

                        </label>


                        {image && (

                          <button
                            type="button"
                            className="bi-remove"
                            disabled={Boolean(busySlot)}
                            onClick={() =>
                              removeImage(slot.id)
                            }
                          >
                            Remove
                          </button>

                        )}

                      </div>

                    )}

                  </div>

                </article>

              );

            })}

          </div>

        </>

      )}

    </section>

  );
}
