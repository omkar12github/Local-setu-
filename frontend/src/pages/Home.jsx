import React, { useState } from "react";
import { Link } from "react-router-dom";
import { districts } from "../state/districts.js";
import useDirectory from "./useDirectory.js";
import { matches } from "./directory.mjs";
import ListingResults from "../components/ListingResults.jsx";
import "../state/home.css";

const top = ["shopping", "jobs", "property", "food", "services", "healthcare"];
const featured = ["Ranchi", "East Singhbhum", "Deoghar", "Palamu"];
const names = { shopping: "Shops", services: "Services" };
const places = [...featured, ...districts.filter(d => !featured.includes(d))];

export default function Home({ district, changeDistrict, categories }) {
  const [search, setSearch] = useState("");
  const [more, setMore] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const { rows, loading, error, retry } = useDirectory(district);
  const label = district || "Jharkhand";
  const ordered = [
    ...top.map(slug => categories.find(item => item.slug === slug)).filter(Boolean),
    ...categories.filter(item => !top.includes(item.slug))
  ];
  const suffix = district ? "?district=" + encodeURIComponent(district) : "";
  const routes = { shopping: "/shopping/shops" + suffix, jobs: "/jobs/listings" + suffix };

  return (
    <main className="jh-home">
      <section className="jh-land">
        <div className="jh-welcome"><span aria-hidden="true">🙏</span>JOHAR<br/>JHARKHAND</div>
        <h1>Discover<br/><span>{label}.</span></h1>
        <p>Find local shops, jobs, homes and services.</p>
        <form role="search" onSubmit={event => {
          event.preventDefault();
          document.getElementById("listings")?.scrollIntoView();
        }}>
          <select aria-label="Search district" value={district}
            onChange={event => changeDistrict(event.target.value)}>
            <option value="">All districts</option>
            {districts.map(d => <option key={d}>{d}</option>)}
          </select>
          <input type="search" aria-label={"Search businesses in " + label}
            placeholder="Search businesses, towns or services" value={search}
            onChange={event => setSearch(event.target.value)}/>
          <button type="submit">Search</button>
        </form>
      </section>
      <div className="jh-body">
        <section id="categories">
          <div className="jh-bar">
            <h2>Browse categories</h2>
            <button aria-expanded={more} aria-controls="jh-cats" onClick={() => setMore(!more)}>
              {more ? "Show less ↑" : "View all →"}
            </button>
          </div>
          <div id="jh-cats" className="jh-choices">
            {ordered.slice(0, more ? ordered.length : 6).map(({slug, name, icon}) => {
              const i = top.indexOf(slug);
              return <Link key={slug} to={routes[slug] || "/explore/" + slug}>
                {i < 0 ? <span aria-hidden="true">{icon}</span> :
                  <i aria-hidden="true" style={{backgroundPosition:
                    (([161,409,650,894,1137,1379][i]-75)/1386*100)+"% 69%"}}/>}
                {names[slug] || name}
              </Link>;
            })}
          </div>
        </section>
        <section>
          <div className="jh-bar">
            <h2>Explore by district</h2>
            <button aria-expanded={expanded} aria-controls="jh-places"
              onClick={() => setExpanded(!expanded)}>
              {expanded ? "Show less ↑" : "View all districts →"}
            </button>
          </div>
          <div className="jh-places" id="jh-places">
            {places.slice(0, expanded ? places.length : 4).map((d,i) =>
              <Link key={d} to={"/district/" + d.toLowerCase().replaceAll(" ", "-")}
                onClick={() => changeDistrict(d)}>
                {i < 4 && <i aria-hidden="true" style={{backgroundPosition:
                  [3.5,35,66.5,97][i]+"% 94.9%"}}/>}
                <strong>{d}</strong>
              </Link>
            )}
          </div>
        </section>
      </div>
      <section className="container section" id="listings">
        {loading ? <p role="status">Loading businesses…</p> :
          error ? <div role="alert">Directory unavailable. <button onClick={retry}>Try again</button></div> :
          <ListingResults results={matches(rows, search)} search={search}
            heading={(search.trim() ? "Search results in " : "Local businesses in ") + label}/>}
        <Link className="outline-button" to="/explore/businesses">Explore businesses →</Link>
      </section>
    </main>
  );
}
