import BusinessContactSettings from "../components/BusinessContactSettings.jsx";
import {districts as areas} from "../state/districts.js";
import { useState, useEffect } from "react";

import {
  Link,
  useNavigate,
  useSearchParams,
} from "react-router-dom";

import { useAuth } from "../context/AuthContext";

import businessApi from "../services/businessApi";

import { getAuthError } from "../services/authHelpers";


// ==========================================
// DASHBOARD COMPONENTS
// ==========================================

import OwnerReviews from "../components/reviews/OwnerReviews.jsx";
import OwnerShopping from "../components/shopping/OwnerShopping.jsx";
import EmployerJobs from "../components/jobs/EmployerJobs.jsx";


// ==========================================
// STYLES
// ==========================================

import "../styles/userDashboard.css";
import "../styles/businessDashboard.css";


// ==========================================
// BUSINESS CATEGORIES
// ==========================================

const categories = [
  "Shopping & Retail",
  "Businesses",
  "Food",
  "Local Services",
  "Healthcare",
  "Education",
  "Transport",
  "Property",
];


// ==========================================
// SIDEBAR MENU
// ==========================================

const menu = [
  {
    id: "overview",
    icon: "▦",
    label: "Overview",
  },
  {
    id: "businesses",
    icon: "🏪",
    label: "My Businesses",
  },
  {
    id: "add",
    icon: "＋",
    label: "Add Business",
  },
  {
    id: "images",
    icon: "🖼️",
    label: "Business Images",
    to: "/business/images",
  },
  {
    id: "approval",
    icon: "◷",
    label: "Approval Status",
  },
  {
    id: "reviews",
    icon: "★",
    label: "Customer Reviews",
  },
  {
    id: "shopping",
    icon: "🛒",
    label: "Shopping & Retail",
  },
  {
    id: "jobs",
    icon: "💼",
    label: "Jobs & Employment",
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
// STATUS BADGE
// ==========================================

function BusinessStatus({ status }) {
  return (
    <span className={`bp-status bp-${status}`}>
      {status}
    </span>
  );
}


// ==========================================
// BUSINESS DASHBOARD
// ==========================================

export default function BusinessDashboard() {

  const { user, logout } = useAuth();

  const navigate = useNavigate();

  const [searchParams, setSearchParams] =
    useSearchParams();

  const tab = searchParams.get("tab");

  const activeTab = menu.some(
    (item) => item.id === tab && !item.to
  )
    ? tab
    : "overview";

  const jobsTabActive = activeTab === "jobs";


  // ========================================
  // DASHBOARD STATE
  // ========================================

  const [businesses, setBusinesses] = useState([]);

  const [loading, setLoading] = useState(true);

  const [loaded, setLoaded] = useState(false);

  const [revision, setRevision] = useState(0);

  const [saving, setSaving] = useState(false);

  const [signingOut, setSigningOut] = useState(false);

  const [deletingId, setDeletingId] = useState(null);

  const [editing, setEditing] = useState(null);

  const [search, setSearch] = useState("");

  const [filter, setFilter] = useState("all");

  const [message, setMessage] = useState("");

  const [error, setError] = useState("");


  // ========================================
  // LOAD BUSINESS RECORDS
  // ========================================

  useEffect(() => {

    let active = true;

    setLoading(true);

    businessApi.getAll()

      .then((data) => {

        if (active) {
          setBusinesses(data);
          setLoaded(true);
        }

      })

      .catch((err) => {

        if (active) {
          setError(getAuthError(err));
        }

      })

      .finally(() => {

        if (active) {
          setLoading(false);
        }

      });

    return () => {
      active = false;
    };

  }, [revision, user?.id, jobsTabActive]);


  // ========================================
  // BUSINESS STATISTICS
  // ========================================

  const stats = {

    total: businesses.length,

    approved: businesses.filter(
      (item) => item.status === "approved"
    ).length,

    pending: businesses.filter(
      (item) => item.status === "pending"
    ).length,

    rejected: businesses.filter(
      (item) => item.status === "rejected"
    ).length,

  };


  // ========================================
  // SEARCH AND FILTER
  // ========================================

  const filteredBusinesses = businesses.filter((item) => {

    const matchesSearch = [
      item.business_name,
      item.category,
      item.district,
      item.town,
    ]
      .join(" ")
      .toLowerCase()
      .includes(search.trim().toLowerCase());

    const matchesStatus =
      filter === "all" || item.status === filter;

    return matchesSearch && matchesStatus;

  });


  // ========================================
  // DASHBOARD NAVIGATION
  // ========================================

  function changeTab(nextTab) {

    setMessage("");
    setError("");
    setEditing(null);

    setSearchParams({
      tab: nextTab,
    });

    window.scrollTo(0, 0);

  }


  function refreshBusinesses() {

    setError("");

    setRevision((value) => value + 1);

  }


  // ========================================
  // EDIT BUSINESS
  // ========================================

  function editBusiness(item) {

    setEditing(item);
    setMessage("");
    setError("");

    setSearchParams({
      tab: "add",
    });

    window.scrollTo(0, 0);

  }


  // ========================================
  // CREATE OR UPDATE BUSINESS
  // ========================================

  async function handleSubmit(event) {

    event.preventDefault();

    if (saving) return;

    const form = new FormData(event.currentTarget);

    const data = {

      business_name: form.get("business_name"),

      category: form.get("category"),

      district: form.get("district"),

      town: form.get("town"),

      pincode: form.get("pincode"),

      phone: form.get("phone"),

      show_public_phone:
        form.get("show_public_phone") === "on",

      whatsapp_number:
        String(form.get("whatsapp_number") || "").trim(),

      show_public_whatsapp:
        form.get("show_public_whatsapp") === "on",

      show_public_address:
        form.get("show_public_address") === "on",


      email: form.get("email"),

      address: form.get("address"),

      description: form.get("description"),

      opening_time:
        form.get("opening_time") || null,

      closing_time:
        form.get("closing_time") || null,

    };

    setSaving(true);
    setMessage("");
    setError("");

    try {

      let response;

      if (editing) {

        response = await businessApi.update(
          editing.id,
          data
        );

        setBusinesses((previous) =>
          previous.map((item) =>
            item.id === response.id
              ? response
              : item
          )
        );

        setMessage(
          "Business updated and submitted for review."
        );

      } else {

        response = await businessApi.create(data);

        setBusinesses((previous) => [
          response,
          ...previous,
        ]);

        setMessage(
          "Business submitted successfully. Approval is pending."
        );

      }

      setEditing(null);

      setFilter("all");

      setSearch("");

      setSearchParams({
        tab: "businesses",
      });

      setRevision((value) => value + 1);

    } catch (err) {

      setError(getAuthError(err));

    } finally {

      setSaving(false);

    }

  }


  // ========================================
  // DELETE BUSINESS
  // ========================================

  async function deleteBusiness(item) {

    if (deletingId !== null) return;

    const confirmed = window.confirm(
      `Delete "${item.business_name}"? This cannot be undone.`
    );

    if (!confirmed) {
      return;
    }

    setDeletingId(item.id);

    setError("");

    setMessage("");

    try {

      await businessApi.remove(item.id);

      setBusinesses((previous) =>
        previous.filter(
          (business) => business.id !== item.id
        )
      );

      setMessage("Business deleted successfully.");

    } catch (err) {

      setError(getAuthError(err));

    } finally {

      setDeletingId(null);

    }

  }


  // ========================================
  // LOGOUT
  // ========================================

  async function handleLogout() {

    if (signingOut) return;

    setSigningOut(true);
    setError("");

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


  if (!user) {
    return null;
  }


  const initial =
    user.name?.charAt(0).toUpperCase() || "B";


  // ========================================
  // BUSINESS TABLE
  // ========================================

  function renderBusinessTable(items) {

    if (loading) {

      return (
        <div className="up-empty">
          Loading business records...
        </div>
      );

    }


    if (!loaded) {

      return (

        <div className="up-empty">

          <p>Unable to load business records.</p>

          <button
            type="button"
            className="up-secondary"
            onClick={refreshBusinesses}
          >
            Try Again
          </button>

        </div>

      );

    }


    if (!items.length) {

      return (

        <div className="up-empty">

          <div>🏪</div>

          <h2>No businesses found</h2>

          <p>
            Add a business or change your search filters.
          </p>

          <button
            type="button"
            className="up-primary"
            onClick={() => changeTab("add")}
          >
            + Add Business
          </button>

        </div>

      );

    }


    return (

      <div className="bp-table-wrap">

        <table className="bp-table">

          <thead>
            <tr>
              <th>Business</th>
              <th>Category</th>
              <th>District</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>

          <tbody>

            {items.map((item) => (

              <tr key={item.id}>

                <td>
                  <strong>{item.business_name}</strong>
                  <small>{item.town}</small>
                </td>

                <td>{item.category}</td>

                <td>{item.district}</td>

                <td>
                  <BusinessStatus status={item.status} />
                </td>

                <td>

                  <div className="bp-table-actions">

                    <button
                      type="button"
                      className="bp-edit-button"
                      onClick={() => editBusiness(item)}
                      disabled={deletingId === item.id}
                    >
                      Edit
                    </button>

                    <button
                      type="button"
                      className="bp-delete-button"
                      onClick={() => deleteBusiness(item)}
                      disabled={deletingId !== null}
                    >
                      {deletingId === item.id
                        ? "Deleting..."
                        : "Delete"}
                    </button>

                  </div>

                </td>

              </tr>

            ))}

          </tbody>

        </table>

      </div>

    );

  }


  // ========================================
  // MAIN DASHBOARD
  // ========================================

  return (

    <main className="up-layout">


      {/* ==================================
                  SIDEBAR
      ================================== */}

      <aside className="up-sidebar">

        <div className="up-brand">

          <h2>LocalSetu</h2>

          <span>BUSINESS PORTAL</span>

        </div>


        {/* SIDEBAR PROFILE */}

        <div className="up-sidebar-profile">

          <div className="up-avatar">
            {initial}
          </div>

          <div>

            <strong>{user.name}</strong>

            <small>
              {user.business_name || "Business Owner"}
            </small>

          </div>

        </div>


        <div className="up-menu-title">
          BUSINESS WORKSPACE
        </div>


        {/* SIDEBAR NAVIGATION */}

        <nav className="up-menu">

          {menu.map((item) => item.to ? (

            <Link
              key={item.id}
              to={item.to}
              className="up-menu-item"
              style={{ textDecoration: "none" }}
            >

              <span>{item.icon}</span>

              {item.label}

            </Link>

          ) : (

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

              onClick={() => changeTab(item.id)}
            >

              <span>{item.icon}</span>

              {item.label}

            </button>

          ))}


          <Link to="/support?view=inbox" className="up-menu-item">My support tickets</Link>
          <Link to="/" className="up-menu-item">

            <span>⌂</span>

            Website Home

          </Link>

        </nav>


        {/* LOGOUT BUTTON */}

        <button
          className="up-sidebar-logout"
          type="button"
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
              Business Portal / Dashboard
            </span>

            <h2>
              {menu.find(
                (item) => item.id === activeTab
              )?.label}
            </h2>

          </div>

          <div className="up-location">
            📍 {user.district || "Jharkhand"}
          </div>

        </div>


        {/* SUCCESS MESSAGE */}

        {message && (

          <div className="up-success" role="status">
            {message}
          </div>

        )}


        {/* ERROR MESSAGE */}

        {error && (

          <div className="up-error" role="alert">
            {error}
          </div>

        )}


        {/* ==================================
                    OVERVIEW
        ================================== */}

        {activeTab === "overview" && (

          <>

            <section className="up-welcome">

              <span>GROW YOUR LOCAL BUSINESS</span>

              <h1>Welcome, {user.name}!</h1>

              <p>
                Manage your business listings,
                reach local customers and grow
                your presence with LocalSetu.
              </p>

              <button
                type="button"
                className="bp-gold-button"
                onClick={() => changeTab("add")}
              >
                + Add Business
              </button>

            </section>


            {/* BUSINESS STATISTICS */}

            <div className="up-stats">

              {[
                {
                  label: "Total Businesses",
                  icon: "🏪",
                  value: stats.total,
                },
                {
                  label: "Approved",
                  icon: "✓",
                  value: stats.approved,
                },
                {
                  label: "Pending",
                  icon: "◷",
                  value: stats.pending,
                },
                {
                  label: "Rejected",
                  icon: "×",
                  value: stats.rejected,
                },

              ].map((item) => (

                <article
                  className="up-stat-card"
                  key={item.label}
                >

                  <div className="up-stat-icon">
                    {item.icon}
                  </div>

                  <p>{item.label}</p>

                  <h2>
                    {loaded ? item.value : "—"}
                  </h2>

                  <small>
                    {loading
                      ? "Loading..."
                      : "Your listings"}
                  </small>

                </article>

              ))}

            </div>


            {/* RECENT BUSINESSES */}

            <section className="up-section">

              <div className="up-section-heading">

                <div>
                  <h2>Recent Businesses</h2>
                  <p>Manage your latest listings.</p>
                </div>

                <button
                  type="button"
                  className="up-secondary"
                  onClick={() => changeTab("businesses")}
                >
                  View All
                </button>

              </div>

              {renderBusinessTable(
                businesses.slice(0, 5)
              )}

            </section>


            {/* NEW JOBS QUICK ACCESS */}

            <section className="up-section">

              <div className="up-section-heading">

                <div>

                  <h2>Jobs & Employment</h2>

                  <p>
                    Manage employer profiles, listing drafts
                    and recruitment records.
                  </p>

                </div>

                <button
                  type="button"
                  className="up-primary"
                  onClick={() => changeTab("jobs")}
                >
                  Manage Jobs →
                </button>

              </div>

            </section>

          </>

        )}


        {/* ==================================
                  MY BUSINESSES
        ================================== */}

        {activeTab === "businesses" && (

          <section className="up-section">

            <div className="up-section-heading">

              <div>
                <h2>My Businesses</h2>
                <p>View and manage your business listings.</p>
              </div>

              <button
                type="button"
                className="up-primary"
                onClick={() => changeTab("add")}
              >
                + Add Business
              </button>

            </div>


            {/* SEARCH AND FILTERS */}

            <div className="bp-filters">

              <input
                type="search"
                placeholder="Search businesses..."
                aria-label="Search businesses"
                value={search}
                onChange={(event) =>
                  setSearch(event.target.value)
                }
              />

              <select
                value={filter}
                aria-label="Filter approval status"
                onChange={(event) =>
                  setFilter(event.target.value)
                }
              >

                <option value="all">
                  All Statuses
                </option>

                <option value="pending">
                  Pending
                </option>

                <option value="approved">
                  Approved
                </option>

                <option value="rejected">
                  Rejected
                </option>

              </select>

              <button
                type="button"
                className="up-secondary"
                onClick={refreshBusinesses}
                disabled={loading}
              >
                Refresh
              </button>

            </div>

            {renderBusinessTable(filteredBusinesses)}

          </section>

        )}


        {/* ==================================
                ADD / EDIT BUSINESS
        ================================== */}

        {activeTab === "add" && (

          <section className="up-section">

            <div className="up-section-heading">

              <div>

                <h2>
                  {editing
                    ? "Edit Business"
                    : "Add New Business"}
                </h2>

                <p>
                  Complete your business information
                  and submit it for administrator review.
                </p>

              </div>

            </div>


            <form
              key={editing?.id || "new"}
              className="up-profile-form"
              onSubmit={handleSubmit}
            >


              {/* BUSINESS NAME */}

              <div className="up-form-field">

                <label htmlFor="bp-name">
                  Business Name *
                </label>

                <input
                  id="bp-name"
                  name="business_name"
                  placeholder="Enter business name"
                  defaultValue={editing?.business_name || ""}
                  maxLength={200}
                  required
                />

              </div>


              {/* CATEGORY */}

              <div className="up-form-field">

                <label htmlFor="bp-category">
                  Category *
                </label>

                <select
                  id="bp-category"
                  name="category"
                  defaultValue={editing?.category || ""}
                  required
                >

                  <option value="">
                    Select Category
                  </option>

                  {categories.map((category) => (

                    <option
                      key={category}
                      value={category}
                    >
                      {category}
                    </option>

                  ))}

                </select>

              </div>


              {/* DISTRICT */}

              <div className="up-form-field">

                <label htmlFor="bp-district">
                  District *
                </label>

                <select
                  id="bp-district"
                  name="district"

                  defaultValue={
                    editing?.district ||
                    user.district ||
                    ""
                  }

                  required
                >

                  <option value="">
                    Select District
                  </option>

                  {areas.map(d => <option key={d} value={d}>{d}</option>)}

                </select>

              </div>


              {/* TOWN / CITY */}

              <div className="up-form-field">

                <label htmlFor="bp-town">
                  Town / City *
                </label>

                <input
                  id="bp-town"
                  name="town"
                  placeholder="Enter town or city"
                  defaultValue={editing?.town || ""}
                  maxLength={100}
                  required
                />

              </div>


              {/* PINCODE */}

              <div className="up-form-field">

                <label htmlFor="bp-pincode">
                  Pincode *
                </label>

                <input
                  id="bp-pincode"
                  name="pincode"
                  inputMode="numeric"
                  placeholder="6-digit pincode"
                  pattern="[1-9][0-9]{5}"
                  maxLength={6}
                  defaultValue={editing?.pincode || ""}
                  required
                />

              </div>


              {/* BUSINESS MOBILE NUMBER */}

              <div className="up-form-field">

                <label htmlFor="bp-phone">
                  Business Mobile Number *
                </label>

                <input
                  id="bp-phone"
                  name="phone"
                  type="tel"
                  pattern="[6-9][0-9]{9}"
                  maxLength={10}
                  placeholder="10-digit business number"
                  defaultValue={editing?.phone || ""}
                  required
                />

              </div>


              {/* BUSINESS EMAIL */}

              <div className="up-form-field bp-full">

                <label htmlFor="bp-email">
                  Business Email
                </label>

                <input
                  id="bp-email"
                  name="email"
                  type="email"
                  placeholder="Business email address"
                  defaultValue={editing?.email || ""}
                />

              </div>


              {/* OPENING TIME */}

              <div className="up-form-field">

                <label htmlFor="bp-opening">
                  Opening Time
                </label>

                <input
                  id="bp-opening"
                  name="opening_time"
                  type="time"

                  defaultValue={
                    editing?.opening_time?.slice(0, 5) || ""
                  }
                />

              </div>


              {/* CLOSING TIME */}

              <div className="up-form-field">

                <label htmlFor="bp-closing">
                  Closing Time
                </label>

                <input
                  id="bp-closing"
                  name="closing_time"
                  type="time"

                  defaultValue={
                    editing?.closing_time?.slice(0, 5) || ""
                  }
                />

              </div>


              <BusinessContactSettings
                business={editing}
              />

              {/* BUSINESS ADDRESS */}

              <div className="up-form-field bp-full">

                <label htmlFor="bp-address">
                  Business Address *
                </label>

                <textarea
                  id="bp-address"
                  name="address"
                  rows={3}
                  maxLength={500}
                  defaultValue={editing?.address || ""}
                  placeholder="Enter complete business address"
                  required
                />

              </div>


              {/* BUSINESS DESCRIPTION */}

              <div className="up-form-field bp-full">

                <label htmlFor="bp-description">
                  Business Description *
                </label>

                <textarea
                  id="bp-description"
                  name="description"
                  rows={5}
                  maxLength={2000}
                  defaultValue={editing?.description || ""}
                  placeholder="Describe your products and services"
                  required
                />

              </div>


              {/* APPROVAL NOTICE */}

              <div className="bp-approval-notice bp-full">

                <strong>
                  Administrator Approval
                </strong>

                <p>
                  New and edited businesses require approval
                  before they are eligible for the public directory.
                </p>

              </div>


              {/* FORM ACTIONS */}

              <div className="up-form-actions bp-form-buttons">

                <button
                  className="up-primary"
                  type="submit"
                  disabled={saving}
                >

                  {saving
                    ? "Submitting..."
                    : editing
                      ? "Save Changes"
                      : "Submit Business"}

                </button>

                <button
                  className="up-secondary"
                  type="button"
                  disabled={saving}
                  onClick={() => changeTab("businesses")}
                >
                  Cancel
                </button>

              </div>

            </form>

          </section>

        )}


        {/* ==================================
                  APPROVAL STATUS
        ================================== */}

        {activeTab === "approval" && (

          <section className="up-section">

            <div className="up-section-heading">

              <div>
                <h2>Business Approval Status</h2>
                <p>Track your submitted business listings.</p>
              </div>

              <button
                type="button"
                className="up-secondary"
                onClick={refreshBusinesses}
                disabled={loading}
              >
                Refresh Status
              </button>

            </div>


            {!loaded || loading ? (

              <p>

                {loading
                  ? "Loading approval status..."
                  : "Unable to load approval status."}

              </p>

            ) : businesses.length === 0 ? (

              <div className="up-empty">

                <div>◷</div>

                <h2>No submissions yet</h2>

                <p>Add your first business to get started.</p>

              </div>

            ) : (

              <div className="bp-approval-grid">

                {businesses.map((item) => (

                  <article
                    className="bp-approval-card"
                    key={item.id}
                  >

                    <BusinessStatus status={item.status} />

                    <h3>{item.business_name}</h3>

                    <p>
                      {item.category} · {item.district}
                    </p>

                    <p>

                      {item.status === "pending"
                        ? "Waiting for administrator review."
                        : item.status === "approved"
                          ? "Your listing has been approved."
                          : "Your listing requires changes."}

                    </p>


                    {item.review_note && (

                      <div className="bp-review-note">

                        <strong>Review Note</strong>

                        <p>{item.review_note}</p>

                      </div>

                    )}


                    {item.status === "rejected" && (

                      <button
                        type="button"
                        className="up-secondary"
                        onClick={() => editBusiness(item)}
                      >
                        Edit and Resubmit
                      </button>

                    )}

                  </article>

                ))}

              </div>

            )}

          </section>

        )}


        {/* ==================================
                 CUSTOMER REVIEWS
        ================================== */}

        {activeTab === "reviews" && (

          <OwnerReviews
            businesses={businesses}
          />

        )}


        {/* ==================================
                 SHOPPING & RETAIL
        ================================== */}

        {activeTab === "shopping" && (

          <OwnerShopping

            onBusinessChanged={() =>
              setRevision((value) => value + 1)
            }

          />

        )}


        {/* ==================================
               JOBS & EMPLOYMENT
               STEP 23.19 - NEW
        ================================== */}

        {activeTab === "jobs" && (

          <EmployerJobs />

        )}


        {/* ==================================
                     MY PROFILE
        ================================== */}

        {activeTab === "profile" && (

          <section className="up-section">

            <div className="up-profile-header">

              <div className="up-avatar up-avatar-large">
                {initial}
              </div>

              <div>

                <h2>{user.name}</h2>

                <p>{user.email}</p>

                <span className="up-tag">
                  Business Owner
                </span>

              </div>

            </div>


            <div className="up-profile-form">

              {[
                ["Full Name", user.name],

                ["Email", user.email],

                ["Mobile Number", user.phone],

                ["District", user.district],

                ["Business Name", user.business_name],

                [
                  "Verification",
                  user.is_verified
                    ? "Verified"
                    : "Not Verified",
                ],

              ].map(([label, value]) => (

                <div
                  className="up-form-field"
                  key={label}
                >

                  <label>{label}</label>

                  <input
                    value={value || "Not provided"}
                    aria-label={label}
                    readOnly
                  />

                </div>

              ))}

            </div>

          </section>

        )}


        {/* ==================================
                      SETTINGS
        ================================== */}

        {activeTab === "settings" && (

          <section className="up-section">

            <h2>Business Account Settings</h2>


            {/* ACCOUNT INFORMATION */}

            <div className="up-setting-row">

              <div>
                <h3>Account Information</h3>
                <p>View your registered profile details.</p>
              </div>

              <button
                type="button"
                className="up-secondary"
                onClick={() => changeTab("profile")}
              >
                View Profile
              </button>

            </div>


            {/* BUSINESS MANAGEMENT */}

            <div className="up-setting-row">

              <div>
                <h3>Business Management</h3>
                <p>Manage all your business listings.</p>
              </div>

              <button
                type="button"
                className="up-secondary"
                onClick={() => changeTab("businesses")}
              >
                Manage
              </button>

            </div>


            {/* CUSTOMER REVIEW MANAGEMENT */}

            <div className="up-setting-row">

              <div>

                <h3>Customer Reviews</h3>

                <p>
                  Manage customer feedback and
                  business owner responses.
                </p>

              </div>

              <button
                type="button"
                className="up-secondary"
                onClick={() => changeTab("reviews")}
              >
                Manage Reviews
              </button>

            </div>


            {/* SHOPPING MANAGEMENT */}

            <div className="up-setting-row">

              <div>

                <h3>Shopping & Retail</h3>

                <p>
                  Manage your shop profiles and product listings.
                </p>

              </div>

              <button
                type="button"
                className="up-secondary"
                onClick={() => changeTab("shopping")}
              >
                Manage Shopping
              </button>

            </div>


            {/* NEW JOBS MANAGEMENT */}

            <div className="up-setting-row">

              <div>

                <h3>Jobs & Employment</h3>

                <p>
                  Manage employer profiles,
                  vacancy listings and recruitment records.
                </p>

              </div>

              <button
                type="button"
                className="up-secondary"
                onClick={() => changeTab("jobs")}
              >
                Manage Jobs
              </button>

            </div>


            {/* SESSION AND SECURITY */}

            <div className="up-setting-row">

              <div>
                <h3>Session and Security</h3>
                <p>Sign out of your current session.</p>
              </div>

              <button
                type="button"
                className="up-danger"
                onClick={handleLogout}
                disabled={signingOut}
              >
                {signingOut ? "Signing out..." : "Logout"}
              </button>

            </div>

          </section>

        )}

      </section>

    </main>

  );

}
