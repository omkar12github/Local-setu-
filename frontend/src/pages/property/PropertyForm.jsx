import React, { useEffect, useState } from "react";

import {
  Link,
  useNavigate,
  useParams,
} from "react-router-dom";

import { useAuth } from "../../context/AuthContext.jsx";
import propertyApi from "../../services/propertyApi";
import { districts } from "../../state/districts.js";

import "../../styles/property/propertyHome.css";
import "../../styles/property/propertyDashboard.css";
import "../../styles/property/propertyManagement.css";


const INITIAL = {
  business: "",
  category: "",
  title: "",
  description: "",
  purpose: "rent",
  district: "",
  town: "",
  locality: "",
  address: "",
  pincode: "",
  price: "",
  rent_period: "monthly",
  security_deposit: "0",
  maintenance_charge: "0",
  area: "",
  area_unit: "sqft",
  bedrooms: "",
  bathrooms: "",
  balconies: "",
  floor_number: "",
  total_floors: "",
  furnishing: "na",
  available_from: "",
  negotiable: false,
  show_public_address: false,
  amenities: [],
};


export default function PropertyForm() {

  const { user, loading } = useAuth();
  const { propertyId } = useParams();

  if (loading) return <p className="pm-loading">Loading...</p>;

  if (!user) {
    return (
      <div className="pm-empty">
        <Link to="/login">Login to continue</Link>
      </div>
    );
  }

  if (user.role !== "business") {
    return (
      <div className="pm-empty">
        A business owner account is required.
      </div>
    );
  }

  return (
    <PropertyEditor
      key={`${user.id}-${propertyId || "new"}`}
      propertyId={propertyId}
    />
  );
}


