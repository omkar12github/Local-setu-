import BusinessCategoryFields from "../components/BusinessCategoryFields.jsx";
import BusinessContactSettings from "../components/BusinessContactSettings.jsx";
import BusinessLocationFields from "../components/BusinessLocationFields.jsx";
import { useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import RegistrationPlans from "../components/pricing/RegistrationPlans.jsx";
import { districts } from "../state/districts.js";

import { authenticatedRequest } from "../services/api";


// ==========================================
// ADD BUSINESS PAGE
// ==========================================

export default function AddBusiness({ district }) {

  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const submitLock = useRef(false);

  const [planParams] = useSearchParams();

  const requestedDistrict = planParams.get("planDistrict");

  const initialPlanDistrict = districts.includes(
    requestedDistrict
  ) ? requestedDistrict : (district || "");

  const initialPlanCategory =
    (planParams.get("planCategory") || "").slice(0, 100);

  const [planDistrict, setPlanDistrict] = useState(
    initialPlanDistrict
  );

  const [planCategory, setPlanCategory] = useState(
    initialPlanCategory
  );

  const [scopeChanged, setScopeChanged] = useState(false);


  // ==========================================
  // SUBMIT BUSINESS FOR ADMIN APPROVAL
  // ==========================================

  async function handleSubmit(event) {

    event.preventDefault();

    if (submitLock.current || submitted) return;

    const form = new FormData(event.currentTarget);

    if (form.get("plan_loading") === "yes") {
      setError("Please wait while your plan is verified.");
      return;
    }

    const selectedPlanCode = form.get("plan_code");
    const selectedPlanVersion = form.get("plan_version");

    const payload = {

      ...(selectedPlanCode && selectedPlanVersion
        ? {
            plan_code: selectedPlanCode,
            plan_version: selectedPlanVersion,
            ...(form.get("offer_version") ? { offer_version: form.get("offer_version") } : {}),
          }
        : {}),
      business_name: form.get("businessName").trim(),
      category: form.get("category"),
      subcategory_ids: form
        .getAll("subcategory_ids")
        .map(Number),
      district: form.get("district"),
      town: form.get("town").trim(),
      locality: String(form.get("locality") || "").trim(),
      street: String(form.get("street") || "").trim(),
      landmark: String(form.get("landmark") || "").trim(),
      pincode: form.get("pincode").trim(),
      phone: form.get("phone").trim(),

      show_public_phone:
        form.get("show_public_phone") === "on",

      whatsapp_number:
        String(form.get("whatsapp_number") || "").trim(),

      show_public_whatsapp:
        form.get("show_public_whatsapp") === "on",

      show_public_address:
        form.get("show_public_address") === "on",

      email: form.get("email").trim(),
      address: form.get("address").trim(),
      description: form.get("description").trim(),
      opening_time: form.get("openingTime") || null,
      closing_time: form.get("closingTime") || null,
    };

    setMessage("");
    setError("");


    // VALIDATE BUSINESS CATEGORY

    if (!payload.category) {

      setError("Please select a business category.");

      event.currentTarget
        .querySelector("[data-category-trigger]")
        ?.focus();

      return;

    }

    if (!payload.subcategory_ids.length) {

      setError(
        "Please select at least one business subcategory."
      );

      event.currentTarget
        .querySelector(".ls-subcategory-item input")
        ?.focus();

      return;

    }


    // VALIDATE REQUIRED TEXT FIELDS

    if (
      !payload.business_name ||
      !payload.town ||
      !payload.address
    ) {

      setError("Please complete all required business details.");

      return;

    }


    // VALIDATE DESCRIPTION

    if (payload.description.length < 20) {

      setError(
        "Business description must contain at least 20 characters."
      );

      return;

    }


    // VALIDATE OPENING AND CLOSING TIMES

    if (
      Boolean(payload.opening_time) !==
      Boolean(payload.closing_time)
    ) {

      setError(
        "Provide both opening and closing times, or leave both empty."
      );

      return;

    }


    // PREVENT DUPLICATE SUBMISSION

    submitLock.current = true;

    setSubmitting(true);


    try {

      const result = await authenticatedRequest(
        "businesses/",
        {
          method: "POST",
          body: payload,
        }
      );


      // SUCCESSFUL SUBMISSION

      setSubmitted(true);

      setMessage(
        result?.status === "pending"
          ? "Your business has been submitted successfully and is awaiting admin approval."
          : "Your business has been submitted. Check its status in your business dashboard."
      );


    } catch (err) {

      const details = err.data;

      const validationErrors =
        details && typeof details === "object"
          ? Object.entries(details)
              .map(([field, value]) => {

                const fieldName =
                  field.replace(/_/g, " ");

                const fieldMessage =
                  Array.isArray(value)
                    ? value.join(", ")
                    : String(value);

                return `${fieldName}: ${fieldMessage}`;

              })
              .join(" ")
          : "";

      setError(
        validationErrors ||
        err.message ||
        "Unable to submit your business. Please try again."
      );


    } finally {

      submitLock.current = false;

      setSubmitting(false);

    }

  }


  // ==========================================
  // PAGE INTERFACE
  // ==========================================

  return (

    <main className="directory-page">

      {/* PAGE HEADER */}

      <section className="page-hero">

        <div className="container">

          <div className="breadcrumbs">

            <Link to="/">Home</Link>

            <span>/</span>

            <span>Add Business</span>

          </div>

          <h1>List your local business</h1>

          <p>
            Connect with customers across Jharkhand with LocalSetu.
          </p>

        </div>

      </section>


      {/* BUSINESS REGISTRATION SECTION */}

      <section className="container section">

        <div className="business-form-layout">

          <div className="business-form-card">

            <h2>Business Information</h2>

            <p className="auth-subtitle">
              Enter your business details and submit
              them for admin approval.
            </p>


            {/* SUCCESS MESSAGE */}

            {submitted ? (

              <div className="business-submission-success">

                <h2>✓ Submission Successful</h2>

                <p
                  className="form-message"
                  role="status"
                >
                  {message}
                </p>

                <p>
                  Your business dashboard shows the current
                  approval status of your listing.
                </p>

                <Link
                  to="/business/dashboard"
                  className="primary-button"
                >
                  Go to Business Dashboard →
                </Link>

              </div>

            ) : (


              /* BUSINESS REGISTRATION FORM */

              <form
                className="auth-form"
                onSubmit={handleSubmit}
              >

                <fieldset
                  disabled={submitting}
                  style={{
                    border: 0,
                    padding: 0,
                    margin: 0,
                    minWidth: 0,
                  }}
                >

                  <div className="form-grid">


                    {/* BUSINESS NAME */}

                    <div className="form-group">

                      <label htmlFor="business-name">
                        Business Name *
                      </label>

                      <input
                        id="business-name"
                        name="businessName"
                        placeholder="Enter business name"
                        maxLength={200}
                        required
                      />

                    </div>


                    {/* BUSINESS CATEGORY */}

                    <BusinessCategoryFields
                      initialCategory={initialPlanCategory}
                      onCategoryChange={value => {
                        setPlanCategory(value);
                        setScopeChanged(true);
                      }}
                    />

                    {/* DISTRICT */}

                    <BusinessLocationFields
        initial={{ district: initialPlanDistrict }}
        onDistrictChange={value => {
          setPlanDistrict(value);
          setScopeChanged(true);
        }}
        prefix="registration"
    />


                    {/* TOWN / LOCALITY */}






                    <div className="form-group">
                      <label htmlFor="street">
                        Road / Street
                      </label>
                      <input
                        id="street"
                        name="street"
                        maxLength={150}
                        placeholder="Enter road or street name"
                      />
                    </div>

                    <div className="form-group">
                      <label htmlFor="landmark">
                        Landmark
                      </label>
                      <input
                        id="landmark"
                        name="landmark"
                        maxLength={150}
                        placeholder="Nearby landmark"
                      />
                      <small>
                        Searchable when your address is public.
                      </small>
                    </div>

                    {/* PINCODE */}

                    <div className="form-group">

                      <label htmlFor="pincode">
                        Pincode *
                      </label>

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


                    {/* BUSINESS PHONE */}

                    <div className="form-group">

                      <label htmlFor="business-phone">
                        Business Phone *
                      </label>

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


                    {/* BUSINESS EMAIL */}

                    <div className="form-group">

                      <label htmlFor="business-email">
                        Public Business Email
                      </label>

                      <input
                        id="business-email"
                        name="email"
                        type="email"
                        placeholder="Enter business email"
                      />

                    </div>


                    {/* OPENING TIME */}

                    <div className="form-group">

                      <label htmlFor="opening-time">
                        Opening Time
                      </label>

                      <input
                        id="opening-time"
                        name="openingTime"
                        type="time"
                      />

                    </div>


                    {/* CLOSING TIME */}

                    <div className="form-group">

                      <label htmlFor="closing-time">
                        Closing Time
                      </label>

                      <input
                        id="closing-time"
                        name="closingTime"
                        type="time"
                      />

                    </div>

                  </div>


                  <BusinessContactSettings />

                  {/* BUSINESS ADDRESS */}

                  <div className="form-group">

                    <label htmlFor="business-address">
                      Business Address *
                    </label>

                    <textarea
                      id="business-address"
                      name="address"
                      rows={3}
                      placeholder="Enter public commercial business address"
                      required
                    />

                  </div>


                  {/* BUSINESS DESCRIPTION */}

                  <div className="form-group">

                    <label htmlFor="business-description">
                      About Your Business *
                    </label>

                    <textarea
                      id="business-description"
                      name="description"
                      rows={5}
                      placeholder="Describe your products and services"
                      minLength={20}
                      required
                    />

                  </div>


                  <RegistrationPlans
                    key={JSON.stringify([planDistrict, planCategory])}
                    district={planDistrict}
                    category={planCategory}
                    requestedCode={
                      scopeChanged ? "" : planParams.get("plan")
                    }
                    requestedVersion={
                      scopeChanged ? "" : planParams.get("version")
                    }
                    requestedOfferVersion={scopeChanged ? "" : planParams.get("offerVersion")}
                  />

                  {scopeChanged && (
                    <p className="demo-note">
                      Review available plans for the selected
                      district and business category.
                    </p>
                  )}

                  {/* PRIVACY NOTICE */}

                  <p className="demo-note">

                    Submit authorized public business information
                    only. Do not include private home addresses,
                    personal contact information or sensitive
                    documents.

                  </p>


                  {/* ERROR MESSAGE */}

                  {error && (

                    <p
                      className="ls-form-error"
                      role="alert"
                    >
                      {error}
                    </p>

                  )}


                  {/* SUBMISSION BUTTON */}

                  <button
                    type="submit"
                    className="auth-submit"
                    disabled={submitting}
                  >

                    {submitting
                      ? "Submitting Business..."
                      : "Submit for Admin Approval →"}

                  </button>

                </fieldset>

              </form>

            )}

          </div>


          {/* BUSINESS INFORMATION SIDEBAR */}

          <aside className="business-info">

            <div className="business-info-icon">
              🏪
            </div>

            <h2>Grow with LocalSetu</h2>

            <p>
              Help customers discover your business
              in their local area.
            </p>

            <div className="business-benefit">
              ✓ Local customer discovery
            </div>

            <div className="business-benefit">
              ✓ Dedicated business profile
            </div>

            <div className="business-benefit">
              ✓ District-wise visibility
            </div>

            <div className="business-benefit">
              ✓ Admin-reviewed business listings
            </div>

            <hr />


            {/* APPROVAL PROCESS */}

            <h3>Business Approval Process</h3>

            <div className="approval-step">
              <span>1</span>
              Create business account
            </div>

            <div className="approval-step">
              <span>2</span>
              Submit business details
            </div>

            <div className="approval-step">
              <span>3</span>
              Admin verification
            </div>

            <div className="approval-step">
              <span>4</span>
              Approved business goes live
            </div>


            {/* DASHBOARD LINK */}

            <Link
              to="/business/dashboard"
              className="primary-button"
            >
              Business Dashboard
            </Link>

          </aside>

        </div>

      </section>

    </main>

  );

}
