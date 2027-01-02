import AdminRegistrationPrice from "../components/pricing/AdminRegistrationPrice.jsx";
import AdminCampaigns from "../components/AdminCampaigns.jsx";
import AdminBusinessCategories from "../components/AdminBusinessCategories.jsx";
import { AdminOverview, DistrictReports } from "./admin/AdminOverview.jsx";
import AdminDistricts from "../components/AdminDistricts.jsx";
import {districts as areas} from "../state/districts.js";
import { useState, useEffect, lazy, Suspense } from "react";

import {
  Link,
  useNavigate,
  useSearchParams,
} from "react-router-dom";


// ==========================================
// ADMIN COMPONENTS
// ==========================================

import AdminShopping from "../components/shopping/AdminShopping.jsx";
import AdminReviews from "../components/reviews/AdminReviews.jsx";
import AdminJobs from "../components/jobs/AdminJobs.jsx";
import BusinessImagePanel from "../components/BusinessImagePanel.jsx";
import AccountManagement from "./admin/AccountManagement.jsx";


// ==========================================
// AUTHENTICATION AND API
// ==========================================

import { useAuth } from "../context/AuthContext";
import { getAuthError } from "../services/authHelpers";
import adminApi from "../services/adminApi";


// ==========================================
// STYLES
// ==========================================

import "../styles/userDashboard.css";
import "../styles/businessDashboard.css";
import "../styles/adminDashboard.css";


// ==========================================
// ADMIN SIDEBAR MENU
// ==========================================

const AdminFestivalOffers = lazy(
  () => import("../components/pricing/AdminFestivalOffers.jsx")
);

const AdminPricing = lazy(
  () => import("../components/pricing/AdminPricing.jsx")
);

const menu = [
  { id: "overview", icon: "▦", label: "Overview" },
  { id: "users", icon: "👥", label: "All Users" },
  { id: "accounts", icon: "🛡️", label: "Account Management" },
  { id: "businesses", icon: "🏪", label: "All Businesses" },
  { id: "pending", icon: "◷", label: "Pending Approvals" },
  { id: "approved", icon: "✓", label: "Approved" },
  { id: "rejected", icon: "×", label: "Rejected" },
  { id: "reviews", icon: "★", label: "Ratings & Reviews" },
  { id: "districts", icon: "\uD83D\uDCCD", label: "District Management" },
  { id: "pricing", icon: "\u20B9", label: "Business Plans" },
  { id: "festival-offers", icon: "\uD83C\uDF81", label: "Festival Offers" },
  { id: "campaigns", icon: "\uD83C\uDF89", label: "Festival & Announcements" },
  { id: "categories", icon: "\u2637", label: "Category Management" },
  { id: "shopping", icon: "🛒", label: "Shopping & Retail" },
  { id: "jobs", icon: "💼", label: "Jobs & Employment" },
  { id: "reports", icon: "📊", label: "Reports" },
  { id: "settings", icon: "⚙", label: "Settings" },
];


// ==========================================
// ADMIN DASHBOARD
// ==========================================