function PropertyEditor({ propertyId }) {

  const navigate = useNavigate();

  const [form, setForm] = useState(INITIAL);
  const [businesses, setBusinesses] = useState([]);
  const [categories, setCategories] = useState([]);
  const [amenities, setAmenities] = useState([]);
  const [record, setRecord] = useState(null);
  const [files, setFiles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [loadError, setLoadError] = useState("");
  const [message, setMessage] = useState("");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {

    const controller = new AbortController();
    const signal = controller.signal;

    setLoading(true);
    setLoadError("");

    async function load() {

      try {

        const [b, c, a, result] = await Promise.all([
          propertyApi.getOwnerBusinesses(signal),
          propertyApi.getCategories(signal),
          propertyApi.getAmenities(signal),
          propertyId
            ? propertyApi.getOwnerProperty(propertyId, signal)
            : Promise.resolve(null),
        ]);

        if (signal.aborted) return;

        setBusinesses(b.businesses || []);
        setCategories(c.categories || []);
        setAmenities(a.amenities || []);

        if (result?.property) {

          const item = result.property;

          if (!["draft", "rejected"].includes(item.status)) {
            throw new Error(
              "Only draft and rejected properties can be edited."
            );
          }

          const values = {};

          Object.keys(INITIAL).forEach(key => {
            values[key] = item[key] ?? INITIAL[key];
          });

          values.category = item.category?.id || "";
          values.amenities = item.amenities.map(a => a.id);

          setForm(values);
          setRecord(item);

        } else if (b.businesses?.length === 1) {

          setForm(old => ({
            ...old,
            business: b.businesses[0].id,
          }));
        }

      } catch (err) {

        if (!signal.aborted) {
          setLoadError(err.message || "Unable to load form.");
        }

      } finally {

        if (!signal.aborted) setLoading(false);
      }
    }

    load();

    return () => controller.abort();

  }, [propertyId, attempt]);


  function update(key, value) {
    setForm(old => ({ ...old, [key]: value }));
  }


  function field(label, name, type = "text", required = false) {

    return (
      <label className="pm-field">

        {label}{required ? " *" : ""}

        <input
          type={type}
          required={required}
          value={form[name]}
          min={
            type === "number" && name !== "floor_number"
              ? name === "price" ? 1 : 0
              : undefined
          }
          step={
            ["price", "area", "security_deposit",
              "maintenance_charge"].includes(name)
              ? "0.01"
              : undefined
          }
          onChange={e => update(name, e.target.value)}
        />

      </label>
    );
  }


  function select(label, name, options, required = true) {

    return (
      <label className="pm-field">

        {label}{required ? " *" : ""}

        <select
          value={form[name]}
          required={required}
          disabled={name === "business" && !!record}
          onChange={e => update(name, e.target.value)}
        >

          <option value="">Select {label}</option>

          {options.map(([value, text]) => (
            <option key={value} value={value}>
              {text}
            </option>
          ))}

        </select>

      </label>
    );
  }


  async function save(event) {

    event.preventDefault();

    if (busy) return;

    const submitForApproval =
      event.nativeEvent.submitter?.value === "submit";

    setError("");
    setMessage("");

    if (!/^[1-9][0-9]{5}$/.test(form.pincode)) {
      setError("Enter a valid six-digit pincode.");
      return;
    }

    if (form.description.trim().length < 20) {
      setError("Description requires at least 20 characters.");
      return;
    }

    if (files.length + (record?.images?.length || 0) > 10) {
      setError("Maximum 10 images per property.");
      return;
    }

    if (files.some(file =>
      file.size > 5 * 1024 * 1024 ||
      !["image/jpeg", "image/png", "image/webp"].includes(file.type)
    )) {
      setError("Use JPEG, PNG or WebP images under 5 MB.");
      return;
    }

    setBusy(true);

    try {

      const payload = { ...form };

      [
        "bedrooms",
        "bathrooms",
        "balconies",
        "floor_number",
        "total_floors",
        "area",
        "available_from",
      ].forEach(key => {
        if (payload[key] === "") payload[key] = null;
      });

      if (payload.purpose === "sale") {
        payload.rent_period = "";
        payload.security_deposit = "0";
      }

      payload.security_deposit ||= "0";
      payload.maintenance_charge ||= "0";

      const result = record
        ? await propertyApi.updateProperty(
            record.id,
            payload,
            record.updated_at
          )
        : await propertyApi.createProperty(payload);

      let current = result.property;

      setRecord(current);

      for (const file of files) {

        const uploaded = await propertyApi.uploadImage(
          current.id,
          file,
          current.updated_at,
          current.title
        );

        current = {
          ...current,
          updated_at: uploaded.updated_at,
          images: [...(current.images || []), uploaded.image],
        };

        setRecord(current);

        setFiles(previous =>
          previous.filter(item => item !== file)
        );
      }

      if (submitForApproval) {

        await propertyApi.submitProperty(
          current.id,
          current.updated_at
        );

        navigate("/property/owner", { replace: true });

      } else {

        setMessage("Draft saved successfully.");

        navigate(
          `/property/owner/edit/${current.id}`,
          { replace: true }
        );
      }

    } catch (err) {

      setError(
        err.message ||
        "Unable to save property. Check your information."
      );

    } finally {
      setBusy(false);
    }
  }


  if (loading) {
    return <div className="pm-loading">Loading property form...</div>;
  }

  if (loadError) {
    return (
      <div className="pm-empty">
        <p>{loadError}</p>
        <button onClick={() => setAttempt(n => n + 1)}>
          Retry
        </button>
      </div>
    );
  }

  if (!businesses.length) {
    return (
      <div className="pm-empty">
        <h2>Approved Property Business Required</h2>
        <p>Register a business under the Property category.</p>
        <Link className="pm-link" to="/add-business">
          Register Business →
        </Link>
      </div>
    );
  }

  return (
    <main className="ls-property-home">

      <section className="pm-hero">
        <div className="ls-property-container">
          <span>PROPERTY OWNER PORTAL</span>
          <h1>{record ? "Edit Property" : "List Your Property"}</h1>
          <p>Publish your property after administrator approval.</p>
        </div>
      </section>

      <form
        className="ls-property-container pf-form"
        onSubmit={save}
      >

        <fieldset disabled={busy} className="pf-fieldset">

          <section className="pm-panel">

            <h2>01. Property Information</h2>

            <div className="pf-grid">

              {select("Business", "business",
                businesses.map(b => [b.id, b.business_name])
              )}

              {select("Category", "category",
                categories.map(c => [c.id, c.name])
              )}

              {select("Purpose", "purpose", [
                ["rent", "For Rent"],
                ["sale", "For Sale"],
              ])}

              {field("Property Title", "title", "text", true)}

            </div>

            <label className="pm-field">

              Description *

              <textarea
                required
                minLength={20}
                maxLength={5000}
                rows={5}
                value={form.description}
                onChange={e => update("description", e.target.value)}
              />

            </label>

          </section>


          <section className="pm-panel">

            <h2>02. Property Location</h2>

            <div className="pf-grid">

              {select("District", "district",
                districts.map(d => [d, d])
              )}

              {field("Town", "town", "text", true)}
              {field("Locality", "locality", "text", true)}
              {field("Pincode", "pincode", "text", true)}
              {field("Full Address", "address")}

            </div>

            <label className="pf-check">
              <input
                type="checkbox"
                checked={form.show_public_address}
                onChange={e =>
                  update("show_public_address", e.target.checked)
                }
              />
              Show full address publicly
            </label>

          </section>


          <section className="pm-panel">

            <h2>03. Pricing and Availability</h2>

            <div className="pf-grid">

              {field("Price ₹", "price", "number", true)}

              {form.purpose === "rent" && (
                <>
                  {select("Rent Period", "rent_period", [
                    ["monthly", "Monthly"],
                    ["yearly", "Yearly"],
                    ["daily", "Daily"],
                  ])}

                  {field("Security Deposit", "security_deposit", "number")}
                </>
              )}

              {field("Maintenance Charge", "maintenance_charge", "number")}

              {field("Available From", "available_from", "date")}

            </div>

            <label className="pf-check">
              <input
                type="checkbox"
                checked={form.negotiable}
                onChange={e => update("negotiable", e.target.checked)}
              />
              Price Negotiable
            </label>

          </section>


          <section className="pm-panel">

            <h2>04. Property Specifications</h2>

            <div className="pf-grid">

              {field("Area", "area", "number")}

              {select("Area Unit", "area_unit", [
                ["sqft", "Square Feet"],
                ["sqm", "Square Metres"],
                ["acre", "Acre"],
                ["decimal", "Decimal"],
              ])}

              {field("Bedrooms", "bedrooms", "number")}
              {field("Bathrooms", "bathrooms", "number")}
              {field("Balconies", "balconies", "number")}
              {field("Floor Number", "floor_number", "number")}
              {field("Total Floors", "total_floors", "number")}

              {select("Furnishing", "furnishing", [
                ["furnished", "Fully Furnished"],
                ["semi_furnished", "Semi Furnished"],
                ["unfurnished", "Unfurnished"],
                ["na", "Not Applicable"],
              ])}

            </div>

          </section>


          <section className="pm-panel">

            <h2>05. Amenities</h2>

            <div className="pf-amenities">

              {amenities.map(item => (

                <label key={item.id} className="pf-check">

                  <input
                    type="checkbox"
                    checked={form.amenities.includes(item.id)}
                    onChange={e => update(
                      "amenities",
                      e.target.checked
                        ? [...form.amenities, item.id]
                        : form.amenities.filter(id => id !== item.id)
                    )}
                  />

                  {item.name}

                </label>

              ))}

            </div>

          </section>


          <section className="pm-panel">

            <h2>06. Property Photos</h2>

            <p>
              Upload up to 10 images. Maximum 5 MB each.
            </p>

            <p>Existing images: {record?.images?.length || 0}</p>

            <input
              className="pf-upload"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              multiple
              onChange={e => setFiles(Array.from(e.target.files))}
            />

            {files.map((file, index) => (
              <p key={index}>
                {file.name} — {(file.size / 1024 / 1024).toFixed(2)} MB
              </p>
            ))}

          </section>

          {error && <p className="pm-error" role="alert">{error}</p>}

          {message && <p className="pm-success">{message}</p>}

          <div className="pf-actions">

            <button
              type="submit"
              value="draft"
              className="pm-outline"
            >
              Save Draft
            </button>

            <button
              type="submit"
              value="submit"
              className="pm-btn"
            >
              {busy ? "Processing..." : "Submit for Approval"}
            </button>

          </div>

        </fieldset>

        <Link className="pm-link" to="/property/owner">
          ← Owner Dashboard
        </Link>

      </form>

    </main>
  );
}