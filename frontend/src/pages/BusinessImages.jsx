
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import businessApi from "../services/businessApi.js";

import { getAuthError } from "../services/authHelpers.js";

import BusinessImagePanel from "../components/BusinessImagePanel.jsx";

import "../styles/businessImages.css";


// ==========================================
// BUSINESS IMAGE MANAGEMENT PAGE
// ==========================================

export default function BusinessImages() {

  const [businesses, setBusinesses] = useState([]);

  const [selectedId, setSelectedId] = useState("");

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState("");

  const [revision, setRevision] = useState(0);


// ==========================================
// FETCH OWNER BUSINESSES
// ==========================================

  useEffect(() => {

    let active = true;

    setLoading(true);
    setError("");

    businessApi.getAll()

      .then((data) => {

        if (!active) return;

        if (!Array.isArray(data)) {
          throw new Error("Invalid business response.");
        }

        setBusinesses(data);

        setSelectedId((previous) => {

          const exists = data.some(
            (item) => String(item.id) === previous
          );

          return exists
            ? previous
            : String(data[0]?.id ?? "");

        });

      })

      .catch((err) => {

        if (!active) return;

        setBusinesses([]);

        setError(getAuthError(err));

      })

      .finally(() => {

        if (active) {

          setLoading(false);

        }

      });

    return () => {

      active = false;

    };

  }, [revision]);


// ==========================================
// SELECTED BUSINESS
// ==========================================

  const selectedBusiness = businesses.find(
    (business) =>
      String(business.id) === selectedId
  );


// ==========================================
// REFRESH BUSINESSES
// ==========================================

  function refreshBusinesses() {

    setRevision(
      (previous) => previous + 1
    );

  }


// ==========================================
// MAIN PAGE
// ==========================================

  return (

    <main className="bi-page">

      {/* BACK TO DASHBOARD */}

      <Link
        className="bi-back-link"
        to="/business/dashboard"
      >

        ← Back to Business Dashboard

      </Link>


      {/* PAGE HERO */}

      <section className="bi-hero">

        <span>LOCALSETU BUSINESS PORTAL</span>

        <h1>Business Image Management</h1>

        <p>

          Build a professional business profile
          using your own logo, cover photograph
          and business gallery.

        </p>

      </section>


      {/* LOADING STATE */}

      {loading ? (

        <div
          className="bi-loading"
          role="status"
        >

          Loading your businesses...

        </div>

      ) : error ? (


        /* ERROR STATE */

        <section className="bi-panel">

          <div
            className="bi-error"
            role="alert"
          >

            {error}

          </div>

          <button
            type="button"
            className="bi-secondary"
            onClick={refreshBusinesses}
          >

            Try Again

          </button>

        </section>

      ) : businesses.length === 0 ? (


        /* NO REGISTERED BUSINESSES */

        <section className="bi-panel">

          <h2>No Businesses Registered</h2>

          <p>

            You need to create a business listing
            before uploading photographs.

          </p>

          <Link
            className="bi-primary"
            to="/business/dashboard?tab=add"
          >

            + Add Your Business

          </Link>

        </section>

      ) : (

        <>

          {/* BUSINESS SELECTOR */}

          <div className="bi-business-select">

            <div className="bi-heading">

              <div>

                <h2>Select Your Business</h2>

                <p>

                  Choose the business you want
                  to manage.

                </p>

              </div>

              <button
                type="button"
                className="bi-secondary"
                onClick={refreshBusinesses}
              >

                ↻ Refresh Businesses

              </button>

            </div>


            <label htmlFor="bi-business">

              Registered Business

            </label>

            <select
              id="bi-business"
              value={selectedId}
              onChange={(event) =>
                setSelectedId(event.target.value)
              }
            >

              {businesses.map((business) => (

                <option
                  key={business.id}
                  value={String(business.id)}
                >

                  {business.business_name}
                  {" — "}
                  {business.district}

                </option>

              ))}

            </select>

          </div>


          {/* SELECTED BUSINESS INFORMATION */}

          {selectedBusiness && (

            <section className="bi-panel">

              <div className="bi-heading">

                <div>

                  <h2>
                    {selectedBusiness.business_name}
                  </h2>

                  <p>

                    {selectedBusiness.category}
                    {" · "}
                    {selectedBusiness.town},
                    {" "}
                    {selectedBusiness.district}

                  </p>

                </div>

              </div>

              <div className="bi-notice">

                Uploading, replacing or removing
                images will send this business
                back to Pending approval.

                Your new photographs will become
                publicly visible after administrator
                approval.

              </div>

            </section>

          )}


          {/* BUSINESS IMAGE UPLOAD PANEL */}

          {selectedBusiness && (

            <BusinessImagePanel

              key={selectedId}

              businessId={selectedId}

            />

          )}

        </>

      )}

    </main>

  );
}
