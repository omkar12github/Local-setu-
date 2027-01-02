import FestivalMegaOffer from "../components/pricing/FestivalMegaOffer.jsx";
import React, { useState, useRef } from "react";
import { Link, useSearchParams } from "react-router-dom";
import "../styles/pricing/publicPricing.css";
import { useAuth } from "../context/AuthContext.jsx";
import { districts } from "../state/districts.js";
import { getAuthError } from "../services/authHelpers.js";
import "../styles/businessEntry.css";

export default function BusinessEntry({ district, user }) {

  const { register, login } = useAuth();

  const [planParams] = useSearchParams();

  const requestedDistrict = planParams.get("planDistrict");

  const registrationDistrict = districts.includes(
    requestedDistrict
  ) ? requestedDistrict : district;

  const [mode, setMode] = useState("register");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [email, setEmail] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const lock = useRef(false);

  const isLogin = mode === "login";

  function changeMode(next) {
    setMode(next);
    setError("");
    setSuccess("");
    setShowPassword(false);
  }

  async function handleSubmit(event) {

    event.preventDefault();

    if (lock.current) return;

    const form = new FormData(event.currentTarget);

    setError("");
    setSuccess("");

    const password = form.get("password");

    if (!isLogin) {

      if (!form.get("name")?.trim()) {
        setError("Please enter your full name.");
        return;
      }

      if (!form.get("businessName")?.trim()) {
        setError("Please enter your business name.");
        return;
      }

      if (password !== form.get("confirmPassword")) {
        setError("Passwords do not match.");
        return;
      }

      if (!/^[6-9][0-9]{9}$/.test(form.get("phone"))) {
        setError("Enter a valid 10-digit mobile number.");
        return;
      }
    }

    lock.current = true;
    setBusy(true);

    try {

      if (isLogin) {

        await login(
          email.trim().toLowerCase(),
          password
        );

      } else {

        await register({
          name: form.get("name").trim(),
          businessName: form.get("businessName").trim(),
          email: email.trim().toLowerCase(),
          phone: form.get("phone").trim(),
          district: form.get("district"),
          password,
          confirmPassword: form.get("confirmPassword"),
          role: "business"
        });

        setMode("login");
        setShowPassword(false);

        setSuccess(
          "Business account created successfully. Sign in to complete your listing."
        );
      }

    } catch (err) {

      const details = err?.data;

      if (err?.status === 429) {

        setError(
          "Too many attempts. Please wait and try again."
        );

      } else if (
        details &&
        typeof details === "object"
      ) {

        const messages = Object.entries(details)
          .map(([key, value]) => {

            const label = key.replace(/_/g, " ");

            const message = Array.isArray(value)
              ? value.join(" ")
              : String(value);

            return `${label}: ${message}`;

          })
          .join(" ");

        setError(messages || getAuthError(err));

      } else {

        setError(
          getAuthError(err) ||
          "Unable to complete your request."
        );

      }

    } finally {

      lock.current = false;
      setBusy(false);

    }
  }

  return (

    <main className="be-page">

      <FestivalMegaOffer
        district={registrationDistrict || ""}
        category={planParams.get("planCategory") || ""}
        placement="entry"
      />

      <div className="be-wrapper">

        <aside className="be-promo">

          <div className="be-badge">
            LOCALSETU BUSINESS
          </div>

          <h1>
            Grow your{" "}
            <br />
            business{" "}
            <br />
            <span>locally.</span>
          </h1>

          <p>
            Connect with customers across all
            24 districts of Jharkhand.
          </p>

          <div className="be-store">

            <svg
              viewBox="0 0 260 180"
              width="100%"
              aria-hidden="true"
            >

              <ellipse
                cx="130" cy="161"
                rx="105" ry="13"
                fill="#003b28"
                opacity=".45"
              />

              <rect
                x="45" y="60"
                width="170" height="96"
                rx="8" fill="#fffcef"
              />

              <rect
                x="58" y="86"
                width="74" height="53"
                rx="5" fill="#a9dfd4"
              />

              <path
                d="M64 130 L100 92 M90 134 L126 96"
                stroke="#ffffff"
                strokeWidth="5"
                opacity=".7"
              />

              <rect
                x="145" y="86"
                width="53" height="70"
                rx="4" fill="#13664d"
              />

              <rect
                x="152" y="94"
                width="39" height="38"
                rx="3" fill="#bee6d8"
              />

              <circle
                cx="188" cy="141"
                r="3" fill="#f7ca69"
              />

              <path
                d="M40 36 H220 L235 70 H25 Z"
                fill="#f9a543"
              />

              {[0,1,2,3,4].map(i => (

                <path
                  key={i}
                  d={`M${46+i*40} 36 h20 l5 34 h-25 Z`}
                  fill="#fff7df"
                />

              ))}

              <rect
                x="25" y="67"
                width="210" height="12"
                rx="6" fill="#ef8731"
              />

              <rect
                x="67" y="9"
                width="126" height="29"
                rx="7" fill="#ffffff"
              />

              <text
                x="130" y="29"
                textAnchor="middle"
                fill="#07543d"
                fontSize="17"
                fontWeight="800"
              >
                LocalSetu
              </text>

              <rect
                x="35" y="153"
                width="190" height="7"
                rx="3" fill="#dce8df"
              />

            </svg>

          </div>

          <div className="be-benefits">

            <div>
              <span>01</span>
              Create business account
            </div>

            <div>
              <span>02</span>
              Complete business details
            </div>

            <div>
              <span>03</span>
              Submit for admin approval
            </div>

          </div>

        </aside>

        <section className="be-form-panel">

          {user ? (

            <div className="be-account-warning">

              <h2>Business account required</h2>

              <p>
                You are signed in with a different
                account type. Please log out and
                sign in with a business owner account.
              </p>

              <Link to="/">Return Home</Link>

            </div>

          ) : (

            <>

              <div className="pp-entry-banner">

                <div>

                  <strong>Explore business plans</strong>

                  <p>
                    {planParams.get("plan")
                      ? "Review your selected plan after signing in."
                      : "Compare registration plans and premium features."}
                  </p>

                </div>

                <Link to="/business-plans">
                  View plans &rarr;
                </Link>

              </div>

              <div className="be-tabs">

                <button
                  type="button"
                  className={!isLogin ? "active" : ""}
                  aria-pressed={!isLogin}
                  disabled={busy}
                  onClick={() => changeMode("register")}
                >
                  Create Account
                </button>

                <button
                  type="button"
                  className={isLogin ? "active" : ""}
                  aria-pressed={isLogin}
                  disabled={busy}
                  onClick={() => changeMode("login")}
                >
                  Owner Login
                </button>

              </div>

              <div className="be-heading">

                <span>
                  {isLogin
                    ? "WELCOME BACK"
                    : "BUSINESS REGISTRATION"}
                </span>

                <h2>
                  {isLogin
                    ? "Sign in to your account"
                    : "Register your business"}
                </h2>

                <p>
                  {isLogin
                    ? "Continue to your business listing."
                    : "Create your owner account to get started."}
                </p>

              </div>

              {success && (

                <div className="be-success" role="status">
                  {success}
                </div>

              )}

              <form
                key={mode}
                className="be-form"
                onSubmit={handleSubmit}
              >

                <fieldset disabled={busy}>

                  {!isLogin && (

                    <>

                      <label>
                        Full Name

                        <input
                          name="name"
                          placeholder="Enter your name"
                          autoComplete="name"
                          maxLength={150}
                          required
                        />

                      </label>

                      <label>
                        Business Name

                        <input
                          name="businessName"
                          placeholder="Your business name"
                          autoComplete="organization"
                          maxLength={200}
                          required
                        />

                      </label>

                      <label>
                        Mobile Number

                        <input
                          name="phone"
                          type="tel"
                          inputMode="numeric"
                          pattern="[6-9][0-9]{9}"
                          maxLength={10}
                          placeholder="10-digit mobile number"
                          required
                        />

                      </label>

                      <label>
                        District

                        <select
                          name="district"
                          defaultValue={
                            districts.includes(registrationDistrict)
                              ? registrationDistrict
                              : ""
                          }
                          required
                        >

                          <option value="">
                            Select district
                          </option>

                          {districts.map(item => (

                            <option
                              value={item}
                              key={item}
                            >
                              {item}
                            </option>

                          ))}

                        </select>

                      </label>

                    </>

                  )}

                  <label className="be-full">

                    Email Address

                    <input
                      name="email"
                      type="email"
                      placeholder="Enter email address"
                      value={email}
                      autoComplete="username"
                      onChange={e => setEmail(e.target.value)}
                      required
                    />

                  </label>

                  <label className="be-full">

                    Password

                    <div className="be-password">

                      <input
                        name="password"
                        type={showPassword ? "text" : "password"}
                        placeholder="Enter password"
                        minLength={isLogin ? 1 : 8}
                        maxLength={128}
                        autoComplete={
                          isLogin
                            ? "current-password"
                            : "new-password"
                        }
                        required
                      />

                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                      >
                        {showPassword ? "Hide" : "Show"}
                      </button>

                    </div>

                  </label>

                  {!isLogin && (

                    <label className="be-full">

                      Confirm Password

                      <input
                        name="confirmPassword"
                        type={showPassword ? "text" : "password"}
                        placeholder="Confirm your password"
                        autoComplete="new-password"
                        minLength={8}
                        maxLength={128}
                        required
                      />

                    </label>

                  )}

                  {!isLogin && (

                    <small className="be-full">
                      Use at least 8 characters and avoid common passwords.
                    </small>

                  )}

                  {error && (

                    <div
                      className="be-error be-full"
                      role="alert"
                    >
                      {error}
                    </div>

                  )}

                  <button
                    type="submit"
                    className="be-submit be-full"
                    disabled={busy}
                  >
                    {busy
                      ? "Please wait..."
                      : isLogin
                      ? "Login & Continue →"
                      : "Create Business Account →"}
                  </button>

                </fieldset>

              </form>

              <div className="be-footer">

                <p>
                  Need assistance?{" "}
                  <Link to="/support">
                    Contact Support
                  </Link>
                </p>

                <p>
                  <Link to="/terms">Terms of Use</Link>
                  {" · "}
                  <Link to="/privacy">Privacy Policy</Link>
                </p>

              </div>

            </>

          )}

        </section>

      </div>

    </main>

  );

}