export default function AdminDashboard() {

  const { user, logout } = useAuth();

  const navigate = useNavigate();

  const [params, setParams] = useSearchParams();

  const currentTab = params.get("tab");

  const activeTab = menu.some(
    (item) => item.id === currentTab
  )
    ? currentTab
    : "overview";


  // ========================================
  // INDEPENDENT WORKSPACES
  // ========================================

  const independentWorkspace = [
    "festival-offers",
    "pricing",
    "campaigns",
    "categories",
    "districts",
    "reviews",
    "shopping",
    "jobs",
  ].includes(activeTab);


  // ========================================
  // DASHBOARD STATE
  // ========================================

  const [users, setUsers] = useState([]);
  const [businesses, setBusinesses] = useState([]);

  const [loading, setLoading] = useState(true);
  const [loaded, setLoaded] = useState(false);
  const [revision, setRevision] = useState(0);

  const [search, setSearch] = useState("");
  const [district, setDistrict] = useState("all");
  const [role, setRole] = useState("all");

  const [selected, setSelected] = useState(null);
  const [reviewNote, setReviewNote] = useState("");

  const [saving, setSaving] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const [imagesReady, setImagesReady] = useState(false);


  // ========================================
  // FETCH ADMIN DATA
  // ========================================

  useEffect(() => {

    if (!user || user.role !== "admin") {
      return;
    }

    let active = true;

    setLoading(true);

    Promise.all([
      adminApi.getUsers(),
      adminApi.getBusinesses(),
    ])

      .then(([userData, businessData]) => {

        if (active) {
          setUsers(userData);
          setBusinesses(businessData);
          setLoaded(true);
        }

      })

      .catch((err) => {

        if (active) {
          setError(getAuthError(err));
          setLoaded(false);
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

  }, [revision, user?.id, user?.role]);


  // ========================================
  // DASHBOARD STATISTICS
  // ========================================

  const stats = {

    users: users.length,

    individual: users.filter(
      (item) => item.role === "user"
    ).length,

    owners: users.filter(
      (item) => item.role === "business"
    ).length,

    businesses: businesses.length,

    pending: businesses.filter(
      (item) => item.status === "pending"
    ).length,

    approved: businesses.filter(
      (item) => item.status === "approved"
    ).length,

    rejected: businesses.filter(
      (item) => item.status === "rejected"
    ).length,

  };


  // ========================================
  // SEARCH AND FILTERS
  // ========================================

  const query = search.trim().toLowerCase();


  const matchesDistrict = item => district === "all" ||
    (district === "Unassigned" ? !areas.includes(item.district) : item.district === district);

  const filteredUsers = users.filter((item) => {

    const matchesSearch = [
      item.name,
      item.email,
      item.district,
    ]
      .join(" ")
      .toLowerCase()
      .includes(query);

    return (
      matchesSearch &&
      (role === "all" || item.role === role) &&
      matchesDistrict(item)
    );

  });


  const filteredBusinesses = businesses.filter((item) => {

    const matchesSearch = [
      item.business_name,
      item.owner_name,
      item.category,
      item.town,
      item.registration_pricing?.plan_name,
      item.registration_pricing?.offer?.festival,
      item.registration_pricing?.offer?.headline,
    ]
      .join(" ")
      .toLowerCase()
      .includes(query);

    const statusFilter = [
      "pending",
      "approved",
      "rejected",
    ].includes(activeTab)
      ? activeTab
      : "all";

    return (
      matchesSearch &&
      matchesDistrict(item) &&
      (statusFilter === "all" || item.status === statusFilter)
    );

  });


  // ========================================
  // NAVIGATION AND REFRESH
  // ========================================

  function changeTab(tab, nextDistrict = "all", nextRole = "all") {

    if (saving || signingOut) return;

    if (!menu.some((item) => item.id === tab)) {
      return;
    }

    if (
      ["accounts", "shopping", "jobs", "districts", "categories", "campaigns", "pricing", "festival-offers"].includes(activeTab) &&
      tab !== activeTab
    ) {
      setRevision((value) => value + 1);
    }

    setSearch("");
    setDistrict(nextDistrict);
    setRole(nextRole);

    setSelected(null);
    setReviewNote("");
    setImagesReady(false);

    setMessage("");
    setError("");

    setParams({ tab });

    window.scrollTo(0, 0);

  }


  function refreshData() {

    if (saving) return;

    setSelected(null);
    setReviewNote("");
    setImagesReady(false);

    setError("");
    setMessage("");

    setRevision((value) => value + 1);

  }


  function openReview(business) {

    if (saving) return;

    setImagesReady(false);

    setSelected(business);

    setReviewNote("");
    setMessage("");
    setError("");

  }


  // ========================================
  // APPROVE OR REJECT BUSINESS
  // ========================================

  async function reviewBusiness(nextStatus) {

    if (!selected || saving) return;

    if (!["approved", "rejected"].includes(nextStatus)) {
      return;
    }

    if (nextStatus === "approved" && !imagesReady) {

      setError(
        "Load all business photographs before approving."
      );

      return;

    }

    if (
      nextStatus === "rejected" &&
      !reviewNote.trim()
    ) {

      setError("Please enter a rejection reason.");

      return;

    }

    const confirmed = window.confirm(
      `${
        nextStatus === "approved"
          ? "Approve"
          : "Reject"
      } "${selected.business_name}"?`
    );

    if (!confirmed) return;

    setSaving(true);
    setError("");
    setMessage("");

    try {

      const response = await adminApi.reviewBusiness(
        selected,
        nextStatus,
        reviewNote.trim()
      );

      setBusinesses((previous) =>
        previous.map((item) =>
          item.id === response.business.id
            ? response.business
            : item
        )
      );

      setSelected(null);
      setReviewNote("");
      setImagesReady(false);

      setMessage(
        response.message || "Business review saved."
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

    if (signingOut || saving) return;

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


  // ========================================
  // ADMIN ACCESS CHECK
  // ========================================

  if (!user || user.role !== "admin") {
    return null;
  }


  // ========================================
  // REUSABLE BUSINESS TABLE
  // ========================================

  function businessTable(items) {

    if (!items.length) {

      return (
        <div className="up-empty">

          <div>🏪</div>

          <h2>No businesses found</h2>

          <p>No records match this selection.</p>

        </div>
      );

    }


    return (

      <div className="bp-table-wrap">

        <table className="bp-table">

          <thead>
            <tr>
              <th>Business</th>
              <th>Owner</th>
              <th>District</th>
              <th>Status</th>
              <th>Action</th>
            </tr>
          </thead>

          <tbody>

            {items.map((item) => (

              <tr key={item.id}>

                <td>
                  <strong>{item.business_name}</strong>
                  <small>{item.category}</small>

                  {item.registration_pricing && (
                    <small className="arp-label">

                      {item.registration_pricing.plan_name}

                      {item.registration_pricing.offer &&
                        " / " +
                        item.registration_pricing.offer.percentage +
                        "% off"}

                    </small>
                  )}
                </td>

                <td>{item.owner_name}</td>

                <td>{item.district}</td>

                <td>
                  <span
                    className={`bp-status bp-${item.status}`}
                  >
                    {item.status}
                  </span>
                </td>

                <td>

                  <button
                    type="button"
                    className="bp-edit-button"
                    disabled={saving}
                    onClick={() => openReview(item)}
                  >
                    Review
                  </button>

                </td>

              </tr>

            ))}

          </tbody>

        </table>

      </div>

    );

  }


  // ========================================
  // MAIN DASHBOARD LAYOUT
  // ========================================

  return (

    <main className="up-layout ap-layout ao-layout">


      {/* ==================================
                  PERSISTENT SIDEBAR
      ================================== */}

      <aside className="up-sidebar">

        <div className="up-brand">

          <h2>LocalSetu</h2>

          <span>ADMIN PORTAL</span>

        </div>


        {/* ADMIN PROFILE */}

        <div className="up-sidebar-profile">

          <div className="up-avatar">A</div>

          <div>

            <strong>{user.name}</strong>

            <small>Administrator</small>

          </div>

        </div>


        <div className="up-menu-title">

          ADMIN WORKSPACE

        </div>


        {/* SIDEBAR MENU */}

        <nav className="up-menu">

          {menu.map((item) => (

            <button

              key={item.id}

              type="button"

              disabled={saving || signingOut}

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

              {item.id === "pending" && loaded && (

                <small className="up-menu-count">
                  {stats.pending}
                </small>

              )}

            </button>

          ))}


          <Link to="/admin/properties" className="up-menu-item">Property moderation</Link>
          <Link to="/support?view=inbox" className="up-menu-item">Support desk</Link>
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

          className="up-sidebar-logout"

          type="button"

          onClick={handleLogout}

          disabled={signingOut || saving}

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

              Administration / LocalSetu

            </span>

            <h2>

              {menu.find(
                (item) => item.id === activeTab
              )?.label}

            </h2>

          </div>


          {/* GLOBAL REFRESH */}

          {!independentWorkspace && (

            <button

              className="up-secondary"

              type="button"

              onClick={refreshData}

              disabled={loading || saving}

            >

              {loading
                ? "Loading..."
                : "↻ Refresh"}

            </button>

          )}

        </div>


        {/* ==================================
                    NOTIFICATIONS
        ================================== */}

        {!independentWorkspace && message && (

          <div className="up-success" role="status">
            {message}
          </div>

        )}

        {!independentWorkspace && error && (

          <div className="up-error" role="alert">
            {error}
          </div>

        )}


        {/* ==================================
                  SHOPPING & RETAIL
        ================================== */}

        {activeTab === "festival-offers" ? (

          <Suspense fallback={
            <div className="up-section" role="status">
              Loading festival offers...
            </div>
          }>

            <AdminFestivalOffers key={user.id} />

          </Suspense>

        ) : activeTab === "pricing" ? (

          <Suspense fallback={
            <div className="up-section" role="status">
              Loading business plans...
            </div>
          }>
            <AdminPricing key={user.id} />
          </Suspense>

        ) : activeTab === "campaigns" ? (

          <AdminCampaigns key={user.id} />

        ) : activeTab === "categories" ? (

          <AdminBusinessCategories key={user.id} />

        ) : activeTab === "districts" ? (

          <AdminDistricts key={user.id} />

        ) : activeTab === "shopping" ? (

          <AdminShopping key={user.id} />


        /* ==================================
                   RATINGS & REVIEWS
        ================================== */

        ) : activeTab === "reviews" ? (

          <AdminReviews key={user.id} />


        /* ==================================
                  JOBS & EMPLOYMENT
                  STEP 23.21 - NEW
        ================================== */

        ) : activeTab === "jobs" ? (

          <AdminJobs key={user.id} />


        /* ==================================
                     LOADING STATE
        ================================== */

        ) : loading ? (

          <section className="up-section">

            Loading administrator records...

          </section>


        /* ==================================
                       ERROR STATE
        ================================== */

        ) : !loaded ? (

          <section className="up-section">

            <h2>Unable to load administrator data</h2>

            <p>
              Check the backend and your admin permissions.
            </p>

            <button

              type="button"

              className="up-secondary"

              onClick={refreshData}

            >

              Try Again

            </button>

          </section>

        ) : (

          <>


            {/* ==================================
                        OVERVIEW
            ================================== */}

            {activeTab === "overview" && (
              <AdminOverview users={users} businesses={businesses} stats={stats} go={changeTab}>
                {stats.pending > 0 && businessTable(
                  businesses.filter(item => item.status === "pending").slice(0, 5)
                )}
              </AdminOverview>
            )}

            {activeTab === "accounts" && (

              <AccountManagement />

            )}


            {/* ==================================
                         ALL USERS
            ================================== */}

            {activeTab === "users" && (

              <section className="up-section">

                <div className="up-section-heading">

                  <div>

                    <h2>Registered Users</h2>

                    <p>View all LocalSetu accounts.</p>

                  </div>

                </div>


                {/* USER FILTERS */}

                <div className="bp-filters">

                  <input

                    type="search"

                    placeholder="Search users..."

                    aria-label="Search users"

                    value={search}

                    onChange={(event) =>
                      setSearch(event.target.value)
                    }

                  />

                  <select

                    aria-label="Account role"

                    value={role}

                    onChange={(event) =>
                      setRole(event.target.value)
                    }

                  >

                    <option value="all">
                      All Roles
                    </option>

                    <option value="user">
                      Individual
                    </option>

                    <option value="business">
                      Business Owner
                    </option>

                    <option value="admin">
                      Admin
                    </option>

                  </select>


                  <select

                    aria-label="District"

                    value={district}

                    onChange={(event) =>
                      setDistrict(event.target.value)
                    }

                  >

                    <option value="all">
                      All Districts
                    </option>

                    <option value="Unassigned">Unassigned</option>
                    {areas.map(d => <option key={d} value={d}>{d}</option>)}

                  </select>

                </div>


                {/* USERS TABLE */}

                <div className="bp-table-wrap">

                  <table className="bp-table">

                    <thead>

                      <tr>
                        <th>Name / Email</th>
                        <th>Role</th>
                        <th>District</th>
                        <th>Account</th>
                        <th>Verification</th>
                      </tr>

                    </thead>

                    <tbody>

                      {filteredUsers.map((item) => (

                        <tr key={item.id}>

                          <td>

                            <strong>{item.name}</strong>

                            <small>{item.email}</small>

                          </td>

                          <td className="ap-capitalize">

                            {item.role}

                          </td>

                          <td>

                            {item.district || "—"}

                          </td>

                          <td>

                            <span

                              className={`bp-status bp-${
                                item.is_active
                                  ? "approved"
                                  : "rejected"
                              }`}

                            >

                              {item.is_active
                                ? "Active"
                                : "Inactive"}

                            </span>

                          </td>

                          <td>

                            {item.is_verified
                              ? "Verified"
                              : "Not verified"}

                          </td>

                        </tr>

                      ))}

                    </tbody>

                  </table>


                  {!filteredUsers.length && (

                    <div className="up-empty">

                      No matching users found.

                    </div>

                  )}

                </div>

              </section>

            )}


            {/* ==================================
                    BUSINESS MANAGEMENT
            ================================== */}

            {[

              "businesses",
              "pending",
              "approved",
              "rejected",

            ].includes(activeTab) && (

              <section className="up-section">

                <div className="up-section-heading">

                  <div>

                    <h2>

                      {menu.find(
                        (item) => item.id === activeTab
                      )?.label}

                    </h2>

                    <p>

                      {filteredBusinesses.length} matching records

                    </p>

                  </div>

                </div>


                {/* BUSINESS FILTERS */}

                <div className="bp-filters">

                  <input

                    type="search"

                    aria-label="Search businesses"

                    placeholder="Search businesses..."

                    value={search}

                    onChange={(event) =>
                      setSearch(event.target.value)
                    }

                  />


                  <select

                    aria-label="Filter district"

                    value={district}

                    onChange={(event) =>
                      setDistrict(event.target.value)
                    }

                  >

                    <option value="all">
                      All Districts
                    </option>

                    <option value="Unassigned">Unassigned</option>
                    {areas.map(d => <option key={d} value={d}>{d}</option>)}

                  </select>

                </div>

                {businessTable(filteredBusinesses)}

              </section>

            )}


            {/* ==================================
                       DISTRICT REPORTS
            ================================== */}

            {activeTab === "reports" && (
              <DistrictReports users={users} businesses={businesses} go={changeTab} />
            )}

            {activeTab === "settings" && (

              <section className="up-section">

                <h2>Administrator Settings</h2>
                <Link className="up-secondary" to="/support?view=settings">Edit public support contacts</Link>


                {/* ACCOUNT NAME */}

                <div className="up-setting-row">

                  <div>

                    <h3>Account Name</h3>

                    <p>{user.name}</p>

                  </div>

                </div>


                {/* EMAIL */}

                <div className="up-setting-row">

                  <div>

                    <h3>Email Address</h3>

                    <p>{user.email}</p>

                  </div>

                </div>


                {/* ACCOUNT ROLE */}

                <div className="up-setting-row">

                  <div>

                    <h3>Account Role</h3>

                    <p>Administrator</p>

                  </div>

                </div>


                {/* ACCOUNT MANAGEMENT */}

                <div className="up-setting-row">

                  <div>

                    <h3>Account Management</h3>

                    <p>

                      Review registered accounts and
                      account administration controls.

                    </p>

                  </div>

                  <button

                    type="button"

                    className="up-secondary"

                    onClick={() => changeTab("accounts")}

                  >

                    Manage Accounts

                  </button>

                </div>


                {/* SHOPPING SETTINGS */}

                <div className="up-setting-row">

                  <div>

                    <h3>Shopping & Retail</h3>

                    <p>

                      Manage retail directory information
                      and moderation decisions.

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


                {/* ==================================
                       JOBS SETTINGS
                       STEP 23.21 - NEW
                ================================== */}

                <div className="up-setting-row">

                  <div>

                    <h3>Jobs & Employment</h3>

                    <p>

                      Manage categories, employer monitoring,
                      job moderation and safety reports.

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


                {/* REVIEW MANAGEMENT */}

                <div className="up-setting-row">

                  <div>

                    <h3>Ratings & Reviews</h3>

                    <p>

                      Manage customer review moderation.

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


                {/* SESSION AND SECURITY */}

                <div className="up-setting-row">

                  <div>

                    <h3>Session and Security</h3>

                    <p>

                      Sign out of this administrator session.

                    </p>

                  </div>

                  <button

                    type="button"

                    className="up-danger"

                    onClick={handleLogout}

                    disabled={signingOut || saving}

                  >

                    {signingOut
                      ? "Signing out..."
                      : "Logout"}

                  </button>

                </div>

              </section>

            )}

          </>

        )}

      </section>


      {/* ==================================
                BUSINESS REVIEW PANEL
      ================================== */}

      {selected && !independentWorkspace && (

        <div className="ap-review-overlay">

          <section

            className="ap-review-panel"

            role="dialog"

            aria-modal="true"

            aria-labelledby="ap-review-title"

          >


            {/* REVIEW HEADER */}

            <div className="up-section-heading">

              <div>

                <h2 id="ap-review-title">

                  Review Business

                </h2>

                <p>{selected.business_name}</p>

              </div>

              <button

                type="button"

                className="up-secondary"

                disabled={saving}

                onClick={() => {

                  setSelected(null);
                  setImagesReady(false);
                  setReviewNote("");
                  setError("");

                }}

              >

                Close

              </button>

            </div>


            {/* BUSINESS APPROVAL STATUS */}

            <span

              className={`bp-status bp-${selected.status}`}

            >

              {selected.status}

            </span>


            {/* BUSINESS INFORMATION */}

            <div className="ap-detail-grid">

              {[

                ["Business Name", selected.business_name],

                ["Owner", selected.owner_name],

                ["Owner Email", selected.owner_email],

                ["Category", selected.category],

                ["District", selected.district],

                ["Town", selected.town],

                ["Pincode", selected.pincode],

                ["Business Phone", selected.phone],

                ["Business Email", selected.email],

                ["Opening Time", selected.opening_time],

                ["Closing Time", selected.closing_time],

                ["Address", selected.address],

              ].map(([label, value]) => (

                <div key={label}>

                  <small>{label}</small>

                  <strong>

                    {value || "Not provided"}

                  </strong>

                </div>

              ))}

            </div>


            <AdminRegistrationPrice
              business={selected}
            />

            {/* BUSINESS DESCRIPTION */}

            <div className="ap-description">

              <h3>Business Description</h3>

              <p>{selected.description}</p>

              {selected.review_note && (

                <>

                  <h3>Previous Review Note</h3>

                  <p>{selected.review_note}</p>

                </>

              )}

            </div>


            {/* REVIEW ERRORS */}

            {error && (

              <div className="up-error" role="alert">

                {error}

              </div>

            )}


            {/* PRIVATE BUSINESS IMAGE REVIEW */}

            <BusinessImagePanel

              key={selected.id}

              businessId={selected.id}

              readOnly={true}

              onReady={setImagesReady}

            />


            {/* IMAGE APPROVAL VALIDATION */}

            {!imagesReady &&
              selected.status !== "approved" && (

                <p className="bi-notice" role="status">

                  Approval is available after all image
                  previews load successfully. If loading
                  fails, use Refresh in the photograph panel.

                </p>

              )}


            {/* REJECTION REASON */}

            <div className="up-form-field">

              <label htmlFor="admin-review-note">

                Rejection Reason

              </label>

              <textarea

                id="admin-review-note"

                rows={4}

                maxLength={1000}

                value={reviewNote}

                disabled={saving}

                placeholder="Required when rejecting a business..."

                onChange={(event) =>
                  setReviewNote(event.target.value)
                }

              />

            </div>


            {/* APPROVAL ACTIONS */}

            <div className="ap-review-actions">

              <button

                type="button"

                className="up-primary"

                disabled={
                  saving ||
                  !imagesReady ||
                  selected.status === "approved"
                }

                onClick={() =>
                  reviewBusiness("approved")
                }

              >

                {saving
                  ? "Processing..."
                  : "✓ Approve Business"}

              </button>


              <button

                type="button"

                className="up-danger"

                disabled={saving}

                onClick={() =>
                  reviewBusiness("rejected")
                }

              >

                Reject Business

              </button>

            </div>

          </section>

        </div>

      )}

    </main>

  );

}
