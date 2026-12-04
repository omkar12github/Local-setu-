import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

export function useShoppingResource(load) {
  const [revision, setRevision] = useState(0);
  const [result, setResult] = useState(null);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    async function fetchData() {
      try {
        const data = await load(controller.signal);

        if (active) {
          setResult({
            load,
            revision,
            data,
            error: "",
          });
        }
      } catch (error) {
        if (!active || controller.signal.aborted) {
          return;
        }

        setResult({
          load,
          revision,
          data: null,
          error: error.message || "Unable to load data.",
        });
      }
    }

    fetchData();

    return () => {
      active = false;
      controller.abort();
    };
  }, [load, revision]);

  const current =
    result?.load === load &&
    result?.revision === revision
      ? result
      : null;

  return {
    data: current?.data || null,
    loading: !current,
    error: current?.error || "",
    retry: () => setRevision((value) => value + 1),
  };
}

export function DetailState({
  loading,
  error,
  empty,
  onRetry,
}) {
  return (
    <div className="ls-shop-state" role="status">
      {loading ? (
        <strong>Loading information...</strong>
      ) : error ? (
        <>
          <strong>Unable to load information</strong>
          <p>{error}</p>

          <button
            type="button"
            className="ls-shop-outline-button"
            onClick={onRetry}
          >
            Try again
          </button>

          <Link to="/shopping">
            Return to shopping
          </Link>
        </>
      ) : (
        <p>{empty || "Nothing available yet."}</p>
      )}
    </div>
  );
}

export function DetailPagination({
  page,
  data,
  onChange,
}) {
  if (!data?.next && !data?.previous) {
    return null;
  }

  return (
    <div className="ls-listing-pagination">
      <div className="ls-listing-page-buttons">
        <button
          type="button"
          disabled={!data.previous || page <= 1}
          onClick={() => onChange(page - 1)}
        >
          ← Previous
        </button>

        <span>Page {page}</span>

        <button
          type="button"
          disabled={!data.next}
          onClick={() => onChange(page + 1)}
        >
          Next →
        </button>
      </div>
    </div>
  );
}