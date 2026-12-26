import {districts as areas} from "../state/districts.js";

import React from "react";
import { Link } from "react-router-dom";

export default function About() {
  return (
    <main className="directory-page">
      <section className="page-hero">
        <div className="container">
          <div className="breadcrumbs">
            <Link to="/">Home</Link>
            <span>/</span>
            <span>About Us</span>
          </div>

          <h1>About LocalSetu</h1>

          <p>Your District. Everything Local.</p>
        </div>
      </section>

      <section className="container section">
        <div className="about-card">
          <h2>Connecting local communities</h2>

          <p>
            LocalSetu is a hyperlocal digital platform
            designed to connect people, businesses and
            services in Jharkhand.
          </p>

          <h2>Our Mission</h2>

          <p>
            To make local information easily accessible,
            support small businesses and help residents
            discover opportunities in their districts.
          </p>

          <h2>Our Districts</h2>

          <div className="about-districts">
            {areas.map(d=><Link key={d} to={"/district/"+d.toLowerCase().replaceAll(" ","-")}>{d}</Link>)}
          </div>
          <Link
            to="/explore"
            className="primary-button"
          >
            Start Exploring →
          </Link>
        </div>
      </section>
    </main>
  );
}
