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


export default function MyEnquiries() {
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState("all");

  const action = useOwnerAction();

  const load = useCallback(
    (signal) =>
      shoppingApi.getMyEnquiries({
        page,
        pageSize: 12,
        status,
        signal,
      }),
    [page, status]
  );

  const resource = useShoppingResource(load);
  const enquiries = resource.data?.enquiries || [];

  async function closeEnquiry(enquiry) {
    if (!window.confirm("Close this enquiry?")) return;

    const saved = await action.run(
      () => shoppingApi.closeMyEnquiry(enquiry.id),
      "Enquiry closed successfully."
    );

    if (saved) {
      setPage(1);
      resource.retry();
    }
  }

  return (
    <section className="os-panel">

      <div className="os-panel-heading">
        <div>
          <h2>My shopping enquiries</h2>

          <p>
            Track your questions and replies from local retailers.
          </p>
        </div>

        <button type="button" onClick={resource.retry}>
          Refresh
        </button>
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
          <option value="pending">Awaiting reply</option>
          <option value="responded">Responded</option>
          <option value="closed">Closed</option>
        </select>
      </div>

      <OwnerMessages action={action} />
      <OwnerState resource={resource} />

      {!resource.loading && !resource.error && (
        <>
          {enquiries.length === 0 ? (
            <div className="os-empty">
              No matching enquiries.
            </div>
          ) : (
            <div className="os-record-grid">

              {enquiries.map((enquiry) => (
                <article
                  key={enquiry.id}
                  className="os-record-card"
                >
                  <div className="os-panel-heading">
                    <h3>{enquiry.subject}</h3>
                    <OwnerStatus status={enquiry.status} />
                  </div>

                  <strong>{enquiry.shop_name}</strong>

                  <small>
                    Product: {enquiry.product_name || "General enquiry"}
                  </small>

                  <small>
                    Sent:{" "}
                    {new Date(enquiry.created_at).toLocaleString("en-IN")}
                  </small>

                  <div className="os-enquiry-message">
                    <strong>Your question</strong>
                    <p>{enquiry.message}</p>
                  </div>

                  {enquiry.owner_reply ? (
                    <div className="os-enquiry-reply">
                      <strong>Retailer's reply</strong>
                      <p>{enquiry.owner_reply}</p>

                      {enquiry.responded_at && (
                        <small>
                          {new Date(enquiry.responded_at)
                            .toLocaleString("en-IN")}
                        </small>
                      )}
                    </div>
                  ) : (
                    <p className="os-note">
                      {enquiry.status === "closed"
                        ? "Closed without a reply."
                        : "Awaiting the retailer's response."}
                    </p>
                  )}

                  {enquiry.status !== "closed" && (
                    <button
                      type="button"
                      disabled={action.busy}
                      onClick={() => closeEnquiry(enquiry)}
                    >
                      Close enquiry
                    </button>
                  )}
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
  );
}