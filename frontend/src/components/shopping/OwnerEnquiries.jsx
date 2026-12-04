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


function EnquiryCard({ enquiry, onChanged }) {
  const action = useOwnerAction();

  const [reply, setReply] = useState("");

  async function sendReply(event) {
    event.preventDefault();

    if (!reply.trim()) return;

    const saved = await action.run(
      () =>
        shoppingApi.replyToEnquiry(
          enquiry.id,
          reply.trim()
        ),

      "Reply sent."
    );

    if (saved) {
      setReply("");
      onChanged();
    }
  }

  async function closeEnquiry() {
    if (!window.confirm("Close this enquiry?")) return;

    const saved = await action.run(
      () => shoppingApi.closeOwnerEnquiry(enquiry.id),
      "Enquiry closed."
    );

    if (saved) onChanged();
  }

  return (
    <article className="os-record-card">

      <div className="os-panel-heading">
        <h3>{enquiry.subject}</h3>
        <OwnerStatus status={enquiry.status} />
      </div>

      <small>
        Product: {enquiry.product_name || "General shop enquiry"}
      </small>

      <small>
        Received: {new Date(enquiry.created_at).toLocaleString("en-IN")}
      </small>

      <div className="os-enquiry-message">
        <strong>Customer enquiry</strong>
        <p>{enquiry.message}</p>
      </div>

      {enquiry.owner_reply && (
        <div className="os-enquiry-reply">
          <strong>Your reply</strong>
          <p>{enquiry.owner_reply}</p>
        </div>
      )}

      {enquiry.status === "pending" && (
        <form className="os-form" onSubmit={sendReply}>

          <label>
            Write your reply

            <textarea
              rows={4}
              required
              maxLength={1000}
              disabled={action.busy}
              value={reply}
              onChange={(event) => setReply(event.target.value)}
              placeholder="Provide information about availability or the product..."
            />
          </label>

          <p className="os-note">
            Keep replies within LocalSetu.
            Do not include private contact or payment information.
          </p>

          <button
            type="submit"
            className="os-primary"
            disabled={action.busy || !reply.trim()}
          >
            {action.busy ? "Processing..." : "Send reply"}
          </button>

        </form>
      )}

      {enquiry.status !== "closed" && (
        <button
          type="button"
          disabled={action.busy}
          onClick={closeEnquiry}
        >
          Close enquiry
        </button>
      )}

      <OwnerMessages action={action} />

    </article>
  );
}


export default function OwnerEnquiries({ shopId }) {
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState("all");

  const load = useCallback(
    () =>
      shoppingApi.getOwnerEnquiries({
        shopId,
        page,
        pageSize: 12,
        status,
      }),

    [shopId, page, status]
  );

  const resource = useShoppingResource(load);

  const enquiries = resource.data?.enquiries || [];

  function refresh() {
    setPage(1);
    resource.retry();
  }

  return (
    <section className="os-panel">

      <div className="os-panel-heading">
        <div>
          <h2>Customer enquiries</h2>

          <p>
            Read and respond to questions about your shop.
          </p>
        </div>
      </div>

      <div className="os-toolbar">

        <select
          aria-label="Filter enquiries"
          value={status}
          onChange={(event) => {
            setPage(1);
            setStatus(event.target.value);
          }}
        >
          <option value="all">All enquiries</option>
          <option value="pending">Pending</option>
          <option value="responded">Responded</option>
          <option value="closed">Closed</option>
        </select>

        <button type="button" onClick={refresh}>
          Refresh
        </button>

      </div>

      <OwnerState resource={resource} />

      {!resource.loading && !resource.error && (
        <>
          {enquiries.length === 0 ? (
            <div className="os-empty">
              No matching customer enquiries.
            </div>
          ) : (
            <div className="os-record-grid">
              {enquiries.map((enquiry) => (
                <EnquiryCard
                  key={`${enquiry.id}:${enquiry.updated_at}`}
                  enquiry={enquiry}
                  onChanged={refresh}
                />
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
  );
}