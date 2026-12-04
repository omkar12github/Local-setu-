import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import shoppingApi from "../../services/shoppingApi";

function CustomerEnquiryForm({
  shopId,
  productId,
}) {
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");

  const lock = useRef(false);

  async function handleSubmit(event) {
    event.preventDefault();

    if (lock.current) return;

    setError("");
    setSuccess("");

    if (!subject.trim() || !message.trim()) {
      setError("Please enter a subject and message.");
      return;
    }

    lock.current = true;
    setSending(true);

    try {
      const response = await shoppingApi.createEnquiry({
        shop_id: shopId,
        product_id: productId || null,
        subject: subject.trim(),
        message: message.trim(),
      });

      if (!response?.success) {
        throw new Error("Enquiry could not be confirmed.");
      }

      setSuccess("Your enquiry has been sent successfully.");
      setSubject("");
      setMessage("");
    } catch (error) {
      setError(error.message || "Unable to send enquiry.");
    } finally {
      lock.current = false;
      setSending(false);
    }
  }

  return (
    <form
      className="ls-detail-enquiry-form"
      onSubmit={handleSubmit}
    >
      <div className="ls-listing-field">
        <label htmlFor="enquiry-subject">
          Subject
        </label>

        <input
          id="enquiry-subject"
          value={subject}
          maxLength={200}
          required
          disabled={sending}
          placeholder="Product availability"
          onChange={(event) =>
            setSubject(event.target.value)
          }
        />
      </div>

      <div className="ls-listing-field">
        <label htmlFor="enquiry-message">
          Your message
        </label>

        <textarea
          id="enquiry-message"
          value={message}
          maxLength={1000}
          rows={5}
          required
          disabled={sending}
          placeholder="Enter your question about this shop or product..."
          onChange={(event) =>
            setMessage(event.target.value)
          }
        />

        <small>{message.length}/1000 characters</small>
      </div>

      <p className="ls-detail-note">
        Keep enquiries within LocalSetu.
        Do not include personal phone numbers,
        email addresses, payment information
        or private contact details.
      </p>

      {error && (
        <p className="ls-listing-error" role="alert">
          {error}
        </p>
      )}

      {success && (
        <p className="ls-detail-success" role="status">
          ✓ {success}
        </p>
      )}

      <button
        type="submit"
        className="ls-listing-primary"
        disabled={sending}
      >
        {sending ? "Sending enquiry..." : "Send enquiry"}
      </button>
    </form>
  );
}

export default function EnquiryForm({
  shopId,
  productId = null,
}) {
  const { user, loading } = useAuth();

  return (
    <section
      id="product-enquiry"
      className="ls-detail-panel"
    >
      <span className="ls-shop-eyebrow">
        CUSTOMER SUPPORT
      </span>

      <h2>Ask the retailer</h2>

      <p>
        Send a question about this listing.
      </p>

      {loading ? (
        <p>Checking your session...</p>
      ) : !user ? (
        <Link
          to="/login"
          className="ls-shop-outline-button"
        >
          Log in to send an enquiry →
        </Link>
      ) : user.role !== "user" ? (
        <p className="ls-detail-note">
          Enquiries are available to individual customer accounts.
        </p>
      ) : (
        <CustomerEnquiryForm
          key={`${user.id}:${shopId}:${productId || "shop"}`}
          shopId={shopId}
          productId={productId}
        />
      )}
    </section>
  );
}