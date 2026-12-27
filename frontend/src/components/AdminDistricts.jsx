import React, {
  useEffect,
  useRef,
  useState
} from "react";

import districtApi, {
  districtImageUrl
} from "../services/districtApi.js";

import "../styles/adminDistricts.css";

export default function AdminDistricts() {

  const [districts, setDistricts] = useState([]);
  const [selected, setSelected] = useState("");
  const [description, setDescription] = useState("");
  const [imageAlt, setImageAlt] = useState("");

  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState("");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const [attempt, setAttempt] = useState(0);

  const fileInput = useRef(null);

  const current = districts.find(
    item => item.slug === selected
  );

  const uploaded = districts.filter(
    item => item.has_image
  ).length;

  useEffect(() => {

    const controller = new AbortController();

    setLoading(true);
    setError("");

    districtApi.getAll(controller.signal)

      .then(data => {

        if (controller.signal.aborted) return;

        if (!Array.isArray(data.results)) {
          throw new Error("Invalid district response.");
        }

        setDistricts(data.results);

        if (data.results.length) {

          const first = data.results[0];

          setSelected(first.slug);
          setDescription(first.description || "");
          setImageAlt(first.image_alt || "");

        }

      })

      .catch(err => {

        if (!controller.signal.aborted) {
          setError(err.message);
        }

      })

      .finally(() => {

        if (!controller.signal.aborted) {
          setLoading(false);
        }

      });

    return () => controller.abort();

  }, [attempt]);

  useEffect(() => {

    if (!file) {
      setPreview("");
      return;
    }

    const url = URL.createObjectURL(file);

    setPreview(url);

    return () => URL.revokeObjectURL(url);

  }, [file]);

  function resetFile() {

    setFile(null);
    setPreview("");

    if (fileInput.current) {
      fileInput.current.value = "";
    }

  }

  function selectDistrict(slug) {

    const item = districts.find(
      district => district.slug === slug
    );

    if (!item || saving) return;

    if (
      file ||
      description !== (current?.description || "") ||
      imageAlt !== (current?.image_alt || "")
    ) {
      if (!window.confirm("Discard unsaved changes?")) {
        return;
      }
    }

    setSelected(slug);
    setDescription(item.description || "");
    setImageAlt(item.image_alt || "");

    resetFile();
    setMessage("");
    setError("");
  }

  function chooseImage(event) {

    const image = event.target.files?.[0];

    if (!image) return;

    setError("");
    setMessage("");

    const allowed = [
      "image/jpeg",
      "image/png",
      "image/webp"
    ];

    if (!allowed.includes(image.type)) {
      resetFile();
      setError("Select a JPG, PNG or WebP image.");
      return;
    }

    if (image.size > 5 * 1024 * 1024) {
      resetFile();
      setError("Maximum image size is 5 MB.");
      return;
    }

    setFile(image);
  }

  function updateRecord(record) {

    setDistricts(previous =>
      previous.map(item =>
        item.slug === record.slug
          ? record
          : item
      )
    );

    setDescription(record.description || "");
    setImageAlt(record.image_alt || "");

    resetFile();
  }

  async function saveDistrict(event) {

    event.preventDefault();

    if (!current || saving) return;

    setSaving(true);
    setError("");
    setMessage("");

    try {

      const form = new FormData();

      form.append("description", description);
      form.append("image_alt", imageAlt);

      if (file) {
        form.append("image", file);
      }

      const response = await districtApi.update(
        current.slug,
        form
      );

      updateRecord(response.district);

      setMessage("District updated successfully.");

    } catch (err) {

      setError(err.message || "Unable to save district.");

    } finally {

      setSaving(false);

    }
  }

  async function removeImage() {

    if (!current?.has_image || saving) return;

    const confirmDelete = window.confirm(
      `Remove the photograph for ${current.district}? ` +
      "Any unsaved edits will also be discarded."
    );

    if (!confirmDelete) return;

    setSaving(true);
    setError("");
    setMessage("");

    try {

      const response = await districtApi.removeImage(
        current.slug
      );

      updateRecord(response.district);

      setMessage("Photograph removed successfully.");

    } catch (err) {

      setError(err.message || "Image removal failed.");

    } finally {

      setSaving(false);

    }
  }

  if (loading) {
    return (
      <section className="dm-panel">
        Loading district information...
      </section>
    );
  }

  return (
    <div className="dm-wrapper">

      <div className="dm-heading">
        <span>JHARKHAND MANAGEMENT</span>

        <h2>District Management</h2>

        <p>
          Manage district photographs and local information.
        </p>
      </div>

      <div className="dm-stats">

        <div>
          <small>Total Districts</small>
          <strong>{districts.length}</strong>
        </div>

        <div>
          <small>Photos Uploaded</small>
          <strong>{uploaded}</strong>
        </div>

        <div>
          <small>Photos Pending</small>
          <strong>{districts.length - uploaded}</strong>
        </div>

      </div>

      {error && (
        <div className="dm-error" role="alert">
          {error}

          {!districts.length && (
            <button
              type="button"
              onClick={() => setAttempt(value => value + 1)}
            >
              Retry
            </button>
          )}
        </div>
      )}

      {message && (
        <div className="dm-success" role="status">
          {message}
        </div>
      )}

      {current && (
        <form className="dm-panel" onSubmit={saveDistrict}>

          <label htmlFor="dm-district">
            Select District
          </label>

          <select
            id="dm-district"
            value={selected}
            disabled={saving}
            onChange={event =>
              selectDistrict(event.target.value)
            }
          >
            {districts.map(item => (
              <option key={item.slug} value={item.slug}>
                {item.district}
                {item.has_image ? " - Uploaded" : " - Pending"}
              </option>
            ))}
          </select>

          <div className="dm-preview">

            {preview || current.image_url ? (

              <img
                src={
                  preview ||
                  districtImageUrl(current.image_url)
                }
                alt={imageAlt || current.district}
              />

            ) : (

              <div className="dm-placeholder">
                <strong>No photograph uploaded</strong>
                <p>Select a district photograph below.</p>
              </div>

            )}

            <div className="dm-preview-title">
              <span>&#128591; JOHAR</span>
              <h3>{current.district}</h3>
            </div>

          </div>

          <label htmlFor="dm-image">
            District Background Photograph
          </label>

          <input
            ref={fileInput}
            id="dm-image"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            disabled={saving}
            onChange={chooseImage}
          />

          <small className="dm-help">
            JPG, PNG or WebP. Maximum 5 MB.
            Recommended landscape size 1600 x 600 pixels.
          </small>

          <label htmlFor="dm-alt">
            Image Description
          </label>

          <input
            id="dm-alt"
            value={imageAlt}
            disabled={saving}
            maxLength={200}
            placeholder="Example: Koel River bridge in Palamu"
            onChange={event => setImageAlt(event.target.value)}
          />

          <label htmlFor="dm-description">
            District Introduction
          </label>

          <textarea
            id="dm-description"
            rows={5}
            disabled={saving}
            maxLength={1500}
            placeholder="Write an introduction about this district..."
            value={description}
            onChange={event =>
              setDescription(event.target.value)
            }
          />

          <small className="dm-help">
            {description.length}/1500 characters
          </small>

          <div className="dm-actions">

            <button
              type="submit"
              className="dm-save"
              disabled={saving}
            >
              {saving ? "Processing..." : "Save District"}
            </button>

            {file && (
              <button
                type="button"
                className="dm-cancel"
                disabled={saving}
                onClick={resetFile}
              >
                Cancel Selection
              </button>
            )}

            {current.has_image && (

              <button
                type="button"
                className="dm-delete"
                disabled={saving}
                onClick={removeImage}
              >
                Remove Photograph
              </button>

            )}

          </div>

        </form>
      )}

    </div>
  );
}