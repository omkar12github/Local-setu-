import React from "react";
import { Link, useLocation } from "react-router-dom";
import { reportPath } from "./reportPath.mjs";
import "../styles/launch.css";

export function ReportListing() {
  const path = reportPath(useLocation().pathname);
  if (!path) return null;
  return <aside className="launch-report">
    <span>Incorrect details or suspicious activity?</span>
    <Link to={"/support?view=new&listing=" + encodeURIComponent(path)}>Report this listing →</Link>
  </aside>;
}

export function Recovery({ failed = false }) {
  return <main className="launch-wrap launch-recovery">
    <div className="launch-banner">
      <strong>{failed ? "PAGE ERROR" : "404 · PAGE NOT FOUND"}</strong>
      <h1>{failed ? "This page couldn’t load" : "We couldn’t find this page"}</h1>
      <p>{failed ? "Try reloading. If the problem continues, tell support which page you were opening." : "The link may have changed or the listing may have been removed."}</p>
      <div className="launch-links">
        {failed && <button onClick={() => window.location.reload()}>Reload page</button>}
        <Link to="/">Home</Link><Link to="/explore">Explore listings</Link>
        <Link to="/support">Help centre</Link>
      </div>
    </div>
  </main>;
}

export class RouteBoundary extends React.Component {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? <Recovery failed /> : this.props.children; }
}
