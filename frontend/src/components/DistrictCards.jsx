import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import { districts } from "../state/districts.js";

import districtApi, {
  districtImageUrl
} from "../services/districtApi.js";

import fallbackImage from "../state/hero.webp";

import "../styles/districtCards.css";

const featured = [
  "Ranchi",
  "East Singhbhum",
  "Deoghar",
  "Palamu"
];

const orderedDistricts = [
  ...featured,
  ...districts.filter(name => !featured.includes(name))
];

export default function DistrictCards({
  changeDistrict,
  currentDistrict = ""
}) {

  const [profiles, setProfiles] = useState([]);
  const [expanded, setExpanded] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {

    const controller = new AbortController();

    districtApi.getAll(controller.signal)

      .then(data => {

        if (
          !controller.signal.aborted &&
          Array.isArray(data.results)
        ) {
          setProfiles(data.results);
        }

      })

      .catch(() => {

        if (!controller.signal.aborted) {
          setProfiles([]);
        }

      })

      .finally(() => {

        if (!controller.signal.aborted) {
          setLoading(false);
        }

      });

    return () => controller.abort();

  }, []);

  const available = orderedDistricts.filter(
    name => name !== currentDistrict
  );

  const visible = expanded
    ? available
    : available.slice(0, 4);

  return (
    <section className="dc-section">

      <div className="dc-heading">

        <div>

          <span>DISCOVER JHARKHAND</span>

          <h2>
            {currentDistrict
              ? "Explore Other Districts"
              : "Explore by District"}
          </h2>

        </div>

        <button
          type="button"
          aria-expanded={expanded}
          aria-controls="dc-grid"
          onClick={() => setExpanded(!expanded)}
        >
          {expanded
            ? "Show Less"
            : "View All Districts"}
          {" \u2192"}
        </button>

      </div>

      <div className="dc-grid" id="dc-grid">

        {visible.map(name => {

          const profile = profiles.find(
            item => item.district === name
          );

          const slug = name
            .toLowerCase()
            .replaceAll(" ", "-");

          const image = profile?.image_url
            ? districtImageUrl(profile.image_url)
            : fallbackImage;

          return (

            <Link
              key={name}
              to={"/district/" + slug}
              className="dc-card"
              onClick={() => changeDistrict(name)}
            >

              <img
                src={image}
                alt={profile?.image_alt || name}
                loading="lazy"
                onError={event => {
                  if (
                    event.currentTarget.getAttribute("src")
                    !== fallbackImage
                  ) {
                    event.currentTarget.src = fallbackImage;
                  }
                }}
              />

              <div className="dc-overlay" />

              <div className="dc-content">

                <div>

                  <small>
                    &#128205; Jharkhand
                  </small>

                  <h3>{name}</h3>

                </div>

                <span className="dc-arrow">
                  &#8599;
                </span>

              </div>

            </Link>

          );
        })}

      </div>

      {loading && (
        <p className="dc-loading" role="status">
          Loading district photographs...
        </p>
      )}

    </section>
  );
}