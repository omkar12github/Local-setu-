import {districts as areas} from "../../state/districts.js";
import {
  useCallback,
  useEffect,
  useState,
} from "react";

import adminShoppingApi from "../../services/adminShoppingApi";

import { formatShoppingPrice } from "./ProductCard";

import {
  useShoppingResource,
  useOwnerAction,
  OwnerState,
  OwnerMessages,
  OwnerStatus,
  DetailPagination,
} from "./OwnerShoppingShared";


function AdminImagePreview({ productId, slot }) {
  const [preview, setPreview] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    let active = true;
    let objectUrl = "";

    async function load() {
      try {
        const blob = await adminShoppingApi.getProductImage(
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
        if (active && !controller.signal.aborted) {
          setError(err.message || "Unable to preview image.");
        }
      }
    }

    load();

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
        <img
          src={preview}
          alt={`Product photograph ${slot}`}
        />
      ) : (
        <span>{error || "Loading photograph..."}</span>
      )}
    </div>
  );
}


function ReviewForm({ record, mode, onSaved, onReload }) {
  const action = useOwnerAction();
  const [note, setNote] = useState(record.moderation_note || "");
  const [status, setStatus] = useState(record.status);

  const isProduct = mode === "products";

  async function submit(event) {
    event.preventDefault();

    if (status === "rejected" && !note.trim()) return;

    if (!window.confirm(`Set this record to ${status}?`)) {
      return;
    }

    const saved = await action.run(() => {
      const method = isProduct
        ? adminShoppingApi.moderateProduct
        : adminShoppingApi.moderateOffer;

      return method(
        record.id,
        status,
        note.trim(),
        record.updated_at
      );
    }, "Moderation decision saved.");

    if (saved) onSaved();
  }

  return (
    <div className="os-stack">

      <div className="os-panel-heading">
        <h3>{record.name || record.title}</h3>
        <OwnerStatus status={record.status} />
      </div>

      <p>Retailer: {record.shop_name}</p>

      <p>
        Visibility setting: {record.is_active ? "Active" : "Inactive"}
      </p>

      <div className="as-description">
        {record.description || "No description provided."}
      </div>

      {isProduct ? (
        <>
          <div className="as-details">
            <p>SKU: {record.sku || "—"}</p>
            <p>Brand: {record.brand || "—"}</p>
            <p>Price: {formatShoppingPrice(record.price)}</p>
            <p>
              Selling price: {formatShoppingPrice(record.selling_price)}
            </p>
            <p>Stock: {record.stock_status}</p>
          </div>

          <h3>Private product photographs</h3>

          {record.images?.length ? (
            <div className="os-image-grid">
              {record.images.map((image) => (
                <AdminImagePreview
                  key={`${image.id}:${image.updated_at}`}
                  productId={record.id}
                  slot={image.slot}
                />
              ))}
            </div>
          ) : (
            <p className="os-note">No photographs uploaded.</p>
          )}
        </>
      ) : (
        <>
          <p>
            Starts: {new Date(record.starts_at).toLocaleString("en-IN")}
          </p>

          <p>
            Ends: {new Date(record.ends_at).toLocaleString("en-IN")}
          </p>

          <div className="as-description">
            {record.terms_and_conditions || "No additional terms."}
          </div>
        </>
      )}

      <form className="os-form" onSubmit={submit}>
        <fieldset disabled={action.busy}>
          <label>
            Moderation decision

            <select
              value={status}
              onChange={(event) => setStatus(event.target.value)}
            >
              <option value="pending">Pending</option>
              <option value="approved">Approve</option>
              <option value="rejected">Reject</option>
            </select>
          </label>

          <label>
            Moderation note {status === "rejected" ? "*" : ""}

            <textarea
              rows={4}
              maxLength={1000}
              value={note}
              required={status === "rejected"}
              onChange={(event) => setNote(event.target.value)}
              placeholder="Explain the decision to the retailer..."
            />
          </label>

          <p className="os-note">
            Approval requires an eligible shop and active listing.
            Expired offers cannot be approved. The server validates
            these conditions before saving.
          </p>

          <OwnerMessages action={action} />

          {action.error && (
            <button type="button" onClick={onReload}>
              Reload latest record before retrying
            </button>
          )}

          <button
            type="submit"
            className="os-primary"
            disabled={
              action.busy ||
              (status === "rejected" && !note.trim())
            }
          >
            {action.busy ? "Saving decision..." : "Save decision"}
          </button>
        </fieldset>
      </form>
    </div>
  );
}


