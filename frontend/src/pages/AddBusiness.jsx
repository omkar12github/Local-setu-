
import React, { useState } from "react";
import { Link } from "react-router-dom";

export default function AddBusiness({ district }) {
  const [message, setMessage] = useState("");

  function handleSubmit(e) {
    e.preventDefault();

    setMessage(
      "Business form validated. No listing has been submitted or published. Backend integration is pending."
    );
  }

  return (
    <main className="directory-page">
      <section className="page-hero">
        <div className="container">
          <div className="breadcrumbs">
            <Link to="/">Home</Link>
            <span>/</span>
            <span>Add Business</span>
          </div>

          <h1>List your local business</h1>

          <p>
            Connect with customers across Palamu
            and Garhwa with LocalSetu.
          </p>
        </div>
      </section>

      <section className="container section">
        <div className="business-form-layout">
          <div className="business-form-card">
            <h2>Business Information</h2>

            <p className="auth-subtitle">
              Enter your business details below.
            </p>

            <form className="auth-form" onSubmit={handleSubmit}>
              <div className="form-grid">
                <div className="form-group">
                  <label htmlFor="business-name">Business Name *</label>
                  <input
                    id="business-name"
                    name="businessName"
                    placeholder="Enter business name"
                    required
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="owner-name">Owner Name *</label>
                  <input
                    id="owner-name"
                    name="ownerName"
                    placeholder="Enter owner name"
                    required
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="business-category">Category *</label>

                  <select
                    id="business-category"
                    name="category"
                    required
                  >
                    <option value="">Select category</option>
                    <option>Businesses</option>
                    <option>Food</option>
                    <option>Local Services</option>
                    <option>Healthcare</option>
                    <option>Education</option>
                    <option>Transport</option>
                    <option>Property</option>
                  </select>
                </div>

                <div className="form-group">
                  <label htmlFor="business-district">District *</label>

                  <select
                    id="business-district"
                    name="district"
                    defaultValue={district || "Palamu"}
                    required
                  >
                    <option>Palamu</option>
                    <option>Garhwa</option>
                  </select>
                </div>

                <div className="form-group">
                  <label htmlFor="town">Town / Locality *</label>
                  <input
                    id="town"
                    name="town"
                    placeholder="Enter town or locality"
                    required
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="pincode">Pincode *</label>
                  <input
                    id="pincode"
                    name="pincode"
                    inputMode="numeric"
                    pattern="[1-9][0-9]{5}"
                    maxLength={6}
                    placeholder="Enter pincode"
                    required
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="business-phone">Business Phone *</label>
                  <input
                    id="business-phone"
                    name="phone"
                    type="tel"
                    pattern="[6-9][0-9]{9}"
                    maxLength={10}
                    placeholder="Enter business contact number"
                    required
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="business-email">Business Email</label>
                  <input
                    id="business-email"
                    name="email"
                    type="email"
                    placeholder="Enter business email"
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="opening-time">Opening Time</label>
                  <input
                    id="opening-time"
                    name="openingTime"
                    type="time"
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="closing-time">Closing Time</label>
                  <input
                    id="closing-time"
                    name="closingTime"
                    type="time"
                  />
                </div>
              </div>

              <div className="form-group">
                <label htmlFor="business-address">Business Address *</label>
                <textarea
                  id="business-address"
                  name="address"
                  rows={3}
                  placeholder="Enter public business address"
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="business-description">About Your Business *</label>
                <textarea
                  id="business-description"
                  name="description"
                  rows={5}
                  placeholder="Describe your products and services"
                  minLength={20}
                  required
                />
              </div>

              <button type="submit" className="auth-submit">
                Validate Business Details →
              </button>

              {message && (
                <p className="form-message" role="status">
                  {message}
                </p>
              )}

              <p className="demo-note">
                Development preview. No information is
                submitted or stored. Use test details only.
              </p>
            </form>
          </div>

          <aside className="business-info">
            <div className="business-info-icon">🏪</div>

            <h2>Grow with LocalSetu</h2>

            <p>
              Help customers discover your business
              in their local area.
            </p>

            <div className="business-benefit">✓ Free basic listings planned</div>
            <div className="business-benefit">✓ Local customer discovery</div>
            <div className="business-benefit">✓ Dedicated business profile</div>
            <div className="business-benefit">✓ District-wise visibility</div>

            <hr />

            <h3>Planned approval process</h3>

            <div className="approval-step">
              <span>1</span> Create business account
            </div>

            <div className="approval-step">
              <span>2</span> Submit business details
            </div>

            <div className="approval-step">
              <span>3</span> Admin verification
            </div>

            <div className="approval-step">
              <span>4</span> Business goes live
            </div>

            <Link
              to="/register?role=business"
              className="primary-button"
            >
              Register as Business Owner
            </Link>
          </aside>
        </div>
      </section>
    </main>
  );
}
