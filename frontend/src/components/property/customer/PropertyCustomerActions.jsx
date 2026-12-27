import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import { useAuth } from "../../../context/AuthContext.jsx";
import propertyApi from "../../../services/propertyApi";

import "../../../styles/property/propertyDashboard.css";


export default function PropertyCustomerActions({ property }) {

  const { user, loading } = useAuth();

  if (loading) return null;

  if (!user) {
    return (
      <Link className="pc-primary" to="/login">
        Login to Save or Enquire
      </Link>
    );
  }

  if (user.role !== "user") return null;

  return (
    <CustomerActions
      key={`${user.id}-${property.id}`}
      property={property}
    />
  );
}


function CustomerActions({ property }) {

  const [saved, setSaved] = useState(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [visit, setVisit] = useState("");
  const [feedback, setFeedback] = useState("");
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {

    const controller = new AbortController();

    propertyApi.getSavedPropertyIds(controller.signal)
      .then(data => {
        if (!controller.signal.aborted) {
          setSaved(
            (data.property_ids || []).some(
              id => String(id) === String(property.id)
            )
          );
        }
      })
      .catch(err => {
        if (err.name !== "AbortError") {
          setError("Unable to load wishlist.");
        }
      });

    return () => controller.abort();

  }, [property.id, attempt]);


  async function toggleSave() {

    if (busy || saved === null) return;

    setBusy(true);
    setError("");
    setFeedback("");

    try {

      if (saved) {
        await propertyApi.removeSavedProperty(property.id);
      } else {
        await propertyApi.saveProperty(property.id);
      }

      setSaved(!saved);

      setFeedback(
        saved
          ? "Removed from wishlist."
          : "Property saved successfully."
      );

    } catch (err) {
      setError(err.message || "Wishlist update failed.");
    } finally {
      setBusy(false);
    }
  }


  async function submitEnquiry(event) {

    event.preventDefault();

    if (busy) return;

    if (message.trim().length < 5) {
      setError("Please enter a meaningful message.");
      return;
    }

    setBusy(true);
    setFeedback("");
    setError("");

    try {

      await propertyApi.sendEnquiry({
        listing: property.id,
        message: message.trim(),
        preferred_visit_date: visit || null,
      });

      setMessage("");
      setVisit("");
      setFeedback("Enquiry submitted successfully.");

    } catch (err) {

      setError(
        err.message || "Unable to submit enquiry."
      );

    } finally {
      setBusy(false);
    }
  }


  return (
    <section className="pm-panel">

      <button
        className={saved ? "pm-btn pm-saved" : "pm-btn"}
        disabled={busy || saved === null}
        aria-pressed={saved === true}
        onClick={toggleSave}
      >
        {saved === null
          ? "Checking wishlist..."
          : saved
            ? "♥ Saved · Remove"
            : "♡ Save Property"}
      </button>

      {saved === null && error && (
        <button
          className="pm-outline"
          onClick={() => {
            setError("");
            setAttempt(n => n + 1);
          }}
        >
          Retry Wishlist
        </button>
      )}

      <h3>Interested in this property?</h3>

      <form onSubmit={submitEnquiry}>

        <label className="pm-field">
          Your Message

          <textarea
            rows={4}
            required
            minLength={5}
            maxLength={1500}
            value={message}
            placeholder="I am interested in this property..."
            onChange={e => setMessage(e.target.value)}
          />
        </label>

        <label className="pm-field">
          Preferred Visit Date (Optional)

          <input
            type="date"
            value={visit}
            onChange={e => setVisit(e.target.value)}
          />
        </label>

        <button
          type="submit"
          className="pm-btn"
          disabled={busy}
        >
          {busy ? "Please wait..." : "Send Enquiry"}
        </button>

      </form>

      {feedback && (
        <p role="status" className="pm-success">
          {feedback}
        </p>
      )}

      {error && (
        <p role="alert" className="pm-error">
          {error}
        </p>
      )}

      <Link to="/property/enquiries" className="pm-link">
        Track My Enquiries →
      </Link>

    </section>
  );
}