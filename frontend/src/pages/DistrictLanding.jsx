import React from "react";
import { Link, useNavigate } from "react-router-dom";
import Home from "./Home.jsx";

export default function DistrictLanding({
  name,
  categories,
  changeDistrict
}) {
  const district = encodeURIComponent(name);
  const navigate = useNavigate();

  React.useEffect(() => {
    changeDistrict(name);
  }, [name, changeDistrict]);

  function selectDistrict(next) {
    changeDistrict(next);

    navigate(
      next
        ? "/district/" + next.toLowerCase().replaceAll(" ", "-")
        : "/"
    );
  }

  const introduction = `Explore shops, jobs and local services across ${name}, Jharkhand.`;

  return (
    <Home
      district={name}
      changeDistrict={selectDistrict}
      categories={categories}
      isDistrictPage
    >
      <section className="container section directory-page">
      <h2>More ways to explore {name}</h2>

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
    </section>
    </Home>
  );
}
