import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";

import { useAuth } from "../../context/AuthContext.jsx";

import {
  useProductWishlist
} from "../../context/ProductWishlistContext.jsx";

import "../../styles/productWishlist.css";

function Heart({ filled = false }) {

  return (
    <svg
      width="22"
      height="22"
      viewBox="0 0 24 24"
      fill={filled ? "currentColor" : "none"}
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78L12 21.23l8.84-8.84a5.5 5.5 0 0 0 0-7.78z"/>
    </svg>
  );
}

export default function SaveProductButton({
  productId,
  compact = false,
  productName = "product"
}) {

  const { user, loading } = useAuth();

  const location = useLocation();

  const wishlist = useProductWishlist();

  const [error, setError] = useState("");

  const id = String(productId);

  const saved = wishlist.ids.has(id);

  const busy = wishlist.pending.has(id);

  useEffect(() => {

    if (
      user?.role === "user" &&
      !wishlist.loaded &&
      !wishlist.error
    ) {
      wishlist.load();
    }

  }, [
    user,
    wishlist.load,
    wishlist.loaded,
    wishlist.error
  ]);

  async function handleSave() {

    setError("");

    try {
      await wishlist.toggle(productId);
    } catch (err) {
      setError(
        err.message || "Unable to update wishlist."
      );
    }
  }

  if (loading || productId == null) return null;

  const className = [
    "ls-wishlist-button",
    compact
      ? "ls-wishlist-compact"
      : "ls-wishlist-full",
    saved ? "ls-wishlist-selected" : ""
  ].join(" ");

  if (!user) {
    return (
      <Link
        to="/login"
        state={{
          from: location.pathname + location.search
        }}
        className={className}
        aria-label={`Log in to save ${productName}`}
        title="Log in to save product"
      >
        <Heart />
        {!compact && "Log in to save"}
      </Link>
    );
  }

  if (user.role !== "user") return null;

  if (wishlist.error) {
    return (
      <button
        type="button"
        className={className}
        onClick={wishlist.load}
        disabled={wishlist.loading}
        aria-label="Retry loading wishlist"
        title="Retry loading wishlist"
      >
        &#8635;
        {!compact && " Retry wishlist"}
      </button>
    );
  }

  return (
    <>
      <button
        type="button"
        className={className}
        disabled={busy || !wishlist.loaded}
        aria-pressed={saved}
        aria-busy={busy || wishlist.loading}
        aria-label={
          saved
            ? `Remove ${productName} from wishlist`
            : `Save ${productName} to wishlist`
        }
        title={
          saved
            ? "Remove from wishlist"
            : "Save to wishlist"
        }
        onClick={handleSave}
      >

        {busy || !wishlist.loaded ? (
          <span className="ls-wishlist-loader" />
        ) : (
          <Heart filled={saved} />
        )}

        {!compact && (
          <span>
            {!wishlist.loaded
              ? "Checking wishlist..."
              : busy
                ? "Updating..."
                : saved
                  ? "Saved to Wishlist"
                  : "Add to Wishlist"}
          </span>
        )}

      </button>

      {error && (
        <div
          role="alert"
          className={
            compact
              ? "ls-wishlist-error ls-wishlist-card-error"
              : "ls-wishlist-error"
          }
        >
          {error}
        </div>
      )}
    </>
  );
}
