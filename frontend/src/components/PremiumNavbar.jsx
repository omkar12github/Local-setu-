import React, { useEffect, useRef, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import BrandLogo from "./BrandLogo.jsx";
import { districts } from "../state/districts.js";
import "../styles/premiumNavbar.css";

export default function PremiumNavbar({
  district,
  changeDistrict,
  categories,
  children
}) {
  const [mobile, setMobile] = useState(false);
  const [explore, setExplore] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const header = useRef(null);
  const toggle = useRef(null);
  const exploreButton = useRef(null);

  function closeMenus() {
    setMobile(false);
    setExplore(false);
  }

  useEffect(() => {
    closeMenus();
  }, [location.pathname, location.search]);

  useEffect(() => {
    function outside(event) {
      if (!header.current?.contains(event.target)) {
        closeMenus();
      }
    }

    function escape(event) {
      if (event.key === "Escape") {
        if (explore) {
          setExplore(false);
          exploreButton.current?.focus();
        } else if (mobile) {
          closeMenus();
          toggle.current?.focus();
        }
      }
    }

    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape);

    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", escape);
    };
  }, [explore, mobile]);

  return (
    <header className="pn-header" ref={header} onBlur={event => {
      if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) closeMenus();
    }}>
      <div className="pn-container">

        <BrandLogo variant="header" />

        <button
          type="button"
          ref={toggle}
          className="pn-toggle"
          aria-label={mobile ? "Close navigation" : "Open navigation"}
          aria-expanded={mobile}
          aria-controls="pn-navigation"
          onClick={() => {
            setMobile(!mobile);
            setExplore(false);
          }}
        >
          {mobile ? "\u2715" : "\u2630"}
        </button>

        <div
          id="pn-navigation"
          className={"pn-navigation" + (mobile ? " pn-open" : "")}
        >
          <nav className="pn-links" aria-label="Main navigation">

            <NavLink to="/" end onClick={closeMenus}>
              Home
            </NavLink>

            <div className="pn-explore">
              <button
                ref={exploreButton}
                type="button"
                className="pn-explore-button"
                aria-expanded={explore}
                aria-controls="pn-categories"
                onClick={() => setExplore(!explore)}
              >
                Explore
                <span aria-hidden="true">&#9662;</span>
              </button>

              <div
                id="pn-categories"
                className="pn-dropdown"
                hidden={!explore}
              >
                <h3>Explore Jharkhand</h3>

                <div className="pn-category-grid">
                  {categories.map(item => (
                    <Link
                      key={item.slug}
                      onClick={closeMenus}
                      to={
                        item.slug === "shopping"
                          ? "/shopping"
                          : item.slug === "jobs"
                          ? "/jobs"
                          : "/explore/" + item.slug
                      }
                    >
                      <span aria-hidden="true">{item.icon}</span>
                      {item.name}
                    </Link>
                  ))}
                </div>

                <Link
                  className="pn-view-all"
                  to="/explore"
                  onClick={closeMenus}
                >
                  Explore all categories &rarr;
                </Link>
              </div>
            </div>

            <NavLink to="/explore/businesses" onClick={closeMenus}>
              Businesses
            </NavLink>

            <NavLink to="/shopping" onClick={closeMenus}>
              Shopping
            </NavLink>

            <NavLink to="/jobs" onClick={closeMenus}>
              Jobs
            </NavLink>

            <NavLink to="/explore/property" onClick={closeMenus}>
              Property
            </NavLink>

            <NavLink to="/about" onClick={closeMenus}>
              About
            </NavLink>

          </nav>

          <div className="pn-actions">

            {location.pathname !== "/" && (
              <select
                className="pn-district"
                aria-label="Choose district"
                value={district}
                onChange={event => {
                  const next = event.target.value;

                  changeDistrict(next);

                  if (location.pathname.startsWith("/district/")) {
                    navigate(
                      next
                        ? "/district/" + next.toLowerCase().replaceAll(" ", "-")
                        : "/"
                    );
                  }
                  closeMenus();
                }}
              >
                <option value="">All districts</option>

                {districts.map(name => (
                  <option key={name} value={name}>
                    {name}
                  </option>
                ))}
              </select>
            )}

            <Link
              to="/add-business"
              className="pn-business"
              onClick={closeMenus}
            >
              + List Business
            </Link>

            {children}

          </div>
        </div>
      </div>
    </header>
  );
}
