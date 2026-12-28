import BusinessSkeleton from "../components/BusinessSkeleton.jsx";
import useDirectory from "./useDirectory.js";
import { matches } from "./directory.mjs";

import React, { useState, useEffect, useRef } from "react";
import { Link, useParams } from "react-router-dom";
import ListingResults from "../components/ListingResults.jsx";

import { getBusinessStatus } from "../components/businessHours.mjs";
import market from "../styles/market.svg";
import "../styles/explore.css";

export default function Explore({
  district,
  categories,
}) {
  const { slug } = useParams();
  const [search, setSearch] = useState("");

  const category = categories.find(
    (item) => item.slug === slug
  );

  const { rows, loading, error, retry } = useDirectory(district);
  const query = search.trim();
  const [open, setOpen] = useState(false);
  const [rated, setRated] = useState(false);
  const [sort, setSort] = useState("default");
  const [now, setNow] = useState(() => new Date());
  const active = useRef(null);
  const listings = useRef(null);
  const input = useRef(null);
  const place = district || "Jharkhand";

  useEffect(() => {
    if (!open) return;
    const timer = setInterval(() => setNow(new Date()), 30000);
    return () => clearInterval(timer);
  }, [open]);

  useEffect(() => {
    const link = active.current;
    if (link) link.parentElement.scrollLeft = link.offsetLeft - link.parentElement.clientWidth / 2 + link.offsetWidth / 2;
  }, [slug]);

  function reset() {
    setSearch("");
    setOpen(false);
    setRated(false);
    setSort("default");
  }

  const results = matches(rows, query, category?.name).filter(row => {
    if (rated && !(Number(row.average_rating) >= 4)) return false;
    if (!open) return true;
    const { type } = getBusinessStatus(row.opening_time, row.closing_time, now);
    return type === "open" || type === "closing";
  });
  if (sort === "rating") results.sort((a, b) =>
    (b.average_rating || 0) - (a.average_rating || 0) || b.review_count - a.review_count);
  if (sort === "name") results.sort((a, b) => a.name.localeCompare(b.name));

  if (slug && !category) {
    return (
      <main className="container section directory-page">
        <h1>Category not found</h1>

        <Link to="/explore" className="outline-button">
          Explore all categories
        </Link>
      </main>
    );
  }

  const title = category?.name || "Explore local";
  const filters = (
    <div className="bd-filters" role="group" aria-label="Filter business listings">
      <button aria-pressed={open} onClick={() => { setNow(new Date()); setOpen(!open); }}>
        <span aria-hidden="true">◷</span> Open now
      </button>
      <button aria-pressed={rated} onClick={() => setRated(!rated)}>
        <span aria-hidden="true">★</span> 4+ stars
      </button>
      <select aria-label="Sort listings" value={sort} onChange={e => setSort(e.target.value)}>
        <option value="default">Default order</option>
        <option value="rating">Highest rated</option>
        <option value="name">Name A–Z</option>
      </select>
      {(open || rated || sort !== "default" || query) && <button onClick={reset}>Reset</button>}
    </div>
  );

  return (
    <main className="bd-page container">
      <nav className="bd-trail" aria-label="Breadcrumb">
        <Link to="/">Home</Link><span aria-hidden="true">/</span>
        <Link to="/explore">Explore</Link>
        {category && <><span aria-hidden="true">/</span><strong>{title}</strong></>}
      </nav>
      <section className="bd-hero">
        <img src={market} alt="" />
        <h1>{title} <span>in {place}</span></h1>
        <p>Find local shops and services by name, category or town.</p>
        <form role="search" onSubmit={e => {
          e.preventDefault();
          listings.current.focus({ preventScroll: true });
          listings.current.scrollIntoView({ block: "start" });
        }}>
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/>
          </svg>
          <input ref={input} type="search" aria-label="Search listings" placeholder="Search by name or town"
            value={search} onChange={e => setSearch(e.target.value)} />
          {search && <button type="button" aria-label="Clear search" onClick={() => {
            setSearch(""); input.current.focus();
          }}>×</button>}
          <button type="submit">Search</button>
        </form>
      </section>
      <nav className="bd-categories" aria-label="Browse categories">
        {[{ name: "All categories", slug: "", icon: "▦" }, ...categories].map(item => {
          const selected = (slug || "") === item.slug;
          return (
            <Link key={item.slug} ref={selected ? active : null} aria-current={selected ? "page" : undefined}
              to={item.slug ? "/explore/" + item.slug : "/explore"}>
              <span aria-hidden="true">{item.icon}</span>{item.name}
            </Link>
          );
        })}
      </nav>
      <section ref={listings} tabIndex={-1} className="bd-results" aria-label="Search results">
        {loading ? <BusinessSkeleton count={6} /> : error ? (
          <div role="alert">Couldn’t load businesses in {place}.{" "}
            <button type="button" className="outline-button" onClick={retry}>Try again</button>
          </div>
        ) : (
          <ListingResults results={results} heading={category ? title : "All listings"}
            search={search} district={place} onResetSearch={reset} filters={filters} />
        )}
      </section>
    </main>
  );
}
