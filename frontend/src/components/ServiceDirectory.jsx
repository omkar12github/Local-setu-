import React from "react";
import { Link } from "react-router-dom";
import { directories } from "../pages/serviceDirectory.mjs";
import "../styles/serviceDirectory.css";

const paths = {
  food: "M16 9v22q0 9 10 9t10-9V9M26 9v62m36 0V9Q46 19 46 44h16",
  healthcare: "M31 9h18v22h22v18H49v22H31V49H9V31h22Z",
  education: "M5 30 40 12l35 18-35 17ZM18 38v18q22 18 44 0V38M74 31v26",
  transport: "M7 53V40l11-5 9-16h27l11 16 8 5v13h-9m-16 0H32m-16 0H7M18 35h47M41 19v16M16 54a8 8 0 1 0 16 0 8 8 0 1 0-16 0m32 0a8 8 0 1 0 16 0 8 8 0 1 0-16 0",
  services: "M68 25A19 19 0 0 1 43 48L21 70a8 8 0 0 1-11-11l22-22A19 19 0 0 1 55 12L42 25l13 13Z"
};

export function ServiceArt({ slug }) {
  return <svg className="sd-art" viewBox="0 0 240 140" aria-hidden="true">
    <circle cx="120" cy="70" r="67" fill="none" stroke="#fff" strokeOpacity=".26" strokeDasharray="3 6"/>
    <circle cx="120" cy="70" r="54" fill="#ffda86"/>
    <path d={paths[slug]} transform="translate(80 30)" stroke="var(--sd-deep)" strokeWidth="5" fill="none" strokeLinecap="round" strokeLinejoin="round"/>
    <path fill="#fff4d1" d="m35 20 4 12 12 4-12 4-4 12-4-12-12-4 12-4zm169 56 3 9 9 3-9 3-3 9-3-9-9-3 9-3z"/>
  </svg>;
}

export function ServiceTabs({ slug }) {
  return <nav className="sd-tabs" aria-label="Service directories">
    {Object.entries(directories).map(([key, item]) =>
      <Link key={key} aria-current={slug === key ? "page" : undefined} to={"/explore/" + key}>{item.title}</Link>
    )}
    <Link to="/explore">All categories →</Link>
  </nav>;
}

export function ServiceFilters({ options, total, group, setGroup, town, setTown }) {
  return <section className="sd-tools" aria-label="Service filters">
    <div>
      <h2>Browse by service</h2>
      <p>Matches keywords in business names and descriptions.</p>
    </div>
    <label>Town
      <select value={town} onChange={event => setTown(event.target.value)}>
        <option value="">All towns</option>
        {options.towns.map(name => <option key={name}>{name}</option>)}
      </select>
    </label>
    <div className="sd-groups" role="group" aria-label="Service type">
      <button type="button" aria-pressed={!group} onClick={() => setGroup("")}>All <b>{total}</b></button>
      {options.groups.map(({name, members}) =>
        <button key={name} type="button" aria-pressed={name === group}
          disabled={!members.length} onClick={() => setGroup(group === name ? "" : name)}>
          {name} <b>{members.length}</b>
        </button>
      )}
    </div>
  </section>;
}
