import {districts as areas} from "../../state/districts.js";

import { useEffect, useState } from "react";

import accountApi from "../../services/accountApi.js";
import { getAuthError } from "../../services/authHelpers.js";

import "../../styles/accountManagement.css";


// ==========================================
// ACTION LABELS
// ==========================================

const actionLabels = {
  suspend: "Suspend Account",
  reactivate: "Reactivate Account",
  verify: "Mark Verified",
  unverify: "Remove Verification",
};

function formatDate(value) {
  return value
    ? new Date(value).toLocaleString("en-IN")
    : "—";
}


// ==========================================
// PAGINATION
// ==========================================

function Pagination({ page, data, onChange, disabled }) {
  return (
    <div className="am-pagination">

      <span>
        {data?.count ?? 0} records · Page {page}
      </span>

      <div>

        <button
          className="up-secondary"
          disabled={disabled || !data?.previous}
          onClick={() => onChange(page - 1)}
        >
          Previous
        </button>

        <button
          className="up-secondary"
          disabled={disabled || !data?.next}
          onClick={() => onChange(page + 1)}
        >
          Next
        </button>

      </div>

    </div>
  );
}


// ==========================================
// ACCOUNT MANAGEMENT
// ==========================================

export default function AccountManagement() {

  const [view, setView] = useState("accounts");

  const [stats, setStats] = useState(null);
  const [data, setData] = useState(null);

  const [search, setSearch] = useState("");
  const [role, setRole] = useState("all");
  const [district, setDistrict] = useState("all");
  const [status, setStatus] = useState("all");

  const [page, setPage] = useState(1);
  const [revision, setRevision] = useState(0);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [selected, setSelected] = useState(null);
  const [action, setAction] = useState("");
  const [reason, setReason] = useState("");
  const [confirmed, setConfirmed] = useState(false);

  const [message, setMessage] = useState("");
  const [error, setError] = useState("");


// ==========================================
// LOAD RECORDS
// ==========================================

  useEffect(() => {

    let active = true;

    setLoading(true);
    setError("");

    const request = view === "logs"
      ? accountApi.getLogs(page)
      : accountApi.getAccounts({
          page,
          search: search.trim(),
          role,
          district,
          status,
        });

    Promise.all([
      accountApi.getStats(),
      request,
    ])
      .then(([statistics, records]) => {

        if (active) {
          setStats(statistics);
          setData(records);
        }

      })
      .catch((err) => {

        if (active) {
          setData(null);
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

  }, [
    view,
    page,
    revision,
    search,
    role,
    district,
    status,
  ]);


// ==========================================
// NAVIGATION AND FILTERS
// ==========================================

  function changeView(nextView) {

    setView(nextView);
    setPage(1);
    setSelected(null);
    setMessage("");
    setError("");
  }

  function changeFilter(setter, value) {
    setter(value);
    setPage(1);
    setSelected(null);
  }

  function refresh() {
    setSelected(null);
    setError("");
    setRevision((value) => value + 1);
  }


// ==========================================
// SELECT ACCOUNT ACTION
// ==========================================

  function openAction(account, nextAction) {

    setSelected(account);
    setAction(nextAction);
    setReason("");
    setConfirmed(false);
    setError("");
    setMessage("");
  }


// ==========================================
// SUBMIT ACCOUNT ACTION
// ==========================================

  async function handleAction(event) {

    event.preventDefault();

    if (!selected || saving) return;

    if (reason.trim().length < 5) {
      setError("Enter a reason of at least five characters.");
      return;
    }

    if (action === "verify" && !confirmed) {
      setError("Confirm that the verification checks are complete.");
      return;
    }

    setSaving(true);
    setError("");
    setMessage("");

    try {

      const response = await accountApi.performAction(
        selected,
        action,
        reason.trim()
      );

      setMessage(response.message);

      setSelected(null);
      setReason("");
      setConfirmed(false);

      setPage(1);

      setRevision((value) => value + 1);

    } catch (err) {

      setError(getAuthError(err));

    } finally {

      setSaving(false);

    }
  }


// ==========================================
// MAIN INTERFACE
// ==========================================

  return (

    <div className="am-container">

      {message && (
        <div className="up-success" role="status">
          {message}
        </div>
      )}

      {error && (
        <div className="up-error" role="alert">
          {error}
        </div>
      )}


      {/* ACCOUNT STATISTICS */}

      <div className="up-stats">

        {[
          ["👥", "Managed Accounts", stats?.total],
          ["✓", "Active Accounts", stats?.active],
          ["×", "Suspended Accounts", stats?.suspended],
          ["🛡️", "Verified Accounts", stats?.verified],
        ].map(([icon, label, value]) => (

          <article className="up-stat-card" key={label}>

            <div className="up-stat-icon">{icon}</div>

            <p>{label}</p>

            <h2>{value ?? "—"}</h2>

          </article>

        ))}

      </div>


      {/* TABS */}

      <section className="up-section">

        <div className="am-tabs">

          <button
            type="button"
            className={view === "accounts"
              ? "am-tab active"
              : "am-tab"}
            disabled={saving}
            onClick={() => changeView("accounts")}
          >
            Manage Accounts
          </button>

          <button
            type="button"
            className={view === "logs"
              ? "am-tab active"
              : "am-tab"}
            disabled={saving}
            onClick={() => changeView("logs")}
          >
            Activity Logs
          </button>

          <button
            className="up-secondary"
            disabled={loading || saving}
            onClick={refresh}
          >
            Refresh
          </button>

        </div>


        {/* ACCOUNT FILTERS */}

        {view === "accounts" && (

          <div className="bp-filters">

            <input
              type="search"
              placeholder="Search name or email..."
              aria-label="Search accounts"
              value={search}
              disabled={saving}
              onChange={(e) =>
                changeFilter(setSearch, e.target.value)
              }
            />

            <select
              aria-label="Account role"
              value={role}
              disabled={saving}
              onChange={(e) =>
                changeFilter(setRole, e.target.value)
              }
            >
              <option value="all">All Roles</option>
              <option value="user">Individual</option>
              <option value="business">Business Owner</option>
            </select>

            <select
              aria-label="District"
              value={district}
              disabled={saving}
              onChange={(e) =>
                changeFilter(setDistrict, e.target.value)
              }
            >
              <option value="all">All Districts</option>
              {areas.map(d => <option key={d} value={d}>{d}</option>)}
            </select>

            <select
              aria-label="Account status"
              value={status}
              disabled={saving}
              onChange={(e) =>
                changeFilter(setStatus, e.target.value)
              }
            >
              <option value="all">All Statuses</option>
              <option value="active">Active</option>
              <option value="suspended">Suspended</option>
            </select>

          </div>

        )}


        {/* DATA LOADING */}

        {loading ? (

          <div className="up-empty">
            Loading records...
          </div>

        ) : !data ? (

          <div className="up-empty">

            <h2>Unable to load records</h2>

            <button
              className="up-secondary"
              onClick={refresh}
            >
              Try Again
            </button>

          </div>

        ) : (

          <>

            {/* ACCOUNT TABLE */}

            {view === "accounts" ? (

              <div className="bp-table-wrap">

                <table className="bp-table am-table">

                  <thead>
                    <tr>
                      <th>Name / Email</th>
                      <th>Role</th>
                      <th>District</th>
                      <th>Status</th>
                      <th>Verification</th>
                      <th>Actions</th>
                    </tr>
                  </thead>

                  <tbody>

                    {data.results.map((item) => (

                      <tr key={item.id}>

                        <td>
                          <strong>{item.name}</strong>
                          <small>{item.email}</small>
                        </td>

                        <td>
                          {item.role === "business"
                            ? "Business Owner"
                            : "Individual"}
                        </td>

                        <td>{item.district || "—"}</td>

                        <td>
                          <span className={
                            `bp-status bp-${item.is_active
                              ? "approved"
                              : "rejected"}`
                          }>
                            {item.is_active
                              ? "Active"
                              : "Suspended"}
                          </span>
                        </td>

                        <td>
                          <span className={
                            `bp-status bp-${item.is_verified
                              ? "approved"
                              : "pending"}`
                          }>
                            {item.is_verified
                              ? "Verified"
                              : "Unverified"}
                          </span>
                        </td>

                        <td>

                          <div className="am-actions">

                            <button
                              type="button"
                              disabled={saving}
                              className={item.is_active
                                ? "bp-delete-button"
                                : "bp-edit-button"}
                              onClick={() =>
                                openAction(
                                  item,
                                  item.is_active
                                    ? "suspend"
                                    : "reactivate"
                                )
                              }
                            >
                              {item.is_active
                                ? "Suspend"
                                : "Reactivate"}
                            </button>

                            <button
                              type="button"
                              className="bp-edit-button"
                              disabled={
                                saving ||
                                (!item.is_active && !item.is_verified)
                              }
                              onClick={() =>
                                openAction(
                                  item,
                                  item.is_verified
                                    ? "unverify"
                                    : "verify"
                                )
                              }
                            >
                              {item.is_verified
                                ? "Unverify"
                                : "Verify"}
                            </button>

                          </div>

                        </td>

                      </tr>

                    ))}

                  </tbody>

                </table>

              </div>

            ) : (

              /* AUDIT LOG TABLE */

              <div className="bp-table-wrap">

                <table className="bp-table am-table">

                  <thead>
                    <tr>
                      <th>Administrator</th>
                      <th>Account</th>
                      <th>Action</th>
                      <th>Reason</th>
                      <th>Date & Time</th>
                    </tr>
                  </thead>

                  <tbody>

                    {data.results.map((item) => (

                      <tr key={item.id}>

                        <td>
                          {item.actor_name || "Deleted account"}
                        </td>

                        <td>
                          {item.target_name || "Deleted account"}
                        </td>

                        <td className="am-action-label">
                          {actionLabels[item.action] || item.action}
                        </td>

                        <td className="am-reason">
                          {item.reason}
                        </td>

                        <td>
                          {formatDate(item.created_at)}
                        </td>

                      </tr>

                    ))}

                  </tbody>

                </table>

              </div>

            )}

            {!data.results.length && (

              <div className="up-empty">

                <div>{view === "logs" ? "📋" : "👥"}</div>

                <h2>No records found</h2>

              </div>

            )}

            <Pagination
              page={page}
              data={data}
              onChange={setPage}
              disabled={saving}
            />

          </>

        )}

      </section>


      {/* ACCOUNT ACTION CONFIRMATION */}

      {selected && (

        <section className="up-section am-review">

          <div className="up-section-heading">

            <div>

              <h2>{actionLabels[action]}</h2>

              <p>{selected.name} · {selected.email}</p>

            </div>

            <button
              className="up-secondary"
              disabled={saving}
              onClick={() => setSelected(null)}
            >
              Cancel
            </button>

          </div>

          {action === "suspend" && (

            <div className="am-notice">

              This account will lose access to authenticated
              APIs. Approved business listings will require
              another review.

            </div>

          )}

          {action === "reactivate" && (

            <div className="am-notice">

              The account will regain access.
              Previously suspended business listings will
              not automatically be approved.

            </div>

          )}

          <form onSubmit={handleAction}>

            <div className="up-form-field">

              <label htmlFor="am-reason">
                Reason for this action *
              </label>

              <textarea
                id="am-reason"
                value={reason}
                rows={4}
                minLength={5}
                maxLength={500}
                placeholder="Enter an administrative reason..."
                disabled={saving}
                required
                onChange={(e) => setReason(e.target.value)}
              />

              <small>{reason.length}/500 characters</small>

            </div>

            {action === "verify" && (

              <label className="am-confirm">

                <input
                  type="checkbox"
                  checked={confirmed}
                  required
                  disabled={saving}
                  onChange={(e) =>
                    setConfirmed(e.target.checked)
                  }
                />

                I have independently completed the
                required account verification checks.

              </label>

            )}

            <div className="am-form-actions">

              <button
                type="submit"
                className={action === "suspend"
                  ? "up-danger"
                  : "up-primary"}
                disabled={saving}
              >
                {saving ? "Processing..." : actionLabels[action]}
              </button>

              <button
                type="button"
                className="up-secondary"
                disabled={saving}
                onClick={() => setSelected(null)}
              >
                Cancel
              </button>

            </div>

          </form>

        </section>

      )}

    </div>
  );
}
