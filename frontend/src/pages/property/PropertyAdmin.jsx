import React, {
  useCallback,
  useEffect,
  useState,
} from "react";

import { Link } from "react-router-dom";
import { useAuth } from "../../context/AuthContext.jsx";
import propertyApi from "../../services/propertyApi";

import {
  propertyPriceLabel,
  propertyStatusLabel,
} from "../../services/propertyUtils";

import usePropertyData from "../../components/property/usePropertyData";

import "../../styles/property/propertyHome.css";
import "../../styles/property/propertyDashboard.css";
import "../../styles/property/propertyManagement.css";


function AdminImage({ propertyId, image }) {

  const [url, setUrl] = useState("");
  const [error, setError] = useState(false);

  useEffect(() => {

    const controller = new AbortController();

    let objectUrl;

    propertyApi.getAdminImage(
      propertyId,
      image.id,
      controller.signal
    ).then(blob => {

      if (controller.signal.aborted) return;

      objectUrl = URL.createObjectURL(blob);
      setUrl(objectUrl);

    }).catch(err => {
      if (err.name !== "AbortError") setError(true);
    });

    return () => {
      controller.abort();
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };

  }, [propertyId, image.id]);

  if (error) return <span>Image unavailable</span>;

  return url
    ? <img src={url} alt={image.alt_text || "Property"} />
    : <span>Loading image...</span>;
}


export default function PropertyAdmin() {

  const { user, loading } = useAuth();

  if (loading) return <p className="pm-loading">Loading...</p>;

  if (!user) {
    return (
      <div className="pm-empty">
        <Link to="/login">Administrator Login</Link>
      </div>
    );
  }

  if (user.role !== "admin") {
    return <div className="pm-empty">Administrator access required.</div>;
  }

  return <AdminContent key={user.id} />;
}


