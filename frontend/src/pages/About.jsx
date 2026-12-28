import React from "react";
import { Link } from "react-router-dom";
import { districts } from "../state/districts.js";
import bridge from "../styles/aboutBridge.svg";
import "../styles/aboutLocalSetu.css";

export default function About() {
  return (
    <main className="container ls-about">
      <nav aria-label="Breadcrumb">
        <Link to="/">Home</Link>
        <span aria-hidden="true">/</span>
        <strong aria-current="page">About us</strong>
      </nav>

      <header className="la-hero">
        <img src={bridge} alt="" />
        <h1>About <span>LocalSetu</span></h1>
        <p>Your district. Everything local.</p>
        <Link to="/explore">Start exploring <span aria-hidden="true">→</span></Link>
      </header>

      <div className="la-story">
        <section>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <circle cx="9" cy="8" r="3.5" />
            <path d="M2 20v-1a7 6 0 0 1 14 0v1M16 5a3 3 0 0 1 0 6m1 3q5 1 5 6" />
          </svg>
          <h2>Connecting local communities</h2>
          <p>LocalSetu brings shops, services, jobs and properties across Jharkhand together in one place. Choose your district to see what’s nearby.</p>
        </section>
        <section>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <circle cx="11" cy="13" r="9" /><circle cx="11" cy="13" r="5" />
            <path d="M11 13 21 3m-4 4V2m0 5h5" />
          </svg>
          <h2>Our mission</h2>
          <p>We want residents to find the right local service or opportunity, and small businesses to reach customers in their own communities.</p>
        </section>
      </div>

      <section aria-labelledby="la-title">
        <h2 id="la-title">Explore Jharkhand <span>{districts.length} districts</span></h2>
        <ul className="la-grid">
          {districts.map(name => (
            <li key={name}>
              <Link to={"/district/" + name.toLowerCase().replaceAll(" ", "-")}>
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z" />
                  <circle cx="12" cy="10" r="2.8" />
                </svg>
                {name}
                <span aria-hidden="true">›</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
