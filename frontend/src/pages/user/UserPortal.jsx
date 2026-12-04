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
// LISTING KEY
// ==========================================

function listingKey(item) {
  return (
    item.id ??
    `${item.district}/${item.category}/${item.name}`
  );
}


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
  listings = [],
  district = "Palamu",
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
    loading: savedBusinessesLoading,
    stats: savedBusinessStats,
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
  // LOCAL RECOMMENDATIONS
  // ========================================

  const localListings = listings.filter(
    (item) => item.district === district
  );

  const recommendations =
    localListings.slice(0, 4);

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
  // CATEGORY URL
  // ========================================

  function categoryUrl(categoryName) {

    const category = categories.find(
      (item) => item.name === categoryName
    );

    return category
      ? `/explore/${category.slug}`
      : "/explore";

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

    <main className="up-layout">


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


          {/* EXPLORE PAGE */}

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

            📍 {district}, Jharkhand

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

          <>


            {/* WELCOME SECTION */}

            <section className="up-welcome">

              <span>
                YOUR LOCAL COMMUNITY
              </span>

              <h1>

                Welcome back, {user.name}!

              </h1>

              <p>

                Discover local businesses,
                services, jobs and opportunities
                around your district.

              </p>

              <Link to="/explore">

                Explore {district} →

              </Link>

            </section>


            {/* ==================================
                       STATISTICS
            ================================== */}

            <div className="up-stats">


              {/* SAVED BUSINESSES */}

              <article className="up-stat-card">

                <div className="up-stat-icon">
                  ♥
                </div>

                <p>Saved Businesses</p>

                <h2>

                  {savedBusinessesLoaded
                    ? savedCount
                    : "—"}

                </h2>

                <small>

                  {savedBusinessesLoading

                    ? "Loading favourites..."

                    : savedBusinessesLoaded

                      ? "Saved in your account"

                      : "Saved count unavailable"}

                </small>

              </article>


              {/* USER DISTRICT */}

              <article className="up-stat-card">

                <div className="up-stat-icon">
                  📍
                </div>

                <p>My District</p>

                <h2>

                  {user.district || "Not selected"}

                </h2>

                <small>Jharkhand, India</small>

              </article>


              {/* LOCAL LISTINGS */}

              <article className="up-stat-card">

                <div className="up-stat-icon">
                  🏪
                </div>

                <p>Local Listings</p>

                <h2>{localListings.length}</h2>

                <small>In {district}</small>

              </article>


              {/* ACCOUNT STATUS */}

              <article className="up-stat-card">

                <div className="up-stat-icon">
                  👤
                </div>

                <p>Account Status</p>

                <h2>Active</h2>

                <small>

                  {user.is_verified
                    ? "Verified account"
                    : "Verification pending"}

                </small>

              </article>

            </div>


            {/* ==================================
                   DISTRICT SAVED BUSINESSES
            ================================== */}

            <section className="up-section">

              <div className="up-section-heading">

                <div>

                  <h2>My Saved Businesses</h2>

                  <p>

                    Your favourite businesses
                    across both districts.

                  </p>

                </div>

                <button

                  type="button"

                  className="up-secondary"

                  onClick={() =>
                    changeTab("saved")
                  }

                >

                  View All →

                </button>

              </div>


              <div className="up-stats">


                {/* PALAMU SAVED BUSINESSES */}

                <article className="up-stat-card">

                  <div className="up-stat-icon">
                    📍
                  </div>

                  <p>Palamu Favourites</p>

                  <h2>

                    {savedBusinessesLoaded
                      ? savedBusinessStats?.palamu ?? "—"
                      : "—"}

                  </h2>

                  <small>

                    Saved businesses in Palamu

                  </small>

                </article>


                {/* GARHWA SAVED BUSINESSES */}

                <article className="up-stat-card">

                  <div className="up-stat-icon">
                    📍
                  </div>

                  <p>Garhwa Favourites</p>

                  <h2>

                    {savedBusinessesLoaded
                      ? savedBusinessStats?.garhwa ?? "—"
                      : "—"}

                  </h2>

                  <small>

                    Saved businesses in Garhwa

                  </small>

                </article>

              </div>


              {savedBusinessesLoaded &&
                savedCount === 0 && (

                  <div className="up-empty">

                    <div>♡</div>

                    <h2>No favourites yet</h2>

                    <p>

                      Explore local businesses and
                      save your favourite places.

                    </p>

                    <Link
                      to="/explore"
                      className="up-primary"
                    >

                      Explore Businesses

                    </Link>

                  </div>

                )}

            </section>


            {/* ==================================
                       MY SHOPPING
            ================================== */}

            <section className="up-section">

              <div className="up-section-heading">

                <div>

                  <h2>My Shopping</h2>

                  <p>

                    Access your personal
                    Shopping & Retail workspace.

                  </p>

                </div>

                <button

                  type="button"

                  className="up-primary"

                  onClick={() =>
                    changeTab("shopping")
                  }

                >

                  My Shopping →

                </button>

              </div>

            </section>


            {/* ==================================
                       MY CAREERS
                       STEP 23.20 - NEW
            ================================== */}

            <section className="up-section">

              <div className="up-section-heading">

                <div>

                  <h2>My Careers</h2>

                  <p>

                    Manage your existing career profile,
                    saved records, application history
                    and privacy settings.

                  </p>

                </div>

                <button

                  type="button"

                  className="up-primary"

                  onClick={() =>
                    changeTab("careers")
                  }

                >

                  My Careers →

                </button>

              </div>

            </section>


            {/* ==================================
                       QUICK ACCESS
            ================================== */}

            <section className="up-section">

              <div className="up-section-heading">

                <div>

                  <h2>Quick Access</h2>

                  <p>

                    Find everything around you.

                  </p>

                </div>

                <Link to="/explore">

                  View all →

                </Link>

              </div>


              <div className="up-category-grid">

                {categories.map((category) => (

                  <Link

                    key={category.slug}

                    to={`/explore/${category.slug}`}

                    className="up-category-card"

                  >

                    <span>{category.icon}</span>

                    <strong>
                      {category.name}
                    </strong>

                    <small>Explore →</small>

                  </Link>

                ))}

              </div>

            </section>


            {/* ==================================
                     RECOMMENDATIONS
            ================================== */}

            <section className="up-section">

              <div className="up-section-heading">

                <div>

                  <h2>

                    Discover {district}

                  </h2>

                  <p>

                    Local recommendations from
                    your selected district.

                  </p>

                </div>

                <Link to="/explore">

                  View all →

                </Link>

              </div>


              {recommendations.length > 0 ? (

                <div className="up-listing-grid">

                  {recommendations.map((item) => {

                    const isPublicBusiness =
                      item.id != null &&
                      item.isSample !== true;

                    return (

                      <article

                        key={listingKey(item)}

                        className="up-listing-card"

                      >

                        <span className="up-tag">

                          {item.category}

                        </span>

                        <h3>{item.name}</h3>

                        <small>

                          📍 {item.location}

                        </small>

                        <p>{item.details}</p>

                        <Link

                          to={
                            isPublicBusiness

                              ? `/business/${item.id}`

                              : categoryUrl(
                                  item.category
                                )
                          }

                        >

                          {isPublicBusiness

                            ? "View Details →"

                            : "Explore Category →"}

                        </Link>

                      </article>

                    );

                  })}

                </div>

              ) : (

                <div className="up-empty">

                  <div>🏪</div>

                  <h2>

                    No local listings yet

                  </h2>

                  <p>

                    More businesses will appear
                    as they become available.

                  </p>

                  <Link
                    to="/explore"
                    className="up-primary"
                  >

                    Explore Local

                  </Link>

                </div>

              )}

            </section>

          </>

        )}


        {/* ==================================
                 SAVED BUSINESSES PAGE
        ================================== */}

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

                  <option value="Palamu">

                    Palamu

                  </option>

                  <option value="Garhwa">

                    Garhwa

                  </option>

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