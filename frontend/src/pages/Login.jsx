
import { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";

import { useAuth } from "../context/AuthContext";

import {
  dashboardPath,
  getAuthError,
} from "../services/authHelpers";

import "../styles/dashboard.css";


export default function Login() {
  const navigate = useNavigate();

  const { login, user, loading } = useAuth();

  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");


  async function handleSubmit(event) {
    event.preventDefault();

    const form = new FormData(event.currentTarget);

    setError("");
    setSubmitting(true);

    try {
      const response = await login(
        form.get("email"),
        form.get("password")
      );

      navigate(
        dashboardPath(response.user.role),
        { replace: true }
      );

    } catch (err) {
      setError(getAuthError(err));

    } finally {
      setSubmitting(false);
    }
  }


  if (loading) {
    return <p className="ls-session-loading">Checking session...</p>;
  }

  if (user) {
    return <Navigate to={dashboardPath(user.role)} replace />;
  }


  return (
    <main className="ls-auth-page">

      <section className="ls-auth-banner">

        <span className="ls-eyebrow">LOCALSETU</span>

        <h1>Your district.<br />Your digital community.</h1>

        <p>
          Discover local businesses, services, jobs,
          opportunities and everything around you.
        </p>

        <div className="ls-district-tags">
          <span>Palamu</span>
          <span>Garhwa</span>
        </div>

      </section>

      <section className="ls-auth-card">

        <span className="ls-eyebrow">WELCOME BACK</span>

        <h2>Login to LocalSetu</h2>

        <p>Enter your credentials to continue.</p>

        {error && (
          <div className="ls-form-error" role="alert">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>

          <label htmlFor="login-email">Email Address</label>

          <input
            id="login-email"
            name="email"
            type="email"
            placeholder="Enter your email"
            autoComplete="email"
            required
          />

          <label htmlFor="login-password">Password</label>

          <div className="ls-password-field">

            <input
              id="login-password"
              name="password"
              type={showPassword ? "text" : "password"}
              placeholder="Enter your password"
              autoComplete="current-password"
              required
            />

            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
            >
              {showPassword ? "Hide" : "Show"}
            </button>

          </div>

          <button
            className="ls-primary-button"
            type="submit"
            disabled={submitting}
          >
            {submitting ? "Logging in..." : "Login"}
          </button>

        </form>

        <p className="ls-auth-footer">
          Don't have an account?{" "}
          <Link to="/register">Create Account</Link>
        </p>

      </section>

    </main>
  );
}
