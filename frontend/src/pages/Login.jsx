import { ticketDestination } from "../components/reportPath.mjs";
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
// LOGIN PAGE
// ==========================================

export default function Login() {

  const navigate = useNavigate();

  const [searchParams] = useSearchParams();

  const { login, user, loading } = useAuth();

  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");


  // ==========================================
  // ADD BUSINESS REDIRECTION
  // ==========================================

  const fromAddBusiness =
    searchParams.get("next") === "add-business";

  function destination(role) {
    if (searchParams.get("next") === "support") return ticketDestination(searchParams);

    if (fromAddBusiness && role === "business") {
      return "/add-business";
    }

    return dashboardPath(role);
  }


  // ==========================================
  // LOGIN FORM SUBMISSION
  // ==========================================

  async function handleSubmit(event) {

    event.preventDefault();

    if (submitting) return;

    const form = new FormData(event.currentTarget);

    setError("");
    setSubmitting(true);

    try {

      const response = await login(
        form.get("email"),
        form.get("password")
      );

      navigate(
        destination(response.user.role),
        { replace: true }
      );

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
  // ALREADY AUTHENTICATED
  // ==========================================

  if (user) {
    return (
      <Navigate
        to={destination(user.role)}
        replace
      />
    );
  }


  // ==========================================
  // LOGIN USER INTERFACE
  // ==========================================

  return (

    <main className="ls-auth-page">

      {/* LEFT BANNER */}

      <section className="ls-auth-banner">

        <span className="ls-eyebrow">
          LOCALSETU
        </span>

        <h1>
          Your district.
          <br />
          Your digital community.
        </h1>

        <p>
          Discover local businesses, services, jobs,
          opportunities and everything around you.
        </p>

        <div className="ls-district-tags">

          <span>Jharkhand</span>

          <span>24 districts</span>

        </div>

      </section>


      {/* LOGIN CARD */}

      <section className="ls-auth-card">

        <span className="ls-eyebrow">
          WELCOME BACK
        </span>

        <h2>
          {fromAddBusiness
            ? "Business Owner Login"
            : "Login to LocalSetu"}
        </h2>

        <p>
          {fromAddBusiness
            ? "Log in with your business owner account to submit your business for approval."
            : "Enter your credentials to continue."}
        </p>


        {/* ERROR MESSAGE */}

        {error && (

          <div
            className="ls-form-error"
            role="alert"
          >
            {error}
          </div>

        )}


        {/* LOGIN FORM */}

        <form onSubmit={handleSubmit}>

          <label htmlFor="login-email">
            Email Address
          </label>

          <input
            id="login-email"
            name="email"
            type="email"
            placeholder="Enter your email"
            autoComplete="email"
            disabled={submitting}
            required
          />


          <label htmlFor="login-password">
            Password
          </label>

          <div className="ls-password-field">

            <input
              id="login-password"
              name="password"
              type={showPassword ? "text" : "password"}
              placeholder="Enter your password"
              autoComplete="current-password"
              disabled={submitting}
              required
            />

            <button
              type="button"
              onClick={() =>
                setShowPassword((previous) => !previous)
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


          {/* SUBMIT BUTTON */}

          <button
            className="ls-primary-button"
            type="submit"
            disabled={submitting}
          >
            {submitting
              ? "Logging in..."
              : "Login"}
          </button>

        </form>


        {/* REGISTRATION LINK */}

        <p className="ls-auth-footer">

          Don't have an account?{" "}

          <Link
            to={
              fromAddBusiness
                ? "/register?role=business&next=add-business"
                : "/register"
            }
          >
            {fromAddBusiness
              ? "Register as Business Owner"
              : "Create Account"}
          </Link>

        </p>

      </section>

    </main>

  );
}
