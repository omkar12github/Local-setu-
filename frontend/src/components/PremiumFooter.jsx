import React from "react";
import { Link } from "react-router-dom";
import BrandLogo from "./BrandLogo.jsx";
import { districts } from "../state/districts.js";
import { useAuth } from "../context/AuthContext.jsx";
import { dashboardPath } from "../services/authHelpers.js";
import "../styles/premiumFooter.css";

export default function PremiumFooter({ changeDistrict }) {

  const { user, loading } = useAuth();

  const quickLinks = [
    ["Home", "/"],
    ["Explore Local", "/explore"],
    ["Shopping", "/shopping"],
    ["Jobs", "/jobs"],
    ["Properties", "/explore/property"],
    ["About Us", "/about"],
    ["Contact & help centre", "/support"]
  ];

  const services = [
    ["Local Businesses", "/explore/businesses"],
    ["Food & Restaurants", "/explore/food"],
    ["Healthcare", "/explore/healthcare"],
    ["Education", "/explore/education"],
    ["Transport", "/explore/transport"],
    ["Local Services", "/explore/services"]
  ];

  function scrollTop() {
    const reduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    window.scrollTo({
      top: 0,
      behavior: reduced ? "auto" : "smooth"
    });
  }

  return (
    <footer className="pf-footer">

      <div className="pf-container">

        <section className="pf-banner">

          <div>
            <span className="pf-eyebrow">
              GROW WITH LOCALSETU
            </span>

            <h2>
              Take your business across Jharkhand.
            </h2>

            <p>
              Connect with local customers and reach
              communities across all 24 districts.
            </p>
          </div>

          <Link
            to="/add-business"
            className="pf-cta"
          >
            + List Your Business
          </Link>

        </section>

        <div className="pf-main">

          <div className="pf-brand">

            <div className="pf-logo">
              <BrandLogo variant="footer" />
            </div>

            <h3>
              &#128591; Johar Jharkhand
            </h3>

            <p>
              Discover businesses, jobs, shopping,
              properties and everyday services across
              Jharkhand.
            </p>

            <div className="pf-location">
              &#128205; Jharkhand, India
            </div>

          </div>

          <div className="pf-column">
            <h3>Quick Links</h3>

            {quickLinks.map(([label, path]) => (
              <Link key={path} to={path}>
                {label}
              </Link>
            ))}
          </div>

          <div className="pf-column">
            <h3>Our Services</h3>

            {services.map(([label, path]) => (
              <Link key={path} to={path}>
                {label}
              </Link>
            ))}
          </div>

          <div className="pf-column">
            <h3>Get Started</h3>

            <Link to="/add-business">
              Register Your Business
            </Link>

            <Link to="/jobs/listings">
              Find a Job
            </Link>

            <Link to="/shopping/shops">
              Explore Shops
            </Link>

            <Link to="/shopping/products">
              Browse Products
            </Link>

            {!loading && (
              user ? (
                <Link to={dashboardPath(user.role)}>
                  My Dashboard
                </Link>
              ) : (
                <>
                  <Link to="/login">
                    Sign In
                  </Link>

                  <Link to="/register">
                    Create Account
                  </Link>
                </>
              )
            )}

          </div>

        </div>

        <section className="pf-district-section">

          <div className="pf-district-heading">

            <h3>Explore Jharkhand</h3>

            <span>
              {districts.length} Districts
            </span>

          </div>

          <div className="pf-district-grid">

            {districts.map(name => (

              <Link
                key={name}
                to={
                  "/district/" +
                  name.toLowerCase().replaceAll(" ", "-")
                }
                onClick={() => changeDistrict(name)}
              >
                {name}
              </Link>

            ))}

          </div>

        </section>

        <nav aria-label="Policies" className="launch-policies">
          <Link to="/privacy">Privacy Policy</Link>
          <Link to="/terms">Terms of Use</Link>
          <Link to="/disclaimer">Disclaimer</Link>
        </nav>
        <div className="pf-bottom">

          <p>
            &copy; {new Date().getFullYear()} LocalSetu.
            All rights reserved.
          </p>

          <p className="pf-made">
            Made with <span>&#10084;</span> in Jharkhand
          </p>

          <button
            type="button"
            className="pf-top"
            onClick={scrollTop}
            aria-label="Back to top"
          >
            &uarr;
          </button>

        </div>

      </div>

    </footer>
  );
}
