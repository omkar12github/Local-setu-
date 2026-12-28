import React from "react";
import { Link } from "react-router-dom";
import useDirectory from "../pages/useDirectory.js";
import { useSavedBusinesses } from "../context/SavedBusinessContext.jsx";
import bridge from "../styles/aboutBridge.svg";
import market from "../styles/market.svg";
import "../styles/accountOverview.css";

function Welcome({ user, business, children }) {
  return (
    <header className="ao-hero">
      <img src={business ? market : bridge} alt="" />
      <small>{business ? "BUSINESS ACCOUNT" : "MY LOCALSETU"}</small>
      <h1>Welcome back, {user.name || "there"}</h1>
      {children}
    </header>
  );
}

function Shortcuts({ items }) {
  return (
    <nav className="ao-shortcuts" aria-label="Quick actions">
      {items.map(([label, action]) => {
        const content = (
          <>
            {label}
            <span aria-hidden="true">→</span>
          </>
        );
        return typeof action === "string" ? (
          <Link key={label} to={action}>
            {content}
          </Link>
        ) : (
          <button key={label} type="button" onClick={action}>
            {content}
          </button>
        );
      })}
    </nav>
  );
}

function Metric({ label, value, detail, action }) {
  return (
    <button type="button" className="ao-metric" onClick={action}>
      <span>{label}</span>
      <strong>{value}</strong>
      <small>{detail} →</small>
    </button>
  );
}

function Places({ items }) {
  return items.map((item) => (
    <Link key={item.id} className="ao-place" to={"/business/" + item.id}>
      <span aria-hidden="true">
        {item.name?.trim().slice(0, 1).toUpperCase()}
      </span>
      <div>
        <strong>{item.name}</strong>
        <small>
          {[item.category, item.location, item.district]
            .filter(Boolean)
            .join(" · ")}
        </small>
      </div>
      <span aria-hidden="true">→</span>
    </Link>
  ));
}

export function CustomerOverview({
  user,
  district,
  categories,
  changeTab,
  explore,
}) {
  const directory = useDirectory(district);
  const saved = useSavedBusinesses();
  const place = district || "Jharkhand";
  const favourites = saved.savedBusinesses
    .filter((r) => r.business)
    .map(({ business: b }) => ({
      id: b.id,
      name: b.business_name,
      location: b.town,
      category: b.category,
      district: b.district,
    }));
  const byDistrict = Object.entries(saved.stats?.byDistrict || {});
  const unavailable = directory.error || directory.loading;
  return (
    <div className="ao-stack">
      <Welcome user={user}>
        <p>Explore {place} or pick up where you left off.</p>
        <Link to="/explore">Explore local →</Link>
      </Welcome>
      <div className="ao-metrics">
        <Metric
          label="Saved businesses"
          value={saved.loaded ? saved.savedCount : "—"}
          detail="View favourites"
          action={() => changeTab("saved")}
        />
        <Metric
          label={"Listings in " + place}
          value={unavailable ? "—" : directory.rows.length}
          detail="Browse directory"
          action={explore}
        />
        <Metric
          label="Home district"
          value={user.district || "Not set"}
          detail="Edit profile"
          action={() => changeTab("profile")}
        />
        <Metric
          label="Account"
          value={user.is_verified ? "Verified" : "Not verified"}
          detail="View settings"
          action={() => changeTab("settings")}
        />
      </div>
      <Shortcuts
        items={[
          ["My shopping", () => changeTab("shopping")],
          ["My careers", () => changeTab("careers")],
          ["Job applications", "/jobs/applications"],
          ["Saved jobs", "/jobs/saved"],
          ["Saved properties", "/property/saved"],
          ["Property enquiries", "/property/enquiries"],
          ["My support tickets", "/support?view=inbox"],
          ["Help center", "/support"],
        ]}
      />
      <div className="ao-columns">
        <section className="ao-card">
          <h2>Saved businesses</h2>
          {saved.loading ? (
            <p role="status">Loading favourites…</p>
          ) : saved.error || !saved.loaded ? (
            <button onClick={saved.refresh}>Retry loading favourites</button>
          ) : favourites.length ? (
            <>
              <Places items={favourites.slice(0, 3)} />
              <div className="ao-tags">
                {byDistrict.map(([name, n]) => (
                  <span key={name}>
                    {name} · {n}
                  </span>
                ))}
              </div>
              <button onClick={() => changeTab("saved")}>
                View all saved →
              </button>
            </>
          ) : (
            <p>
              Save a business using the heart on its listing.{" "}
              <Link to="/explore">Find businesses →</Link>
            </p>
          )}
        </section>
        <section className="ao-card">
          <h2>Discover {place}</h2>
          {directory.loading ? (
            <p role="status">Loading local businesses…</p>
          ) : directory.error ? (
            <button onClick={directory.retry}>Retry loading listings</button>
          ) : directory.rows.length ? (
            <Places items={directory.rows.slice(0, 4)} />
          ) : (
            <p>No public listings here yet. Try another district.</p>
          )}
          <Link to="/explore">Browse all listings →</Link>
        </section>
      </div>
      <section className="ao-card">
        <h2>Explore by category</h2>
        <div className="ao-tags">
          {categories.map((item) => (
            <Link key={item.slug} to={"/explore/" + item.slug}>
              {item.icon} {item.name}
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}

export function OwnerOverview({
  user,
  stats,
  ready,
  changeTab,
  showBusinesses,
  children,
}) {
  const cards = [
    ["all", "Total businesses", stats.total],
    ["approved", "Approved", stats.approved],
    ["pending", "Pending review", stats.pending],
    ["rejected", "Rejected", stats.rejected],
  ];
  return (
    <div className="ao-stack">
      <Welcome user={user} business>
        <p>
          {!ready
            ? "Manage listings and customer reviews."
            : stats.rejected
              ? "Review rejected listings and update their details."
              : stats.pending
                ? "Check the status of listings awaiting approval."
                : stats.total
                  ? "Keep your listings, photos and contact details current."
                  : "Create your first listing to reach local customers."}
        </p>
        {ready && (stats.rejected > 0 || stats.pending > 0) ? (
          <button
            onClick={() =>
              showBusinesses(stats.rejected ? "rejected" : "pending")
            }
          >
            Review listings →
          </button>
        ) : (
          <button onClick={() => changeTab("add")}>+ Add business</button>
        )}
      </Welcome>
      <div className="ao-metrics">
        {cards.map(([status, label, n]) => (
          <Metric
            key={status}
            label={label}
            value={ready ? n : "—"}
            detail="View listings"
            action={() => showBusinesses(status)}
          />
        ))}
      </div>
      <Shortcuts
        items={[
          ["Add business", () => changeTab("add")],
          ["Manage photos", "/business/images"],
          ["Customer reviews", () => changeTab("reviews")],
          ["Shop & products", () => changeTab("shopping")],
          ["Manage jobs", () => changeTab("jobs")],
          ["My properties", "/property/owner"],
          ["Property enquiries", "/property/owner/enquiries"],
          ["Support tickets", "/support?view=inbox"],
        ]}
      />
      <section className="ao-card">
        <div className="ao-row">
          <h2>Recent businesses</h2>
          <button onClick={() => showBusinesses("all")}>View all →</button>
        </div>
        {children}
      </section>
    </div>
  );
}
