import { CustomerOverview } from "../../components/AccountOverview.jsx";
import {districts as areas} from "../../state/districts.js";
import { useState } from "react";

import {
  Link,
  useNavigate,
  useSearchParams,
} from "react-router-dom";

import { useAuth } from "../../context/AuthContext.jsx";

import {
  useSavedBusinesses,
} from "../../context/SavedBusinessContext.jsx";

import {
  getAuthError,
} from "../../services/authHelpers";


// ==========================================
// DASHBOARD COMPONENTS
// ==========================================

import SavedBusinesses from "../../components/SavedBusinesses.jsx";
import CustomerShopping from "../../components/shopping/CustomerShopping.jsx";
import JobSeekerDashboard from "../../components/jobs/JobSeekerDashboard.jsx";


// ==========================================
// STYLES
// ==========================================

import "../../styles/userDashboard.css";


// ==========================================
// SIDEBAR MENU
// ==========================================

const menuItems = [
  {
    id: "overview",
    icon: "▦",
    label: "Overview",
  },
  {
    id: "saved",
    icon: "♥",
    label: "Saved Businesses",
  },
  {
    id: "shopping",
    icon: "🛒",
    label: "My Shopping",
  },
  {
    id: "careers",
    icon: "💼",
    label: "My Careers",
  },
  {
    id: "profile",
    icon: "👤",
    label: "My Profile",
  },
  {
    id: "settings",
    icon: "⚙",
    label: "Settings",
  },
];


// ==========================================
// USER DASHBOARD
// ==========================================

