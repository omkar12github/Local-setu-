import BusinessSkeleton from "../components/BusinessSkeleton.jsx";
import useDirectory from "./useDirectory.js";
import { matches } from "./directory.mjs";

import React, { useState, useEffect, useRef } from "react";
import { Link, useParams } from "react-router-dom";
import ListingResults from "../components/ListingResults.jsx";

import { getBusinessStatus } from "../components/businessHours.mjs";
import market from "../styles/market.svg";
import "../styles/explore.css";
import { directories, serviceOptions } from "./serviceDirectory.mjs";
import { ServiceArt, ServiceTabs, ServiceFilters } from "../components/ServiceDirectory.jsx";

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
  const directory = Object.hasOwn(directories, slug) ? directories[slug] : null;
  const [group, setGroup] = useState("");
  const [town, setTown] = useState("");
  const categoryRows = React.useMemo(() => matches(rows, "", category?.name), [rows, category?.name]);
  const options = React.useMemo(() => directory && serviceOptions(directory, categoryRows),
    [directory, categoryRows]);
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
    setGroup("");
    setTown("");
    setOpen(false);
    setRated(false);
    setSort("default");
  }

  const source = options?.groups.find(item => item.name === group)?.members || categoryRows;
  const results = matches(source, query).filter(row => {
    if (town && row.location?.trim() !== town) return false;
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

  const title = directory?.title || category?.name || "Explore local";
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
      {(open || rated || sort !== "default" || query || group || town) && <button onClick={reset}>Reset</button>}
    </div>
  );

  return (
    <main className="bd-page container" data-service={directory ? slug : undefined}>
      <nav className="bd-trail" aria-label="Breadcrumb">
        <Link to="/">Home</Link><span aria-hidden="true">/</span>
        <Link to="/explore">Explore</Link>
        {category && <><span aria-hidden="true">/</span><strong>{title}</strong></>}
      </nav>
      <section className="bd-hero">
        {directory ? <ServiceArt slug={slug}/> : <img src={market} alt="" />}
        <h1>{title} <span>in {place}</span></h1>
        <p>{directory?.intro || "Find local shops and services by name, category or town."}</p>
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
      {directory ? <ServiceTabs slug={slug}/> : <nav className="bd-categories" aria-label="Browse categories">
        {[{ name: "All categories", slug: "", icon: "▦" }, ...categories].map(item => {
          const selected = (slug || "") === item.slug;
          return (
            <Link key={item.slug} ref={selected ? active : null} aria-current={selected ? "page" : undefined}
              to={item.slug ? "/explore/" + item.slug : "/explore"}>
              <span aria-hidden="true">{item.icon}</span>{item.name}
            </Link>
          );
        })}
      </nav>}
      {directory && !loading && !error && categoryRows.length > 0 &&
        <ServiceFilters options={options} total={categoryRows.length} group={group}
          setGroup={setGroup} town={town} setTown={setTown} />}
      <section ref={listings} tabIndex={-1} className="bd-results" aria-label="Search results">
        {loading ? <BusinessSkeleton count={6} /> : error ? (
          <div role="alert">Couldn’t load businesses in {place}.{" "}
            <button type="button" className="outline-button" onClick={retry}>Try again</button>
          </div>
        ) : (
          <ListingResults emptyContent={directory && !categoryRows.length ? (
            <div className="sd-empty">
              <h2>No {title.toLowerCase()} listings in {place} yet</h2>
              <p>{district ? "Try another district or explore other local businesses." : "Explore other categories or add your business."}</p>
              <Link to="/explore">Explore all categories</Link>
              <Link to="/add-business">List a business →</Link>
            </div>
          ) : null} results={results} heading={category ? title : "All listings"}
            search={search} district={place} onResetSearch={reset} filters={filters} />
        )}
      </section>
    </main>
  );
}
