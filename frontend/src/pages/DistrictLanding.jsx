import React from "react";
import { Link } from "react-router-dom";

export default function DistrictLanding({
  name,
  changeDistrict
}) {
  const district = encodeURIComponent(name);

  const introduction = `Explore shops, jobs and local services across ${name}, Jharkhand.`;

  return (
    <main className="container section directory-page">
      <h1>Discover {name} with Local Setu</h1>

      <p>{introduction}</p>

      <h2>Explore {name}</h2>

      <div style={{
        display: "grid",
        gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
        gap: "20px",
        marginTop: "24px"
      }}>
        <Link
          className="primary-button"
          to="/explore/businesses"
          onClick={() => changeDistrict(name)}
        >
          Local Businesses
        </Link>

        <Link
          className="primary-button"
          to={`/shopping/shops?district=${district}`}
        >
          Local Shops
        </Link>

        <Link
          className="primary-button"
          to={`/shopping/products?district=${district}`}
        >
          Local Products
        </Link>

        <Link
          className="primary-button"
          to={`/jobs/listings?district=${district}`}
        >
          Local Jobs
        </Link>

        <Link
          className="primary-button"
          to="/explore/services"
          onClick={() => changeDistrict(name)}
        >
          Local Services
        </Link>
      </div>
    </main>
  );
}
