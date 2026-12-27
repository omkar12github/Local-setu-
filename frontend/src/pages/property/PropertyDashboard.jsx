import React, { useCallback, useState } from "react";
import { Link, NavLink } from "react-router-dom";

import { useAuth } from "../../context/AuthContext.jsx";
import propertyApi from "../../services/propertyApi";

import {
  propertyPriceLabel,
  propertyStatusLabel,
  formatPropertyDate,
} from "../../services/propertyUtils";

import usePropertyData from "../../components/property/usePropertyData";
import PropertyCard from "../../components/property/PropertyCard";

import "../../styles/property/propertyHome.css";
import "../../styles/property/propertyDashboard.css";


export default function PropertyDashboard({
  mode = "wishlist",
}) {

  const { user, loading } = useAuth();

  if (loading) {
    return <p className="pm-loading">Loading account...</p>;
  }

  if (!user) {
    return (
      <div className="pm-empty">
        <h2>Sign in to continue</h2>
        <Link className="pm-link" to="/login">
          Login to LocalSetu
        </Link>
      </div>
    );
  }

  const owner =
    mode === "owner" || mode === "owner-enquiries";

  if (
    (owner && user.role !== "business") ||
    (!owner && user.role !== "user")
  ) {
    return (
      <div className="pm-empty">
        <h2>Account access restricted</h2>
        <p>
          {owner
            ? "A business owner account is required."
            : "A customer account is required."}
        </p>
        <Link to="/property">Return to Properties</Link>
      </div>
    );
  }

  return (
    <DashboardContent
      key={`${user.id}-${mode}`}
      mode={mode}
      owner={owner}
    />
  );
}