export default function UserPortal({
  categories = [],
  district = "",
  changeDistrict,
}) {

  const {
    user,
    logout,
    updateProfile,
  } = useAuth();


  // ========================================
  // SAVED BUSINESS CONTEXT
  // ========================================

  const {
    savedCount,
    loaded: savedBusinessesLoaded,
  } = useSavedBusinesses();


  // ========================================
  // NAVIGATION
  // ========================================

  const navigate = useNavigate();

  const [searchParams, setSearchParams] =
    useSearchParams();

  const currentTab = searchParams.get("tab");

  const activeTab = menuItems.some(
    (item) => item.id === currentTab
  )
    ? currentTab
    : "overview";


  // ========================================
  // COMPONENT STATES
  // ========================================

  const [message, setMessage] = useState("");

  const [error, setError] = useState("");

  const [saving, setSaving] = useState(false);

  const [signingOut, setSigningOut] =
    useState(false);


  // ========================================
  // AUTHENTICATION CHECK
  // ========================================

  if (!user) {
    return null;
  }


  // ========================================
  // ACCOUNT AVATAR

  const initial =
    user.name?.charAt(0).toUpperCase() || "U";


  // ========================================
  // SIDEBAR NAVIGATION
  // ========================================

  function changeTab(tab) {

    setError("");

    setMessage("");

    setSearchParams({ tab });

    window.scrollTo(0, 0);

  }


  // ========================================
  // UPDATE PROFILE
  // ========================================

  async function handleProfileUpdate(event) {

    event.preventDefault();

    if (saving) return;

    const form = new FormData(
      event.currentTarget
    );

    setError("");
    setMessage("");
    setSaving(true);

    try {

      const response = await updateProfile({

        name: form.get("name"),

        phone: form.get("phone"),

        district: form.get("district"),

      });

      if (response?.user?.district) {
        changeDistrict?.(
          response.user.district
        );
      }

      setMessage(
        "Profile updated successfully."
      );

    } catch (err) {

      setError(getAuthError(err));

    } finally {

      setSaving(false);

    }

  }


  // ========================================
  // LOGOUT
  // ========================================

  async function handleLogout() {

    if (signingOut) return;

    setSigningOut(true);

    setError("");

    setMessage("");

    try {

      await logout();

      navigate("/login", {
        replace: true,
      });

    } catch (err) {

      setError(getAuthError(err));

    } finally {

      setSigningOut(false);

    }

  }


  // ========================================
  // DASHBOARD LAYOUT
  // ========================================

  return (

    <main className="up-layout ao-layout">


      {/* ==================================
                     SIDEBAR
      ================================== */}

      <aside className="up-sidebar">


        {/* BRAND */}

        <div className="up-brand">

          <h2>LocalSetu</h2>

          <span>USER PORTAL</span>

        </div>


        {/* USER PROFILE */}

        <div className="up-sidebar-profile">

          <div className="up-avatar">
            {initial}
          </div>

          <div>

            <strong>{user.name}</strong>

            <small>Individual Account</small>

          </div>

        </div>


        {/* SIDEBAR MENU */}

        <div className="up-menu-title">
          WORKSPACE
        </div>

        <nav className="up-menu">

          {menuItems.map((item) => (

            <button

              key={item.id}

              type="button"

              className={
                activeTab === item.id
                  ? "up-menu-item active"
                  : "up-menu-item"
              }

              aria-current={
                activeTab === item.id
                  ? "page"
                  : undefined
              }

              onClick={() =>
                changeTab(item.id)
              }

            >

              <span>{item.icon}</span>

              {item.label}


              {/* DATABASE SAVED COUNT */}

              {item.id === "saved" && (

                <small className="up-menu-count">

                  {savedBusinessesLoaded
                    ? savedCount
                    : "—"}

                </small>

              )}

            </button>

          ))}


          <Link to="/property/saved" className="up-menu-item">Saved properties</Link>
          <Link to="/support?view=inbox" className="up-menu-item">My support tickets</Link>

          <Link
            to="/explore"
            className="up-menu-item"
          >

            <span>🧭</span>

            Explore Local

          </Link>


          {/* WEBSITE HOME */}

          <Link
            to="/"
            className="up-menu-item"
          >

            <span>⌂</span>

            Website Home

          </Link>

        </nav>


        {/* LOGOUT */}

        <button

          type="button"

          className="up-sidebar-logout"

          onClick={handleLogout}

          disabled={signingOut}

        >

          {signingOut
            ? "Signing out..."
            : "↪ Logout"}

        </button>

      </aside>


      {/* ==================================
                  MAIN CONTENT
      ================================== */}

      <section className="up-content">


        {/* TOPBAR */}

        <div className="up-topbar">

          <div>

            <span className="up-breadcrumb">

              My Account / Dashboard

            </span>

            <h2>

              {
                menuItems.find(
                  (item) => item.id === activeTab
                )?.label
              }

            </h2>

          </div>

          <div className="up-location">

            📍 {district || "Jharkhand"}

          </div>

        </div>


        {/* ==================================
                  NOTIFICATIONS
        ================================== */}

        {message && (

          <div
            className="up-success"
            role="status"
          >
            {message}
          </div>

        )}


        {error && (

          <div
            className="up-error"
            role="alert"
          >
            {error}
          </div>

        )}


        {/* ==================================
                    OVERVIEW PAGE
        ================================== */}

        {activeTab === "overview" && (
          <CustomerOverview user={user} district={district} categories={categories}
            changeTab={changeTab} explore={() => navigate("/explore")} />
        )}

        {activeTab === "saved" && (

          <SavedBusinesses />

        )}


        {/* ==================================
                  SHOPPING & RETAIL
        ================================== */}

        {activeTab === "shopping" && (

          <CustomerShopping key={user.id} />

        )}


        {/* ==================================
                   CAREER DASHBOARD
                   STEP 23.20 - NEW
        ================================== */}

        {activeTab === "careers" && (

          <JobSeekerDashboard key={user.id} />

        )}


        {/* ==================================
                     PROFILE PAGE
        ================================== */}

        {activeTab === "profile" && (

          <section className="up-section">


            {/* PROFILE HEADER */}

            <div className="up-profile-header">

              <div className="up-avatar up-avatar-large">

                {initial}

              </div>

              <div>

                <h2>{user.name}</h2>

                <p>{user.email}</p>

                <span className="up-tag">

                  Individual User

                </span>

              </div>

            </div>


            {/* PROFILE EDIT FORM */}

            <form

              key={user.id}

              className="up-profile-form"

              onSubmit={handleProfileUpdate}

            >


              {/* FULL NAME */}

              <div className="up-form-field">

                <label htmlFor="up-name">

                  Full Name

                </label>

                <input

                  id="up-name"

                  name="name"

                  defaultValue={user.name}

                  maxLength={150}

                  required

                />

              </div>


              {/* EMAIL ADDRESS */}

              <div className="up-form-field">

                <label htmlFor="up-email">

                  Email Address

                </label>

                <input

                  id="up-email"

                  type="email"

                  value={user.email}

                  readOnly

                />

                <small>

                  Email changes are not available yet.

                </small>

              </div>


              {/* MOBILE NUMBER */}

              <div className="up-form-field">

                <label htmlFor="up-phone">

                  Mobile Number

                </label>

                <input

                  id="up-phone"

                  name="phone"

                  type="tel"

                  defaultValue={user.phone}

                  pattern="[6-9][0-9]{9}"

                  maxLength={10}

                  required

                />

              </div>


              {/* DISTRICT */}

              <div className="up-form-field">

                <label htmlFor="up-district">

                  District

                </label>

                <select

                  id="up-district"

                  name="district"

                  defaultValue={user.district}

                  required

                >

                  <option value="">

                    Choose District

                  </option>

                  {areas.map(d => <option key={d} value={d}>{d}</option>)}

                </select>

              </div>


              {/* ACCOUNT TYPE */}

              <div className="up-form-field">

                <label htmlFor="up-role">

                  Account Type

                </label>

                <input

                  id="up-role"

                  value="Individual User"

                  readOnly

                />

              </div>


              {/* VERIFICATION STATUS */}

              <div className="up-form-field">

                <label htmlFor="up-verification">

                  Verification Status

                </label>

                <input

                  id="up-verification"

                  value={
                    user.is_verified
                      ? "Verified"
                      : "Not Verified"
                  }

                  readOnly

                />

              </div>


              {/* SAVE PROFILE BUTTON */}

              <div className="up-form-actions">

                <button

                  className="up-primary"

                  type="submit"

                  disabled={saving}

                >

                  {saving
                    ? "Saving..."
                    : "Save Changes"}

                </button>

              </div>

            </form>

          </section>

        )}


        {/* ==================================
                    SETTINGS PAGE
        ================================== */}

        {activeTab === "settings" && (

          <section className="up-section">

            <h2>Account Settings</h2>

            <p className="up-muted">

              Manage your LocalSetu account.

            </p>


            {/* PERSONAL INFORMATION */}

            <div className="up-setting-row">

              <div>

                <h3>

                  Personal Information

                </h3>

                <p>

                  Update your name, mobile number
                  and district.

                </p>

              </div>

              <button

                type="button"

                className="up-secondary"

                onClick={() =>
                  changeTab("profile")
                }

              >

                Edit Profile

              </button>

            </div>


            {/* SAVED BUSINESSES SETTINGS */}

            <div className="up-setting-row">

              <div>

                <h3>Saved Businesses</h3>

                <p>

                  Manage favourites saved
                  in your LocalSetu account.

                </p>

                <small>

                  {savedBusinessesLoaded

                    ? `${savedCount} saved businesses`

                    : "Saved business count unavailable"}

                </small>

              </div>

              <button

                type="button"

                className="up-secondary"

                onClick={() =>
                  changeTab("saved")
                }

              >

                Manage

              </button>

            </div>


            {/* ==================================
                      SHOPPING SETTINGS
            ================================== */}

            <div className="up-setting-row">

              <div>

                <h3>My Shopping</h3>

                <p>

                  Manage your Shopping & Retail
                  workspace and saved records.

                </p>

              </div>

              <button

                type="button"

                className="up-secondary"

                onClick={() =>
                  changeTab("shopping")
                }

              >

                Manage Shopping

              </button>

            </div>


            {/* ==================================
                     CAREER SETTINGS
                     STEP 23.20 - NEW
            ================================== */}

            <div className="up-setting-row">

              <div>

                <h3>My Careers</h3>

                <p>

                  Manage existing career information,
                  application records, private documents
                  and profile privacy settings.

                </p>

              </div>

              <button

                type="button"

                className="up-secondary"

                onClick={() =>
                  changeTab("careers")
                }

              >

                Manage Careers

              </button>

            </div>


            {/* ACCOUNT VERIFICATION */}

            <div className="up-setting-row">

              <div>

                <h3>Account Verification</h3>

                <p>

                  {user.is_verified

                    ? "Your account is verified."

                    : "Account verification is not complete."}

                </p>

              </div>

              <span className="up-tag">

                {user.is_verified
                  ? "Verified"
                  : "Pending"}

              </span>

            </div>


            {/* SESSION AND SECURITY */}

            <div className="up-setting-row">

              <div>

                <h3>Session and Security</h3>

                <p>

                  Sign out of your current
                  LocalSetu session.

                </p>

              </div>

              <button

                type="button"

                className="up-danger"

                onClick={handleLogout}

                disabled={signingOut}

              >

                {signingOut
                  ? "Signing out..."
                  : "Logout"}

              </button>

            </div>

          </section>

        )}

      </section>

    </main>

  );

}
