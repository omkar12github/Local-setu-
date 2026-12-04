import { useRef, useState } from "react";

export {
  useShoppingResource,
  DetailPagination,
} from "./ShoppingDetailShared";


export function OwnerStatus({ status }) {
  return (
    <span className={`os-status os-${status || "pending"}`}>
      {String(status || "pending").replaceAll("_", " ")}
    </span>
  );
}


export function OwnerState({ resource }) {
  if (resource.loading) {
    return <div className="os-empty">Loading records...</div>;
  }

  if (resource.error) {
    return (
      <div className="os-error" role="alert">
        <p>{resource.error}</p>

        <button
          type="button"
          onClick={resource.retry}
        >
          Try again
        </button>
      </div>
    );
  }

  return null;
}


export function useOwnerAction() {
  const lock = useRef(false);

  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function run(action, successMessage) {
    if (lock.current) return false;

    lock.current = true;

    setBusy(true);
    setMessage("");
    setError("");

    try {
      await action();

      setMessage(successMessage || "Changes saved.");

      return true;

    } catch (err) {
      const details = err.data;

      let fieldError = "";

      if (details && typeof details === "object") {
        fieldError = Object.entries(details)
          .filter(([, value]) => Array.isArray(value))
          .map(([key, value]) => `${key}: ${value.join(", ")}`)
          .join(" ");
      }

      setError(
        fieldError ||
        err.message ||
        "Unable to complete request."
      );

      return false;

    } finally {
      lock.current = false;
      setBusy(false);
    }
  }

  return { busy, message, error, run };
}


export function OwnerMessages({ action }) {
  return (
    <>
      {action.error && (
        <p className="os-error" role="alert">
          {action.error}
        </p>
      )}

      {action.message && (
        <p className="os-success" role="status">
          {action.message}
        </p>
      )}
    </>
  );
}