import React from "react";
import { Link } from "react-router-dom";
import "../styles/searchExperience.css";

export default function SearchEmpty({
  search,
  district,
  filtered = false,
  onReset,
  recovery = [],
  onRecover
}) {

  return (
    <section className="sx-empty">

      <div className="sx-icon" aria-hidden="true">
        &#128269;
      </div>

      <h2>
        {search?.trim()
          ? "No matching businesses found"
          : filtered ? "No listings match this selection" : "No businesses available yet"}
      </h2>

      <p>
        {search?.trim() ? (
          <>
            We couldn't find results for{" "}
            <strong>"{search.trim()}"</strong>
            {" in "}
            <strong>{district || "Jharkhand"}</strong>.
          </>
        ) : (
          <>
            {filtered ? "Try clearing filters or choosing another category." : "No approved businesses are currently available for this selection."}
          </>
        )}
      </p>

      <p>
        Try another keyword, select a different
        district or explore these categories.
      </p>

      <div className="sx-actions">

        {onReset && (
          <button
            type="button"
            className="sx-reset"
            onClick={onReset}
          >
            Clear All Filters
          </button>
        )}

        <Link
          className="sx-explore"
          to="/explore"
        >
          Explore Categories &rarr;
        </Link>

      </div>

      {recovery.length > 0 && onRecover && (
        <div className="sx-recovery">
          <h3>Try a broader or related search</h3>

          <div className="sx-recovery-grid">
            {recovery.map(item => (
              <button
                key={item.query + ":" + item.town}
                type="button"
                onClick={() => onRecover(item)}
              >
                <span>{item.label}</span>
                <span aria-hidden="true">&rarr;</span>
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="sx-recommendations">

        <Link to="/shopping">
          &#128717; Shopping
        </Link>

        <Link to="/jobs">
          &#128188; Jobs
        </Link>

        <Link to="/explore/property">
          &#127968; Property
        </Link>

        <Link to="/explore/food">
          &#127828; Food
        </Link>

        <Link to="/explore/healthcare">
          &#127973; Healthcare
        </Link>

      </div>

      <div className="sx-business">

        <span>Own a local business?</span>

        <Link to="/add-business">
          List your business &rarr;
        </Link>

      </div>

    </section>
  );
}
