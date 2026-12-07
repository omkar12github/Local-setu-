import { useState } from "react";

import {
  Link,
  Navigate,
  useNavigate,
  useSearchParams,
} from "react-router-dom";

import { useAuth } from "../context/AuthContext";

import {
  dashboardPath,
  getAuthError,
} from "../services/authHelpers";

import "../styles/dashboard.css";


// ==========================================
// REGISTRATION PAGE
// ==========================================

export default function Register() {

  const navigate = useNavigate();

  const [searchParams] = useSearchParams();

  const { register, user, loading } = useAuth();


  // ==========================================
  // BUSINESS REGISTRATION FLOW
  // ==========================================

  const fromAddBusiness =
    searchParams.get("next") === "add-business";

  const loginPath = fromAddBusiness
    ? "/login?next=add-business"
    : "/login";


  // ==========================================
  // ACCOUNT TYPE
  // ==========================================

  const [selectedRole, setRole] = useState(
    searchParams.get("role") === "business"
      ? "business"
      : "user"
  );

  const role = fromAddBusiness
    ? "business"
    : selectedRole;

  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);


  // ==========================================
  // REGISTRATION SUBMISSION
  // ==========================================

  async function handleSubmit(event) {

    event.preventDefault();

    if (submitting) return;

    const form = new FormData(event.currentTarget);

    const data = {
      name: form.get("name").trim(),
      email: form.get("email").trim(),
      phone: form.get("phone").trim(),
      district: form.get("district"),
      role,
      businessName:
        role === "business"
          ? (form.get("businessName") || "").trim()
          : "",
      password: form.get("password"),
      confirmPassword: form.get("confirmPassword"),
    };

    setError("");


    // VALIDATE PASSWORDS

    if (data.password !== data.confirmPassword) {

      setError("Passwords do not match.");

      return;

    }


    // VALIDATE BUSINESS NAME

    if (
      role === "business" &&
      !data.businessName
    ) {

      setError("Please enter your business name.");

      return;

    }


    setSubmitting(true);

    try {

      await register(data);

      navigate(loginPath, {
        replace: true,
      });

    } catch (err) {

      setError(getAuthError(err));

    } finally {

      setSubmitting(false);

    }
  }


  // ==========================================
  // SESSION CHECK
  // ==========================================

  if (loading) {

    return (
      <p className="ls-session-loading">
        Checking session...
      </p>
    );

  }


  // ==========================================
  // ALREADY LOGGED IN
  // ==========================================

  if (user) {

    return (
      <Navigate
        to={
          fromAddBusiness &&
          user.role === "business"
            ? "/add-business"
            : dashboardPath(user.role)
        }
        replace
      />
    );

  }


  // ==========================================
  // REGISTRATION USER INTERFACE
  // ==========================================

  return (

    <main className="ls-auth-page">

      {/* LEFT BANNER */}

      <section className="ls-auth-banner">

        <span className="ls-eyebrow">
          JOIN LOCALSETU
        </span>

        <h1>
          Connecting people.
          <br />
          Supporting local businesses.
        </h1>

        <p>
          Create your account and become part of
          the Palamu and Garhwa digital community.
        </p>

        <div className="ls-district-tags">

          <span>Discover Local</span>

          <span>Grow Together</span>

        </div>

      </section>


      {/* REGISTRATION CARD */}

      <section className="ls-auth-card">

        <span className="ls-eyebrow">
          GET STARTED
        </span>

        <h2>
          {fromAddBusiness
            ? "Register as Business Owner"
            : "Create Account"}
        </h2>

        <p>
          {fromAddBusiness
            ? "Create your business owner account to submit your business for admin approval."
            : "Choose your account type."}
        </p>


        {/* ACCOUNT TYPE SELECTION */}

        <div className="ls-role-options">

          <button
            type="button"
            aria-pressed={role === "user"}
            className={
              role === "user" ? "selected" : ""
            }
            onClick={() => setRole("user")}
            disabled={fromAddBusiness || submitting}
          >
            Individual User
          </button>

          <button
            type="button"
            aria-pressed={role === "business"}
            className={
              role === "business" ? "selected" : ""
            }
            onClick={() => setRole("business")}
            disabled={submitting}
          >
            Business Owner
          </button>

        </div>


        {/* BUSINESS APPROVAL NOTICE */}

        {fromAddBusiness && (

          <p className="demo-note">
            After creating your account, log in
            and complete your business details.
            Your listing will be submitted for
            admin approval.
          </p>

        )}


        {/* ERROR MESSAGE */}

        {error && (

          <div
            className="ls-form-error"
            role="alert"
          >
            {error}
          </div>

        )}


        {/* REGISTRATION FORM */}

        <form onSubmit={handleSubmit}>


          {/* FULL NAME */}

          <label htmlFor="reg-name">
            Full Name
          </label>

          <input
            id="reg-name"
            name="name"
            placeholder="Enter your full name"
            autoComplete="name"
            maxLength={150}
            disabled={submitting}
            required
          />


          {/* EMAIL ADDRESS */}

          <label htmlFor="reg-email">
            Email Address
          </label>

          <input
            id="reg-email"
            type="email"
            name="email"
            placeholder="Enter email address"
            autoComplete="email"
            disabled={submitting}
            required
          />


          {/* MOBILE NUMBER */}

          <label htmlFor="reg-phone">
            Mobile Number
          </label>

          <input
            id="reg-phone"
            type="tel"
            name="phone"
            placeholder="10-digit mobile number"
            autoComplete="tel"
            pattern="[6-9][0-9]{9}"
            maxLength={10}
            disabled={submitting}
            required
          />


          {/* DISTRICT */}

          <label htmlFor="reg-district">
            Select District
          </label>

          <select
            id="reg-district"
            name="district"
            disabled={submitting}
            required
          >

            <option value="">
              Choose District
            </option>

            <option value="Palamu">
              Palamu
            </option>

            <option value="Garhwa">
              Garhwa
            </option>

          </select>


          {/* BUSINESS NAME */}

          {role === "business" && (

            <>

              <label htmlFor="reg-business">
                Business Name
              </label>

              <input
                id="reg-business"
                name="businessName"
                placeholder="Enter your business name"
                maxLength={200}
                disabled={submitting}
                required
              />

            </>

          )}


          {/* PASSWORD */}

          <label htmlFor="reg-password">
            Password
          </label>

          <div className="ls-password-field">

            <input
              id="reg-password"
              type={
                showPassword
                  ? "text"
                  : "password"
              }
              name="password"
              placeholder="Minimum 8 characters"
              autoComplete="new-password"
              minLength={8}
              maxLength={128}
              disabled={submitting}
              required
            />

            <button
              type="button"
              onClick={() =>
                setShowPassword(
                  (previous) => !previous
                )
              }
              aria-label={
                showPassword
                  ? "Hide password"
                  : "Show password"
              }
            >
              {showPassword ? "Hide" : "Show"}
            </button>

          </div>


          {/* CONFIRM PASSWORD */}

          <label htmlFor="reg-confirm">
            Confirm Password
          </label>

          <input
            id="reg-confirm"
            type="password"
            name="confirmPassword"
            placeholder="Re-enter your password"
            autoComplete="new-password"
            minLength={8}
            maxLength={128}
            disabled={submitting}
            required
          />


          {/* SUBMIT BUTTON */}

          <button
            className="ls-primary-button"
            type="submit"
            disabled={submitting}
          >

            {submitting
              ? "Creating Account..."
              : fromAddBusiness
                ? "Create Business Account"
                : "Create Account"}

          </button>

        </form>


        {/* LOGIN LINK */}

        <p className="ls-auth-footer">

          Already have an account?{" "}

          <Link to={loginPath}>
            Login
          </Link>

        </p>

      </section>

    </main>

  );
}