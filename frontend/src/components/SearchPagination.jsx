import React from "react";
import "../styles/searchPagination.css";

export default function SearchPagination({
  page,
  totalPages,
  count,
  pageSize,
  onChange
}) {

  if (totalPages <= 1) return null;

  const start = Math.max(
    1,
    Math.min(page - 2, totalPages - 4)
  );

  const end = Math.min(totalPages, start + 4);

  const pages = [];

  for (let i = start; i <= end; i++) {
    pages.push(i);
  }

  function goToPage(value) {

    if (
      value < 1 ||
      value > totalPages ||
      value === page
    ) return;

    onChange(value);

    const reduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    document.getElementById("listings")
      ?.scrollIntoView({
        behavior: reduced ? "auto" : "smooth"
      });
  }

  return (
    <nav
      className="sp-container"
      aria-label="Business results pagination"
    >

      <p className="sp-info">
        Showing {(page - 1) * pageSize + 1}
        {" - "}
        {Math.min(page * pageSize, count)}
        {" of "}
        {count} businesses
      </p>

      <div className="sp-controls">

        <button
          type="button"
          disabled={page === 1}
          onClick={() => goToPage(page - 1)}
        >
          &larr; Previous
        </button>

        {start > 1 && (
          <>
            <button
              type="button"
              onClick={() => goToPage(1)}
            >
              1
            </button>

            {start > 2 && <span>...</span>}
          </>
        )}

        {pages.map(number => (
          <button
            key={number}
            type="button"
            className={
              number === page ? "sp-active" : ""
            }
            aria-current={
              number === page ? "page" : undefined
            }
            onClick={() => goToPage(number)}
          >
            {number}
          </button>
        ))}

        {end < totalPages && (
          <>
            {end < totalPages - 1 && <span>...</span>}

            <button
              type="button"
              onClick={() => goToPage(totalPages)}
            >
              {totalPages}
            </button>
          </>
        )}

        <button
          type="button"
          disabled={page === totalPages}
          onClick={() => goToPage(page + 1)}
        >
          Next &rarr;
        </button>

      </div>
    </nav>
  );
}