import { useCallback, useState } from "react";

import shoppingApi from "../../services/shoppingApi";

import {
  useShoppingResource,
  useOwnerAction,
  OwnerMessages,
  OwnerState,
  OwnerStatus,
  DetailPagination,
} from "./OwnerShoppingShared";


function localDateTime(value) {
  if (!value) return "";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "";

  const local = new Date(
    date.getTime() - date.getTimezoneOffset() * 60000
  );

  return local.toISOString().slice(0, 16);
}


function displayDate(value) {
  return value
    ? new Date(value).toLocaleString("en-IN")
    : "—";
}


function OfferForm({
  shopId,
  offer,
  onSaved,
  onCancel,
}) {
  const action = useOwnerAction();
  const [error, setError] = useState("");

  async function handleSubmit(event) {
    event.preventDefault();

    setError("");

    const form = new FormData(event.currentTarget);

    const startValue = form.get("starts_at");
    const endValue = form.get("ends_at");

    const startsAt =
      offer && startValue === localDateTime(offer.starts_at)
        ? offer.starts_at
        : startValue
          ? new Date(startValue).toISOString()
          : new Date().toISOString();

    const endsAt =
      offer && endValue === localDateTime(offer.ends_at)
        ? offer.ends_at
        : new Date(endValue).toISOString();

    if (new Date(endsAt) <= new Date(startsAt)) {
      setError("End date must be after the start date.");
      return;
    }

    const data = {
      title: String(form.get("title")).trim(),

      description: String(
        form.get("description")
      ).trim(),

      terms_and_conditions: String(
        form.get("terms_and_conditions")
      ).trim(),

      starts_at: startsAt,
      ends_at: endsAt,

      is_active: form.has("is_active"),
    };

    if (
      data.is_active &&
      new Date(endsAt) <= new Date()
    ) {
      setError("An active offer must end in the future.");
      return;
    }

    const saved = await action.run(
      () =>
        offer
          ? shoppingApi.updateOffer(offer.id, data)
          : shoppingApi.createOffer({
              ...data,
              shop_id: shopId,
            })
    );

    if (saved) onSaved();
  }

  return (
    <section className="os-panel">

      <div className="os-panel-heading">
        <h2>{offer ? "Edit offer" : "Create special offer"}</h2>

        <button type="button" onClick={onCancel}>
          Cancel
        </button>
      </div>

      <form className="os-form" onSubmit={handleSubmit}>
        <fieldset disabled={action.busy}>

          <div className="os-form-grid">
            <label className="os-full">
              Offer title *
              <input
                name="title"
                required
                maxLength={200}
                defaultValue={offer?.title || ""}
              />
            </label>

            <label>
              Start date and time
              <input
                type="datetime-local"
                name="starts_at"
                defaultValue={localDateTime(offer?.starts_at)}
              />
            </label>

            <label>
              End date and time *
              <input
                type="datetime-local"
                name="ends_at"
                required
                defaultValue={localDateTime(offer?.ends_at)}
              />
            </label>

            <label className="os-full">
              Offer description *
              <textarea
                name="description"
                required
                rows={4}
                maxLength={2000}
                defaultValue={offer?.description || ""}
              />
            </label>

            <label className="os-full">
              Terms and conditions
              <textarea
                name="terms_and_conditions"
                rows={4}
                maxLength={2000}
                defaultValue={offer?.terms_and_conditions || ""}
              />
            </label>
          </div>

          <div className="os-checkboxes">
            <label>
              <input
                type="checkbox"
                name="is_active"
                defaultChecked={offer?.is_active ?? true}
              />
              Active offer
            </label>
          </div>

          <p className="os-note">
            Dates are entered in your device's local timezone.
            Leave the start date empty to begin now.
            Offers require administrator approval before publication.
          </p>

          {error && <p className="os-error">{error}</p>}

          <OwnerMessages action={action} />

          <button type="submit" className="os-primary">
            {action.busy ? "Saving..." : "Save offer"}
          </button>

        </fieldset>
      </form>
    </section>
  );
}