function ReviewPanel({ id, mode, onSaved, onClose }) {
  const isProduct = mode === "products";

  const load = useCallback(
    () =>
      isProduct
        ? adminShoppingApi.getProduct(id)
        : adminShoppingApi.getOffer(id),
    [id, isProduct]
  );

  const resource = useShoppingResource(load);

  const record = isProduct
    ? resource.data?.product
    : resource.data?.offer;

  return (
    <section className="os-panel as-review-panel">
      <div className="os-panel-heading">
        <h2>Review {isProduct ? "product" : "offer"}</h2>

        <button type="button" onClick={onClose}>
          Close
        </button>
      </div>

      <OwnerState resource={resource} />

      {!resource.loading && !resource.error && (
        record ? (
          <ReviewForm
            key={`${record.id}:${record.updated_at}`}
            record={record}
            mode={mode}
            onSaved={onSaved}
            onReload={resource.retry}
          />
        ) : (
          <p className="os-error">
            Record details were not returned by the server.
          </p>
        )
      )}
    </section>
  );
}


export default function AdminShoppingModeration({
  mode = "products",
  onChanged,
}) {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("pending");
  const [district, setDistrict] = useState("all");
  const [selected, setSelected] = useState(null);
  const [message, setMessage] = useState("");

  const isProduct = mode === "products";

  const load = useCallback(
    (signal) => {
      const filters = {
        page,
        pageSize: 12,
        search,
        status,
        district,
        signal,
      };

      return isProduct
        ? adminShoppingApi.getProducts(filters)
        : adminShoppingApi.getOffers(filters);
    },
    [page, search, status, district, isProduct]
  );

  const resource = useShoppingResource(load);

  const items = isProduct
    ? resource.data?.products || []
    : resource.data?.offers || [];

  function refresh() {
    resource.retry();
    onChanged?.();
  }

  return (
    <div className="os-stack">

      <section className="os-panel">

        <div className="os-panel-heading">
          <div>
            <h2>{isProduct ? "Product moderation" : "Offer moderation"}</h2>
            <p>Review submissions before public publication.</p>
          </div>

          <button type="button" onClick={refresh}>
            Refresh
          </button>
        </div>

        <div className="os-toolbar">

          <input
            type="search"
            aria-label="Search records"
            placeholder="Search records..."
            maxLength={100}
            value={search}
            onChange={(event) => {
              setPage(1);
              setSearch(event.target.value);
            }}
          />

          <select
            aria-label="Approval status"
            value={status}
            onChange={(event) => {
              setPage(1);
              setStatus(event.target.value);
              setSelected(null);
            }}
          >
            <option value="all">All statuses</option>
            <option value="pending">Pending</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
          </select>

          <select
            aria-label="District"
            value={district}
            onChange={(event) => {
              setPage(1);
              setDistrict(event.target.value);
              setSelected(null);
            }}
          >
            <option value="all">All districts</option>
            {areas.map(d => <option key={d} value={d}>{d}</option>)}
          </select>

        </div>

        {message && (
          <p className="os-success" role="status">{message}</p>
        )}

        <OwnerState resource={resource} />

        {!resource.loading && !resource.error && (
          <>
            {items.length === 0 ? (
              <div className="os-empty">No matching submissions.</div>
            ) : (
              <div className="os-table-wrap">
                <table className="os-table">
                  <thead>
                    <tr>
                      <th>{isProduct ? "Product" : "Offer"}</th>
                      <th>Retailer</th>
                      <th>Status</th>
                      <th>Action</th>
                    </tr>
                  </thead>

                  <tbody>
                    {items.map((record) => (
                      <tr key={record.id}>
                        <td>
                          <strong>{record.name || record.title}</strong>

                          {isProduct && (
                            <small>
                              {formatShoppingPrice(record.selling_price)}
                            </small>
                          )}
                        </td>

                        <td>{record.shop_name}</td>

                        <td>
                          <OwnerStatus status={record.status} />
                        </td>

                        <td>
                          <button
                            type="button"
                            onClick={() => setSelected(record.id)}
                          >
                            Review →
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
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

      {selected !== null && (
        <ReviewPanel
          key={`${mode}:${selected}`}
          id={selected}
          mode={mode}
          onClose={() => setSelected(null)}
          onSaved={() => {
            setSelected(null);
            setPage(1);
            setMessage("Moderation decision saved successfully.");
            refresh();
          }}
        />
      )}
    </div>
  );
}