function DashboardContent({ mode, owner }) {

  const [page, setPage] = useState(1);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const titles = {
    wishlist: "My Saved Properties",
    enquiries: "My Property Enquiries",
    owner: "Property Owner Dashboard",
    "owner-enquiries": "Customer Enquiries",
  };

  const load = useCallback(signal => {

    const options = {
      page,
      pageSize: 12,
      signal,
    };

    if (mode === "wishlist") {
      return propertyApi.getSavedProperties(options);
    }

    if (mode === "enquiries") {
      return propertyApi.getMyEnquiries(options);
    }

    if (mode === "owner-enquiries") {
      return propertyApi.getOwnerEnquiries(options);
    }

    return propertyApi.getOwnerProperties(options);

  }, [mode, page]);

  const state = usePropertyData(load);

  const statistics = usePropertyData(
    useCallback(
      signal => owner
        ? propertyApi.getOwnerStatistics(signal)
        : Promise.resolve(null),
      [owner]
    )
  );

  const stats = statistics.data?.statistics || {};

  const data = state.data || {};

  const records =
    data.saved_properties ||
    data.enquiries ||
    data.properties ||
    [];


  async function perform(action, success) {

    if (busy) return;

    setBusy(true);
    setError("");
    setMessage("");

    try {

      await action();

      setMessage(success);

      if (page !== 1) {
        setPage(1);
      } else {
        state.retry();
      }

      if (owner) statistics.retry();

    } catch (err) {

      setError(err.message || "Operation failed.");

    } finally {
      setBusy(false);
    }
  }


  const transitions = {
    new: ["contacted", "visit_scheduled", "closed"],
    contacted: ["visit_scheduled", "closed"],
    visit_scheduled: ["contacted", "closed"],
    closed: [],
  };


  return (
    <main className="ls-property-home">

      <section className="pm-hero">

        <div className="ls-property-container">

          <span>LOCALSETU PROPERTY MARKETPLACE</span>

          <h1>{titles[mode]}</h1>

          <p>
            {owner
              ? "Manage your listings and customer enquiries."
              : "Manage your saved properties and enquiries."}
          </p>

        </div>

      </section>

      <div className="ls-property-container pm-content">

        <nav className="pm-nav">

          <NavLink to="/property" end>
            Explore Properties
          </NavLink>

          {owner ? (
            <>
              <NavLink to="/property/owner/add">
                + Add Property
              </NavLink>

              <NavLink to="/property/owner" end>
                My Properties
              </NavLink>

              <NavLink to="/property/owner/enquiries">
                Customer Enquiries
              </NavLink>
            </>
          ) : (
            <>
              <NavLink to="/property/saved">
                Saved Properties
              </NavLink>

              <NavLink to="/property/enquiries">
                My Enquiries
              </NavLink>
            </>
          )}

        </nav>

        {owner && (
          <div className="pm-stats">

            {[
              ["Total Listings", stats.total],
              ["Drafts", stats.draft],
              ["Pending", stats.pending],
              ["Published", stats.approved],
              ["Rejected", stats.rejected],
              ["Rented", stats.rented],
              ["Sold", stats.sold],
              ["Archived", stats.archived],
            ].map(([label, value]) => (
              <div className="pm-stat" key={label}>
                <strong>{value ?? "—"}</strong>
                <span>{label}</span>
              </div>
            ))}

          </div>
        )}

        {owner && statistics.error && (
          <button
            className="pm-outline"
            onClick={statistics.retry}
          >
            Retry Statistics
          </button>
        )}

        {message && (
          <p className="pm-success" role="status">
            {message}
          </p>
        )}

        {error && (
          <p className="pm-error" role="alert">
            {error}
          </p>
        )}

        {state.loading ? (

          <div className="pm-loading">Loading records...</div>

        ) : state.error ? (

          <div className="pm-empty">

            <h3>Unable to load records</h3>

            <p>{state.error}</p>

            <button
              className="pm-outline"
              onClick={() => {
                if (page > 1) setPage(1);
                else state.retry();
              }}
            >
              Retry
            </button>

          </div>

        ) : !records.length ? (

          <div className="pm-empty">

            <h2>No records yet</h2>

            <p>
              {mode === "owner"
                ? "Your property listings will appear here."
                : "Your records will appear here when available."}
            </p>

            <Link to="/property" className="pm-link">
              Explore Properties →
            </Link>

          </div>

        ) : (

          <div className="pm-grid">

            {records.map(item => {

              if (mode === "wishlist") {

                return (
                  <div key={item.id}>

                    <PropertyCard property={item.listing} />

                    <button
                      className="pm-outline pm-danger"
                      disabled={busy}
                      onClick={() => perform(
                        () => propertyApi.removeSavedProperty(
                          item.listing.id
                        ),
                        "Property removed from wishlist."
                      )}
                    >
                      Remove from Wishlist
                    </button>

                  </div>
                );
              }

              if (mode === "owner") {

                return (
                  <article className="pm-panel" key={item.id}>

                    <span className="pm-status">
                      {propertyStatusLabel(item.status)}
                    </span>

                    <h3>{item.title}</h3>

                    <p>{item.town}, {item.district}</p>

                    <h2 className="pm-price">
                      {propertyPriceLabel(item)}
                    </h2>

                    <p>Property ID: #{item.id}</p>

                    {["draft", "rejected"].includes(item.status) && (
                      <Link
                        className="pm-btn"
                        style={{ textDecoration: "none" }}
                        to={`/property/owner/edit/${item.id}`}
                      >
                        Edit Property
                      </Link>
                    )}

                    <p>Views: {item.view_count ?? 0}</p>

                    {item.rejection_reason && (
                      <p className="pm-error">
                        {item.rejection_reason}
                      </p>
                    )}

                    {item.status === "approved" && (
                      <>
                        <Link
                          className="pm-link"
                          to={`/property/${item.id}`}
                        >
                          View Published Property →
                        </Link>

                        <button
                          className="pm-btn"
                          disabled={busy}
                          onClick={() => {
                            if (window.confirm(
                              "Close this listing and remove it from public search?"
                            )) {
                              perform(
                                () => propertyApi.closeProperty(
                                  item.id,
                                  item.updated_at
                                ),
                                "Property listing closed."
                              );
                            }
                          }}
                        >
                          {item.purpose === "rent"
                            ? "Mark as Rented"
                            : "Mark as Sold"}
                        </button>
                      </>
                    )}

                    {[
                      "draft",
                      "rejected",
                      "approved",
                      "sold",
                      "rented",
                    ].includes(item.status) && (
                      <button
                        className="pm-outline"
                        disabled={busy}
                        onClick={() => {
                          if (window.confirm("Archive this property?")) {
                            perform(
                              () => propertyApi.archiveProperty(
                                item.id,
                                item.updated_at
                              ),
                              "Property archived."
                            );
                          }
                        }}
                      >
                        Archive Property
                      </button>
                    )}

                  </article>
                );
              }

              return (
                <article key={item.id} className="pm-panel">

                  <span className="pm-status">
                    {item.status_label}
                  </span>

                  <h3>{item.property_title}</h3>

                  <p>Enquiry #{item.id}</p>

                  <p>{item.message}</p>

                  <p>
                    Submitted: {formatPropertyDate(item.created_at)}
                  </p>

                  {item.preferred_visit_date && (
                    <p>
                      Preferred visit:{" "}
                      {formatPropertyDate(item.preferred_visit_date)}
                    </p>
                  )}

                  {mode === "owner-enquiries" && (
                    <div className="pm-action-row">

                      {(transitions[item.status] || []).map(next => (
                        <button
                          key={next}
                          className="pm-outline"
                          disabled={busy}
                          onClick={() => {
                            if (
                              next === "closed" &&
                              !window.confirm("Close this enquiry?")
                            ) return;

                            perform(
                              () => propertyApi.updateEnquiryStatus(
                                item.id,
                                next,
                                item.updated_at
                              ),
                              "Enquiry status updated."
                            );
                          }}
                        >
                          {next.replaceAll("_", " ")}
                        </button>
                      ))}

                    </div>
                  )}

                </article>
              );
            })}

          </div>
        )}

        {data.total_pages > 1 && (

          <div className="pm-pagination">

            <button
              disabled={!data.previous || busy}
              onClick={() => setPage(page - 1)}
            >
              Previous
            </button>

            <span>
              Page {page} of {data.total_pages}
            </span>

            <button
              disabled={!data.next || busy}
              onClick={() => setPage(page + 1)}
            >
              Next
            </button>

          </div>

        )}

      </div>

    </main>
  );
}