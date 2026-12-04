import { useEffect, useState } from "react";


// ==========================================
// PUBLIC DATA FETCHING HOOK
// ==========================================

export function useJobData(load) {
  const [retryCount, setRetryCount] = useState(0);

  const [state, setState] = useState({
    data: null,
    loading: true,
    error: "",
    status: null,
  });

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    setState({
      data: null,
      loading: true,
      error: "",
      status: null,
    });

    async function fetchData() {
      try {
        const data = await load(controller.signal);

        if (active) {
          setState({
            data,
            loading: false,
            error: "",
            status: null,
          });
        }
      } catch (error) {
        if (!active || error.name === "AbortError") {
          return;
        }

        setState({
          data: null,
          loading: false,
          error:
            error.message || "Unable to load information.",
          status: error.status || null,
        });
      }
    }

    fetchData();

    return () => {
      active = false;
      controller.abort();
    };
  }, [load, retryCount]);

  return {
    ...state,
    retry: () => setRetryCount((value) => value + 1),
  };
}


// ==========================================
// LOADING STATE
// ==========================================

export function JobLoading({ count = 3 }) {
  return (
    <div
      className="ls-job-card-grid"
      role="status"
      aria-label="Loading information"
    >
      {Array.from({ length: count }, (_, index) => (
        <div
          key={index}
          className="ls-job-card-skeleton ls-job-skeleton"
        />
      ))}
    </div>
  );
}


// ==========================================
// ERROR STATE
// ==========================================

export function JobError({ message, onRetry }) {
  return (
    <div className="ls-job-empty" role="alert">
      <div className="ls-job-empty-icon">⚠</div>

      <h3>Information unavailable</h3>

      <p>{message}</p>

      {onRetry && (
        <button
          type="button"
          className="ls-jobs-primary-button"
          onClick={onRetry}
        >
          Try again
        </button>
      )}
    </div>
  );
}


// ==========================================
// EMPTY STATE
// ==========================================

export function JobEmpty({
  title = "No listings found",
  message = "No matching records are available.",
  children,
}) {
  return (
    <div className="ls-job-empty">
      <div className="ls-job-empty-icon">💼</div>

      <h3>{title}</h3>

      <p>{message}</p>

      {children}
    </div>
  );
}


// ==========================================
// PAGINATION
// ==========================================

export function JobPagination({
  page = 1,
  total = 0,
  pageSize = 12,
  onChange,
}) {
  const totalPages = Math.max(
    1,
    Math.ceil(total / pageSize)
  );

  if (totalPages <= 1 && page === 1) {
    return null;
  }

  return (
    <nav
      className="ls-jobs-pagination"
      aria-label="Listings pagination"
    >
      <button
        type="button"
        disabled={page <= 1}
        onClick={() => onChange(page - 1)}
      >
        ← Previous
      </button>

      <span>
        Page {page} of {totalPages}
      </span>

      <button
        type="button"
        disabled={page >= totalPages}
        onClick={() => onChange(page + 1)}
      >
        Next →
      </button>
    </nav>
  );
}


// ==========================================
// SAFETY INFORMATION
// ==========================================

export function JobSafetyNotice() {
  return (
    <section className="ls-jobs-safety">
      <div
        className="ls-jobs-safety-icon"
        aria-hidden="true"
      >
        🛡️
      </div>

      <div>
        <h3>Recruitment safety</h3>

        <p>
          Never pay recruitment fees or disclose banking
          credentials, OTPs or identity documents to
          unknown employers. Directory moderation does
          not guarantee an employer's legitimacy.
          Application and resume-sharing features are
          currently unavailable.
        </p>
      </div>
    </section>
  );
}