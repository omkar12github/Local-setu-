import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState
} from "react";

import { useAuth } from "./AuthContext.jsx";
import shoppingApi from "../services/shoppingApi";

const WishlistContext = createContext(null);

function WishlistSession({ children, enabled }) {

  const [ids, setIds] = useState(new Set());
  const [pending, setPending] = useState(new Set());
  const [loading, setLoading] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState("");

  const locks = useRef(new Set());
  const requested = useRef(false);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;

    return () => {
      mounted.current = false;
    };
  }, []);

  const load = useCallback(async () => {

    if (!enabled || requested.current) return;

    requested.current = true;

    setLoading(true);
    setError("");

    try {

      const response =
        await shoppingApi.getSavedProductIds();

      if (!Array.isArray(response?.product_ids)) {
        throw new Error("Invalid wishlist response.");
      }

      if (!mounted.current) return;

      setIds(
        new Set(response.product_ids.map(String))
      );

      setLoaded(true);

    } catch (err) {

      if (!mounted.current) return;

      requested.current = false;

      setError(
        err.message || "Unable to load saved products."
      );

    } finally {

      if (mounted.current) {
        setLoading(false);
      }
    }

  }, [enabled]);

  const toggle = useCallback(async productId => {

    const id = String(productId);

    if (
      !enabled ||
      !loaded ||
      locks.current.has(id)
    ) {
      return;
    }

    locks.current.add(id);

    setPending(previous => {
      const next = new Set(previous);
      next.add(id);
      return next;
    });

    const wasSaved = ids.has(id);

    try {

      if (wasSaved) {
        await shoppingApi.removeSavedProduct(productId);
      } else {
        await shoppingApi.saveProduct(productId);
      }

      if (!mounted.current) return;

      setIds(previous => {

        const next = new Set(previous);

        if (wasSaved) {
          next.delete(id);
        } else {
          next.add(id);
        }

        return next;
      });

    } finally {

      locks.current.delete(id);

      if (mounted.current) {
        setPending(previous => {

          const next = new Set(previous);

          next.delete(id);

          return next;
        });
      }
    }

  }, [enabled, loaded, ids]);

  const value = useMemo(() => ({
    ids,
    pending,
    loading,
    loaded,
    error,
    load,
    toggle,
    count: ids.size
  }), [
    ids,
    pending,
    loading,
    loaded,
    error,
    load,
    toggle
  ]);

  return (
    <WishlistContext.Provider value={value}>
      {children}
    </WishlistContext.Provider>
  );
}

export function ProductWishlistProvider({ children }) {

  const { user, loading } = useAuth();

  const enabled =
    !loading &&
    Boolean(user) &&
    user.role === "user";

  const sessionKey = enabled
    ? `customer-${user.id ?? user.email}`
    : "guest";

  return (
    <WishlistSession
      key={sessionKey}
      enabled={enabled}
    >
      {children}
    </WishlistSession>
  );
}

export function useProductWishlist() {

  const context = useContext(WishlistContext);

  if (!context) {
    throw new Error(
      "ProductWishlistProvider is missing."
    );
  }

  return context;
}
