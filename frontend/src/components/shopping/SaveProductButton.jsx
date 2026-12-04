import {
  useCallback,
  useRef,
  useState,
} from "react";

import { Link } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import shoppingApi from "../../services/shoppingApi";

import {
  useShoppingResource,
} from "./ShoppingDetailShared";

function CustomerSaveButton({ productId }) {
  const [override, setOverride] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const lock = useRef(false);

  const load = useCallback(
    () => shoppingApi.getSavedProductIds(),
    []
  );

  const resource = useShoppingResource(load);

  const ids = resource.data?.product_ids || [];

  const saved =
    override ??
    ids.some((id) => String(id) === String(productId));

  async function toggleSave() {
    if (lock.current || resource.loading || resource.error) {
      return;
    }

    lock.current = true;
    setBusy(true);
    setError("");

    try {
      if (saved) {
        await shoppingApi.removeSavedProduct(productId);
        setOverride(false);
      } else {
        await shoppingApi.saveProduct(productId);
        setOverride(true);
      }
    } catch (error) {
      setError(error.message || "Unable to update saved product.");
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }

  if (resource.error) {
    return (
      <div>
        <p role="alert" className="ls-listing-error">
          Could not load saved products.
        </p>

        <button
          type="button"
          className="ls-shop-outline-button"
          onClick={resource.retry}
        >
          Retry
        </button>
      </div>
    );
  }

  return (
    <div className="ls-detail-save">
      <button
        type="button"
        className={`ls-shop-outline-button ${
          saved ? "ls-detail-saved" : ""
        }`}
        disabled={busy || resource.loading}
        aria-pressed={saved}
        onClick={toggleSave}
      >
        {resource.loading
          ? "Checking favourites..."
          : busy
            ? "Updating..."
            : saved
              ? "♥ Remove from saved products"
              : "♡ Save product"}
      </button>

      {error && (
        <p className="ls-listing-error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

export default function SaveProductButton({ productId }) {
  const { user, loading } = useAuth();

  if (loading) return null;

  if (!user) {
    return (
      <Link
        to="/login"
        className="ls-shop-outline-button"
      >
        ♡ Log in to save product
      </Link>
    );
  }

  if (user.role !== "user") {
    return null;
  }

  return (
    <CustomerSaveButton
      key={`${user.id}:${productId}`}
      productId={productId}
    />
  );
}