export default function OwnerOffers({ shopId }) {
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState("all");
  const [period, setPeriod] = useState("all");
  const [editor, setEditor] = useState(null);
  const [message, setMessage] = useState("");

  const action = useOwnerAction();

  const load = useCallback(
    () =>
      shoppingApi.getOwnerOffers({
        shopId,
        page,
        pageSize: 12,
        status,
        period,
      }),

    [shopId, page, status, period]
  );

  const resource = useShoppingResource(load);

  const offers = resource.data?.offers || [];

  async function deleteOffer(offer) {
    if (!window.confirm(`Delete "${offer.title}"?`)) {
      return;
    }

    const deleted = await action.run(
      () => shoppingApi.deleteOffer(offer.id),
      "Offer deleted."
    );

    if (deleted) {
      setEditor(null);
      setPage(1);
      resource.retry();
    }
  }

  return (
    <div className="os-stack">

      <section className="os-panel">

        <div className="os-panel-heading">
          <div>
            <h2>Offers & discounts</h2>
            <p>Manage promotional offers for your shop.</p>
          </div>

          <button
            type="button"
            className="os-primary"
            onClick={() => setEditor({ mode: "create" })}
          >
            + Create offer
          </button>
        </div>

        <div className="os-toolbar">
          <select
            aria-label="Offer approval status"
            value={status}
            onChange={(event) => {
              setPage(1);
              setStatus(event.target.value);
            }}
          >
            <option value="all">All statuses</option>
            <option value="pending">Pending</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
          </select>

          <select
            aria-label="Offer validity"
            value={period}
            onChange={(event) => {
              setPage(1);
              setPeriod(event.target.value);
            }}
          >
            <option value="all">All periods</option>
            <option value="current">Current dates</option>
            <option value="upcoming">Upcoming</option>
            <option value="expired">Expired</option>
          </select>

          <button type="button" onClick={resource.retry}>
            Refresh
          </button>
        </div>

        {message && <p className="os-success">{message}</p>}

        <OwnerMessages action={action} />

        <OwnerState resource={resource} />

        {!resource.loading && !resource.error && (
          <>
            {offers.length === 0 ? (
              <div className="os-empty">
                No matching offers available.
              </div>
            ) : (
              <div className="os-record-grid">

                {offers.map((offer) => (
                  <article className="os-record-card" key={offer.id}>

                    <div className="os-panel-heading">
                      <h3>{offer.title}</h3>
                      <OwnerStatus status={offer.status} />
                    </div>

                    <p>{offer.description}</p>

                    <small>Starts: {displayDate(offer.starts_at)}</small>

                    <small>Ends: {displayDate(offer.ends_at)}</small>

                    <small>
                      {offer.is_active ? "Active" : "Inactive"}
                    </small>

                    {offer.moderation_note && (
                      <p className="os-note">
                        Review note: {offer.moderation_note}
                      </p>
                    )}

                    <div className="os-actions">
                      <button
                        type="button"
                        disabled={action.busy}
                        onClick={() =>
                          setEditor({ mode: "edit", offer })
                        }
                      >
                        Edit
                      </button>

                      <button
                        type="button"
                        disabled={action.busy}
                        className="os-danger"
                        onClick={() => deleteOffer(offer)}
                      >
                        Delete
                      </button>
                    </div>

                  </article>
                ))}

              </div>
            )}

            <DetailPagination
              page={page}
              data={resource.data}
              onChange={setPage}
            />
          </>
        )}

      </section>

      {editor && (
        <OfferForm
          key={editor.offer?.id || "new"}
          shopId={shopId}
          offer={editor.offer}
          onCancel={() => setEditor(null)}
          onSaved={() => {
            setEditor(null);
            setMessage("Offer saved successfully.");
            setPage(1);
            resource.retry();
          }}
        />
      )}

    </div>
  );
}