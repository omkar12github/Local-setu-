import AdminShopping from "../components/shopping/AdminShopping.jsx";
import { useState, useEffect } from "react";

import {
  Link,
  useNavigate,
  useSearchParams,
} from "react-router-dom";

import AdminReviews from "../components/reviews/AdminReviews.jsx";
import BusinessImagePanel from "../components/BusinessImagePanel.jsx";
import AccountManagement from "./admin/AccountManagement.jsx";

import { useAuth } from "../context/AuthContext";
import { getAuthError } from "../services/authHelpers";
import adminApi from "../services/adminApi";

import "../styles/userDashboard.css";
import "../styles/businessDashboard.css";
import "../styles/adminDashboard.css";

// ==========================================
// ADMIN MENU
// ==========================================

const menu = [
  { id: "shopping", icon: "???", label: "Shopping & Retail" },

  { id: "overview", icon: "▦", label: "Overview" },
  { id: "users", icon: "👥", label: "All Users" },
  { id: "accounts", icon: "🛡️", label: "Account Management" },
  { id: "businesses", icon: "🏪", label: "All Businesses" },
  { id: "pending", icon: "◷", label: "Pending Approvals" },
  { id: "approved", icon: "✓", label: "Approved" },
  { id: "rejected", icon: "×", label: "Rejected" },
  { id: "reviews", icon: "★", label: "Ratings & Reviews" },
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

  // ==========================================
  // FETCH ADMIN DATA
  // ==========================================

  useEffect(() => {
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
  }, [revision, user?.id]);

  // ==========================================
  // DASHBOARD STATISTICS
  // ==========================================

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

  // ==========================================
  // SEARCH AND FILTERS
  // ==========================================

  const query = search.trim().toLowerCase();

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
      (district === "all" || item.district === district)
    );
  });

  const filteredBusinesses = businesses.filter((item) => {
    const matchesSearch = [
      item.business_name,
      item.owner_name,
      item.category,
      item.town,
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
      (district === "all" || item.district === district) &&
      (statusFilter === "all" || item.status === statusFilter)
    );
  });

  // ==========================================
  // NAVIGATION AND REFRESH
  // ==========================================

  function changeTab(tab) {
    if (saving) return;

    if (activeTab === "accounts" && tab !== "accounts") {
      setRevision((value) => value + 1);
    }

    setSearch("");
    setDistrict("all");
    setRole("all");
    setSelected(null);
    setMessage("");
    setError("");

    setParams({ tab });

    window.scrollTo(0, 0);
  }

  function refreshData() {
    setSelected(null);
    setError("");
    setRevision((value) => value + 1);
  }

  function openReview(business) {
    setImagesReady(false);
    setSelected(business);
    setReviewNote("");
    setMessage("");
    setError("");
  }

  // ==========================================
  // APPROVE OR REJECT BUSINESS
  // ==========================================

  async function reviewBusiness(nextStatus) {
    if (!selected || saving) return;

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
        nextStatus === "approved" ? "Approve" : "Reject"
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
      setMessage(response.message);
    } catch (err) {
      setError(getAuthError(err));
    } finally {
      setSaving(false);
    }
  }

  // ==========================================
  // LOGOUT
  // ==========================================

  async function handleLogout() {
    setSigningOut(true);

    await logout();

    navigate("/login", {
      replace: true,
    });
  }

  if (!user) return null;

  // ==========================================
  // REUSABLE BUSINESS TABLE
  // ==========================================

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

  // ==========================================
  // DASHBOARD LAYOUT
  // ==========================================

  return (
    <main className="up-layout ap-layout">

      {/* PERSISTENT SIDEBAR */}

      <aside className="up-sidebar">
        <div className="up-brand">
          <h2>LocalSetu</h2>

          <span>ADMIN PORTAL</span>
        </div>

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

        <nav className="up-menu">
          {menu.map((item) => (
            <button
              key={item.id}
              type="button"
              disabled={saving}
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

          <Link to="/" className="up-menu-item">
            <span>⌂</span>

            Website Home
          </Link>
        </nav>

        <button
          className="up-sidebar-logout"
          type="button"
          onClick={handleLogout}
          disabled={signingOut || saving}
        >
          {signingOut ? "Signing out..." : "↪ Logout"}
        </button>
      </aside>

      {/* ======================================
                  MAIN CONTENT
      ====================================== */}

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

          {/* REVIEWS HAS ITS OWN REFRESH BUTTON */}

          {activeTab !== "reviews" && activeTab !== "shopping" && (
            <button
              className="up-secondary"
              type="button"
              onClick={refreshData}
              disabled={loading || saving}
            >
              {loading ? "Loading..." : "↻ Refresh"}
            </button>
          )}
        </div>

        {/* SUCCESS NOTIFICATION */}

        {activeTab !== "reviews" && activeTab !== "shopping" && message && (
          <div className="up-success" role="status">
            {message}
          </div>
        )}

        {/* ERROR NOTIFICATION */}

        {activeTab !== "reviews" && activeTab !== "shopping" && error && (
          <div className="up-error" role="alert">
            {error}
          </div>
        )}

        {/* ======================================
               RATINGS AND REVIEWS
                    STEP 21.19
        ====================================== */}

        {activeTab === "shopping" ? (

          <AdminShopping key={user.id} />

        ) : activeTab === "reviews" ? (

          <AdminReviews />

        ) : loading ? (

          <section className="up-section">
            Loading administrator records...
          </section>

        ) : !loaded ? (

          <section className="up-section">
            <h2>Unable to load administrator data</h2>

            <p>
              Check the backend and your admin permissions.
            </p>

            <button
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
              <>
                <section className="up-welcome">
                  <span>
                    LOCALSETU ADMINISTRATION
                  </span>

                  <h1>Welcome, {user.name}!</h1>

                  <p>
                    Manage users, monitor platform activity
                    and review local business submissions.
                  </p>

                  <button
                    className="bp-gold-button"
                    onClick={() => changeTab("pending")}
                  >
                    Review Pending Businesses →
                  </button>
                </section>

                {/* DASHBOARD STATISTICS */}

                <div className="up-stats ap-stats">
                  {[
                    [
                      "👥",
                      "Total Users",
                      stats.users,
                      "users",
                    ],
                    [
                      "👤",
                      "Individual Users",
                      stats.individual,
                      "users",
                    ],
                    [
                      "🏪",
                      "Business Owners",
                      stats.owners,
                      "users",
                    ],
                    [
                      "▦",
                      "Total Businesses",
                      stats.businesses,
                      "businesses",
                    ],
                    [
                      "◷",
                      "Pending Approvals",
                      stats.pending,
                      "pending",
                    ],
                    [
                      "✓",
                      "Approved",
                      stats.approved,
                      "approved",
                    ],
                    [
                      "×",
                      "Rejected",
                      stats.rejected,
                      "rejected",
                    ],
                    [
                      "📍",
                      "Supported Districts",
                      2,
                      "reports",
                    ],
                  ].map(([icon, label, value, tab]) => (
                    <button
                      type="button"
                      className="up-stat-card ap-stat-button"
                      key={label}
                      onClick={() => changeTab(tab)}
                    >
                      <div className="up-stat-icon">
                        {icon}
                      </div>

                      <p>{label}</p>

                      <h2>{value}</h2>

                      <small>View details →</small>
                    </button>
                  ))}
                </div>

                {/* PENDING BUSINESS APPROVALS */}

                <section className="up-section">
                  <div className="up-section-heading">
                    <div>
                      <h2>Pending Business Approvals</h2>

                      <p>
                        Review newly submitted businesses.
                      </p>
                    </div>

                    <button
                      className="up-secondary"
                      onClick={() => changeTab("pending")}
                    >
                      View All
                    </button>
                  </div>

                  {businessTable(
                    businesses
                      .filter(
                        (item) => item.status === "pending"
                      )
                      .slice(0, 5)
                  )}
                </section>
              </>
            )}

            {/* ==================================
                  ACCOUNT MANAGEMENT
            ================================== */}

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
                    <option value="all">All Roles</option>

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

                    <option value="Palamu">
                      Palamu
                    </option>

                    <option value="Garhwa">
                      Garhwa
                    </option>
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
                    placeholder="Search businesses..."
                    aria-label="Search businesses"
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

                    <option value="Palamu">
                      Palamu
                    </option>

                    <option value="Garhwa">
                      Garhwa
                    </option>
                  </select>
                </div>

                {businessTable(filteredBusinesses)}
              </section>
            )}

            {/* ==================================
                        DISTRICT REPORTS
            ================================== */}

            {activeTab === "reports" && (
              <section className="up-section">
                <div className="up-section-heading">
                  <div>
                    <h2>District Reports</h2>

                    <p>
                      Current statistics from PostgreSQL.
                    </p>
                  </div>
                </div>

                <div className="bp-table-wrap">
                  <table className="bp-table">
                    <thead>
                      <tr>
                        <th>District</th>
                        <th>Users</th>
                        <th>Businesses</th>
                        <th>Pending</th>
                        <th>Approved</th>
                        <th>Rejected</th>
                      </tr>
                    </thead>

                    <tbody>
                      {["Palamu", "Garhwa"].map((name) => {
                        const records = businesses.filter(
                          (item) => item.district === name
                        );

                        return (
                          <tr key={name}>
                            <td>
                              <strong>{name}</strong>
                            </td>

                            <td>
                              {users.filter(
                                (item) =>
                                  item.district === name
                              ).length}
                            </td>

                            <td>{records.length}</td>

                            {[
                              "pending",
                              "approved",
                              "rejected",
                            ].map((status) => (
                              <td key={status}>
                                {records.filter(
                                  (item) =>
                                    item.status === status
                                ).length}
                              </td>
                            ))}
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </section>
            )}

            {/* ==================================
                         SETTINGS
            ================================== */}

            {activeTab === "settings" && (
              <section className="up-section">
                <h2>Administrator Settings</h2>

                <div className="up-setting-row">
                  <div>
                    <h3>Account Name</h3>

                    <p>{user.name}</p>
                  </div>
                </div>

                <div className="up-setting-row">
                  <div>
                    <h3>Email Address</h3>

                    <p>{user.email}</p>
                  </div>
                </div>

                <div className="up-setting-row">
                  <div>
                    <h3>Account Role</h3>

                    <p>Administrator</p>
                  </div>
                </div>

                <div className="up-setting-row">
                  <div>
                    <h3>Session and Security</h3>

                    <p>
                      Sign out of this administrator session.
                    </p>
                  </div>

                  <button
                    className="up-danger"
                    onClick={handleLogout}
                    disabled={signingOut}
                  >
                    Logout
                  </button>
                </div>
              </section>
            )}
          </>
        )}
      </section>

      {/* ======================================
                BUSINESS REVIEW PANEL
      ====================================== */}

      {selected && (
        <div className="ap-review-overlay">
          <section
            className="ap-review-panel"
            role="dialog"
            aria-modal="true"
            aria-labelledby="ap-review-title"
          >
            <div className="up-section-heading">
              <div>
                <h2 id="ap-review-title">
                  Review Business
                </h2>

                <p>{selected.business_name}</p>
              </div>

              <button
                className="up-secondary"
                disabled={saving}
                onClick={() => setSelected(null)}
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