function AdminContent() {

  const [status, setStatus] = useState("pending");
  const [page, setPage] = useState(1);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [error, setError] = useState("");
  const [selected, setSelected] = useState(null);

  const stats = usePropertyData(
    useCallback(
      signal => propertyApi.getAdminStatistics(signal),
      []
    )
  );

  const listings = usePropertyData(
    useCallback(
      signal => propertyApi.getAdminProperties({
        status,
        page,
        pageSize: 12,
        signal,
      }),
      [status, page]
    )
  );

  const data = listings.data || {};
  const counts = stats.data?.statistics || {};

  async function moderate(item, action) {

    if (busy) return;

    let reason = "";

    if (["reject", "suspend"].includes(action)) {

      reason = window.prompt("Enter moderation reason:");

      if (!reason?.trim()) return;
    }

    if (!window.confirm(
      `Confirm ${action} for property #${item.id}?`
    )) return;

    setBusy(true);
    setError("");
    setFeedback("");

    try {

      if (action === "feature" || action === "unfeature") {

        await propertyApi.setFeatured(
          item.id,
          action === "feature",
          item.updated_at
        );

      } else {

        await propertyApi.moderateProperty(
          item.id,
          action,
          reason,
          item.updated_at
        );
      }

      setFeedback("Property updated successfully.");
      setSelected(null);
      stats.retry();

      if (page !== 1) setPage(1);
      else listings.retry();

    } catch (err) {

      setError(err.message || "Moderation failed.");
      listings.retry();

    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="ls-property-home">

      <section className="pm-hero">
        <div className="ls-property-container">
          <span>LOCALSETU ADMINISTRATION</span>
          <h1>Property Management</h1>
          <p>Review listings and manage publication status.</p>
        </div>
      </section>

      <div className="ls-property-container pm-content">

        <div className="pm-stats">

          {[
            ["Total", counts.total],
            ["Pending", counts.pending],
            ["Published", counts.approved],
            ["Rejected", counts.rejected],
            ["Suspended", counts.suspended],
            ["Featured", counts.featured],
            ["Rented", counts.rented],
            ["Sold", counts.sold],
          ].map(([label, value]) => (
            <div className="pm-stat" key={label}>
              <strong>{value ?? "—"}</strong>
              <span>{label}</span>
            </div>
          ))}

        </div>

        {stats.error && (
          <button className="pm-outline" onClick={stats.retry}>
            Retry Statistics
          </button>
        )}

        <label className="pm-field">

          Filter by status

          <select
            value={status}
            onChange={e => {
              setStatus(e.target.value);
              setPage(1);
              setSelected(null);
            }}
          >

            {[
              "all",
              "pending",
              "approved",
              "rejected",
              "suspended",
              "draft",
              "rented",
              "sold",
              "archived",
            ].map(value => (
              <option key={value} value={value}>
                {value === "all"
                  ? "All Properties"
                  : propertyStatusLabel(value)}
              </option>
            ))}

          </select>

        </label>

        {feedback && <p className="pm-success">{feedback}</p>}
        {error && <p className="pm-error" role="alert">{error}</p>}

        {listings.loading ? (

          <p className="pm-loading">Loading properties...</p>

        ) : listings.error ? (

          <div className="pm-empty">
            <p>{listings.error}</p>
            <button className="pm-outline" onClick={listings.retry}>
              Retry
            </button>
          </div>

        ) : !data.properties?.length ? (

          <div className="pm-empty">
            No properties found.
          </div>

        ) : (

          <div className="pm-grid">

            {data.properties.map(item => (

              <article className="pm-panel" key={item.id}>

                <span className="pm-status">
                  {propertyStatusLabel(item.status)}
                </span>

                <h3>{item.title}</h3>

                <p>{item.business_name}</p>

                <p>{item.town}, {item.district}</p>

                <h2 className="pm-price">
                  {propertyPriceLabel(item)}
                </h2>

                <button
                  className="pm-outline"
                  onClick={() =>
                    setSelected(selected === item.id ? null : item.id)
                  }
                >
                  {selected === item.id
                    ? "Close Inspection"
                    : "Inspect Property"}
                </button>

                {selected === item.id && (
                  <div className="pf-inspection">

                    <p>Property ID: {item.id}</p>
                    <p>Category: {item.category?.name}</p>
                    <p>{item.description}</p>
                    <p>Address: {item.address}</p>
                    <p>Pincode: {item.pincode}</p>
                    <p>Bedrooms: {item.bedrooms ?? "—"}</p>
                    <p>Bathrooms: {item.bathrooms ?? "—"}</p>
                    <p>Area: {item.area ?? "—"} {item.area_unit}</p>

                    <p>
                      Amenities:{" "}
                      {item.amenities?.map(a => a.name).join(", ") ||
                        "None specified"}
                    </p>

                    <div className="pf-images">

                      {item.images?.map(image => (
                        <AdminImage
                          key={image.id}
                          propertyId={item.id}
                          image={image}
                        />
                      ))}

                    </div>

                    {item.status === "pending" && (
                      <>
                        <button
                          className="pm-btn"
                          disabled={busy}
                          onClick={() => moderate(item, "approve")}
                        >
                          Approve & Publish
                        </button>

                        <button
                          className="pm-outline pm-danger"
                          disabled={busy}
                          onClick={() => moderate(item, "reject")}
                        >
                          Reject Property
                        </button>
                      </>
                    )}

                    {item.status === "approved" && (
                      <>
                        <button
                          className="pm-btn"
                          disabled={busy}
                          onClick={() => moderate(
                            item,
                            item.is_featured ? "unfeature" : "feature"
                          )}
                        >
                          {item.is_featured
                            ? "Remove Featured"
                            : "Mark Featured"}
                        </button>

                        <button
                          className="pm-outline pm-danger"
                          disabled={busy}
                          onClick={() => moderate(item, "suspend")}
                        >
                          Suspend Property
                        </button>
                      </>
                    )}

                    {item.status === "suspended" && (
                      <button
                        className="pm-btn"
                        disabled={busy}
                        onClick={() => moderate(item, "restore")}
                      >
                        Restore Property
                      </button>
                    )}

                  </div>
                )}

              </article>

            ))}

          </div>
        )}

        {data.total_pages > 1 && (
          <div className="pm-pagination">

            <button
              disabled={!data.previous || busy}
              onClick={() => setPage(p => p - 1)}
            >
              Previous
            </button>

            <span>Page {page} of {data.total_pages}</span>

            <button
              disabled={!data.next || busy}
              onClick={() => setPage(p => p + 1)}
            >
              Next
            </button>

          </div>
        )}

      </div>

    </main>
  );
}