import React, { useState } from "react";
import { Link } from "react-router-dom";
import { districts } from "../../state/districts.js";
import { columns, reportCSV, selectRows, summarize } from "./reports.mjs";
import bridge from "../../styles/aboutBridge.svg";
import "../../styles/accountOverview.css";
import "../../styles/adminOverview.css";

const workspaces = [
  ["Accounts", "accounts"], ["Reviews", "reviews"], ["Districts", "districts"],
  ["Shopping", "shopping"], ["Jobs", "jobs"], ["Properties", "/admin/properties"],
  ["Support tickets", "/support?view=inbox"], ["Support contacts", "/support?view=settings"]
];

export function AdminOverview({ users, businesses, stats, go, children }) {
  const rows = summarize(districts, users, businesses);
  const waiting = selectRows(rows, "", "pending").filter(row => row.pending).slice(0, 5);
  const cards = [
    ["All accounts", stats.users, "users"], ["Business listings", stats.businesses, "businesses"],
    ["Pending approvals", stats.pending, "pending"], ["Supported districts", districts.length, "reports"]
  ];
  const accounts = [
    ["Individual users", stats.individual, "user"],
    ["Business owners", stats.owners, "business"],
    ["Administrators", users.filter(u => u.role === "admin").length, "admin"]
  ];

  return <div className="ao-stack">
    <header className="ao-hero">
      <img src={bridge} alt="" />
      <small>LOCALSETU ADMINISTRATION</small>
      <h1>Jharkhand overview</h1>
      <p>{stats.pending ? `${stats.pending} business ${stats.pending === 1 ? "listing needs" : "listings need"} review.` : "All business submissions have been reviewed."}</p>
      <button onClick={() => go(stats.pending ? "pending" : "reports")}>
        {stats.pending ? "Review submissions" : "View district reports"} →
      </button>
    </header>
    <div className="ao-metrics">
      {cards.map(([label, n, tab]) => <button className="ao-metric" key={tab} onClick={() => go(tab)}>
        <span>{label}</span><strong>{n}</strong><small>{tab === "reports" ? "Compare districts" : "View records"} →</small>
      </button>)}
    </div>
    <div className="ao-columns">
      <section className="ao-card">
        <h2>Listing status</h2>
        <div className="ap14-track" aria-hidden="true">
          {["approved","pending","rejected"].map(key => <span key={key} data-kind={key}
            style={{width: 100 * stats[key] / (stats.businesses || 1) + "%"}}/>)}
        </div>
        {["approved","pending","rejected"].map(key =>
          <button className="ap14-line" key={key} onClick={() => go(key)}>
            <i data-kind={key}/>{columns[key]}<strong>{stats[key]}</strong>
          </button>)}
      </section>
      <section className="ao-card">
        <h2>Accounts by role</h2>
        {accounts.map(([label, n, role]) =>
          <button className="ap14-line" key={role} onClick={() => go("users", "all", role)}>
            {label}<strong>{n} →</strong>
          </button>)}
        <button onClick={() => go("accounts")}>Manage accounts →</button>
      </section>
    </div>
    <nav className="ao-shortcuts" aria-label="Admin workspaces">
      {workspaces.map(([label, dest]) => dest.startsWith("/")
        ? <Link key={dest} to={dest}>{label}<span>→</span></Link>
        : <button key={dest} onClick={() => go(dest)}>{label}<span>→</span></button>)}
    </nav>
    <section className="ao-card">
      <div className="ao-row"><h2>Pending business approvals</h2><button onClick={() => go("pending")}>View all →</button></div>
      {waiting.length ? <>
        <div className="ap14-districts">
          {waiting.map(row => <button key={row.district}
            onClick={() => go("pending", row.district)}>
            {row.district} · {row.pending}
          </button>)}
        </div>
        {children}
      </> : <p>No pending submissions.</p>}
    </section>
  </div>;
}

export function DistrictReports({ users, businesses, go }) {
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState("pending");
  const rows = selectRows(summarize(districts, users, businesses), query, sort);

  function download() {
    const url = URL.createObjectURL(new Blob([reportCSV(rows)], {type:"text/csv;charset=utf-8"}));
    const link = document.createElement("a");
    link.href = url;
    link.download = "LocalSetu-districts.csv";
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return <section className="ao-card ap14-report">
    <h1>District reports</h1>
    <p>Select a count to open its records. Export includes only the rows shown.</p>
    <div className="ap14-controls">
      <input type="search" aria-label="Search districts" placeholder="Find a district" value={query} onChange={e => setQuery(e.target.value)} />
      <select aria-label="Sort districts" value={sort} onChange={e => setSort(e.target.value)}>
        {Object.entries(columns).map(([key,label]) =>
          <option value={key} key={key}>{key === "district" ? "District A–Z" : label + " · highest first"}</option>)}
      </select>
      <button className="up-primary" disabled={!rows.length} onClick={download}>Export CSV</button>
    </div>
    <p role="status">{rows.length ? rows.length + " rows" : "No matching districts"}</p>
    {!!rows.length && <div className="bp-table-wrap" tabIndex={0} role="region" aria-label="District statistics">
      <table className="bp-table">
        <thead><tr>{Object.values(columns).map(label => <th scope="col" key={label}>{label}</th>)}</tr></thead>
        <tbody>{rows.map(row => <tr key={row.district}>
          <th scope="row">{row.district}</th>
          {Object.keys(columns).slice(1).map(key => <td key={key}>
            {row[key] ? <button aria-label={row.district + " " + columns[key] + " " + row[key]}
              onClick={() => go(key, row.district)}>{row[key]}</button> : 0}
          </td>)}
        </tr>)}</tbody>
      </table>
    </div>}
  </section>;
}
