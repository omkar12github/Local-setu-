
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


export default function Register() {
  const navigate = useNavigate();

  const [searchParams] = useSearchParams();

  const { register, user, loading } = useAuth();

  const [role, setRole] = useState(
    searchParams.get("role") === "business"
      ? "business"
      : "user"
  );

  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);


  async function handleSubmit(event) {
    event.preventDefault();

    const form = new FormData(event.currentTarget);

    const data = {
      name: form.get("name"),
      email: form.get("email"),
      phone: form.get("phone"),
      district: form.get("district"),
      role,
      businessName: form.get("businessName") || "",
      password: form.get("password"),
      confirmPassword: form.get("confirmPassword"),
    };

    setError("");

    if (data.password !== data.confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setSubmitting(true);

    try {
      await register(data);

      navigate("/login", { replace: true });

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

        <span className="ls-eyebrow">JOIN LOCALSETU</span>

        <h1>Connecting people.<br />Supporting local businesses.</h1>

        <p>
          Create your account and become part of
          the Palamu and Garhwa digital community.
        </p>

        <div className="ls-district-tags">
          <span>Discover Local</span>
          <span>Grow Together</span>
        </div>

      </section>

      <section className="ls-auth-card">

        <span className="ls-eyebrow">GET STARTED</span>

        <h2>Create Account</h2>

        <p>Choose your account type.</p>

        <div className="ls-role-options">

          <button
            type="button"
            aria-pressed={role === "user"}
            className={role === "user" ? "selected" : ""}
            onClick={() => setRole("user")}
          >
            Individual User
          </button>

          <button
            type="button"
            aria-pressed={role === "business"}
            className={role === "business" ? "selected" : ""}
            onClick={() => setRole("business")}
          >
            Business Owner
          </button>

        </div>

        {error && (
          <div className="ls-form-error" role="alert">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>

          <label htmlFor="reg-name">Full Name</label>
          <input
            id="reg-name"
            name="name"
            placeholder="Enter your full name"
            autoComplete="name"
            maxLength={150}
            required
          />

          <label htmlFor="reg-email">Email Address</label>
          <input
            id="reg-email"
            type="email"
            name="email"
            placeholder="Enter email address"
            autoComplete="email"
            required
          />

          <label htmlFor="reg-phone">Mobile Number</label>
          <input
            id="reg-phone"
            type="tel"
            name="phone"
            placeholder="10-digit mobile number"
            autoComplete="tel"
            pattern="[6-9][0-9]{9}"
            maxLength={10}
            required
          />

          <label htmlFor="reg-district">Select District</label>
          <select id="reg-district" name="district" required>
            <option value="">Choose District</option>
            <option value="Palamu">Palamu</option>
            <option value="Garhwa">Garhwa</option>
          </select>

          {role === "business" && (
            <>
              <label htmlFor="reg-business">Business Name</label>

              <input
                id="reg-business"
                name="businessName"
                placeholder="Enter your business name"
                maxLength={200}
                required
              />
            </>
          )}

          <label htmlFor="reg-password">Password</label>

          <div className="ls-password-field">

            <input
              id="reg-password"
              type={showPassword ? "text" : "password"}
              name="password"
              placeholder="Minimum 8 characters"
              autoComplete="new-password"
              minLength={8}
              maxLength={128}
              required
            />

            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
            >
              {showPassword ? "Hide" : "Show"}
            </button>

          </div>

          <label htmlFor="reg-confirm">Confirm Password</label>
          <input
            id="reg-confirm"
            type="password"
            name="confirmPassword"
            placeholder="Re-enter your password"
            autoComplete="new-password"
            minLength={8}
            maxLength={128}
            required
          />

          <button
            className="ls-primary-button"
            type="submit"
            disabled={submitting}
          >
            {submitting ? "Creating Account..." : "Create Account"}
          </button>

        </form>

        <p className="ls-auth-footer">
          Already have an account?{" "}
          <Link to="/login">Login</Link>
        </p>

      </section>

    </main>
  );
}
