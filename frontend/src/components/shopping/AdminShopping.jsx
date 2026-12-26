import {districts as areas} from "../../state/districts.js";
import { useCallback, useState } from "react";
import { Link } from "react-router-dom";

import { useAuth } from "../../context/AuthContext";
import adminShoppingApi from "../../services/adminShoppingApi";

import AdminShoppingCategories from "./AdminShoppingCategories";
import AdminShoppingModeration from "./AdminShoppingModeration";

import {
  useShoppingResource,
  OwnerState,
  OwnerStatus,
  DetailPagination,
} from "./OwnerShoppingShared";

import "../../styles/shopping.css";
import "../../styles/shopDashboard.css";
import "../../styles/adminShopping.css";


function AdminShopDirectory() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [district, setDistrict] = useState("all");

  const load = useCallback(
    (signal) =>
      adminShoppingApi.getShops({
        page,
        pageSize: 12,
        search,
        status,
        district,
        signal,
      }),
    [page, search, status, district]
  );

  const resource = useShoppingResource(load);
  const shops = resource.data?.shops || [];

  return (
    <section className="os-panel">
      <div className="os-panel-heading">
        <div>
          <h2>Registered retail shops</h2>
          <p>Monitor shop profiles and business approval status.</p>
        </div>

        <button type="button" onClick={resource.retry}>
          Refresh
        </button>
      </div>

      <div className="os-toolbar">
        <input
          type="search"
          aria-label="Search shops"
          value={search}
          maxLength={100}
          placeholder="Search shop name..."
          onChange={(event) => {
            setPage(1);
            setSearch(event.target.value);
          }}
        />

        <select
          aria-label="Business approval"
          value={status}
          onChange={(event) => {
            setPage(1);
            setStatus(event.target.value);
          }}
        >
          <option value="all">All statuses</option>
          <option value="pending">Pending</option>
          <option value="approved">Approved</option>
          <option value="rejected">Rejected</option>
        </select>

        <select
          aria-label="District"
          value={district}
          onChange={(event) => {
            setPage(1);
            setDistrict(event.target.value);
          }}
        >
          <option value="all">All districts</option>
          {areas.map(d => <option key={d} value={d}>{d}</option>)}
        </select>
      </div>

      <p className="os-note">
        Shop approval is managed through the existing
        business approval system.
      </p>

      <Link
        className="os-primary"
        to="/admin/dashboard?tab=pending"
      >
        Review pending businesses →
      </Link>

      <OwnerState resource={resource} />

      {!resource.loading && !resource.error && (
        <>
          {shops.length === 0 ? (
            <div className="os-empty">No matching shops.</div>
          ) : (
            <div className="os-table-wrap">
              <table className="os-table">
                <thead>
                  <tr>
                    <th>Business</th>
                    <th>Category</th>
                    <th>District</th>
                    <th>Approval</th>
                    <th>Shop status</th>
                  </tr>
                </thead>

                <tbody>
                  {shops.map((shop) => (
                    <tr key={shop.id}>
                      <td>
                        <strong>{shop.business_name}</strong>
                        <small>Shop ID: {shop.id}</small>
                        <small>Business ID: {shop.business_id}</small>
                      </td>

                      <td>{shop.category?.name || "—"}</td>
                      <td>{shop.district}</td>

                      <td>
                        <OwnerStatus status={shop.business_status} />
                      </td>

                      <td>{shop.is_active ? "Active" : "Inactive"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <DetailPagination
            page={page}
            data={resource.data}
            onChange={setPage}
          />
        </>
      )}
    </section>
  );
}


function AdminShoppingWorkspace() {
  const [tab, setTab] = useState("overview");

  const loadStatistics = useCallback(
    (signal) => adminShoppingApi.getStatistics({ signal }),
    []
  );

  const statistics = useShoppingResource(loadStatistics);
  const stats = statistics.data?.statistics;

  const cards = [
    ["Retail categories", stats?.categories?.total],
    ["Registered shops", stats?.shops?.total],
    ["Published shops", stats?.shops?.published],
    ["Total products", stats?.products?.total],
    ["Pending products", stats?.products?.pending],
    ["Published products", stats?.products?.published],
    ["Total offers", stats?.offers?.total],
    ["Pending offers", stats?.offers?.pending],
    ["Published offers", stats?.offers?.published],
    ["Customer enquiries", stats?.enquiries?.total],
    ["Saved products", stats?.saved_products?.total],
    ["Product photographs", stats?.product_images?.total],
  ];

  return (
    <div className="os-dashboard as-dashboard">

      <section className="os-hero">
        <div>
          <span>LOCALSETU ADMINISTRATION</span>
          <h1>Shopping & Retail</h1>

          <p>
            Manage retail categories, shop listings,
            products and promotional offers.
          </p>
        </div>

        <Link to="/shopping">Public shopping website →</Link>
      </section>

      <nav className="os-tabs" aria-label="Shopping administration">
        {[
          ["overview", "Overview"],
          ["categories", "Categories"],
          ["shops", "Retail shops"],
          ["products", "Products"],
          ["offers", "Offers"],
        ].map(([id, label]) => (
          <button
            type="button"
            key={id}
            aria-pressed={tab === id}
            className={tab === id ? "is-active" : ""}
            onClick={() => {
              setTab(id);

              if (id === "overview") statistics.retry();
            }}
          >
            {label}
          </button>
        ))}
      </nav>

      {tab === "overview" && (
        <section className="os-panel">
          <div className="os-panel-heading">
            <h2>Shopping statistics</h2>

            <button type="button" onClick={statistics.retry}>
              Refresh
            </button>
          </div>

          <OwnerState resource={statistics} />

          {!statistics.loading && !statistics.error && (
            <div className="os-stats as-stat-grid">
              {cards.map(([label, value]) => (
                <div key={label}>
                  <small>{label}</small>
                  <strong>{value ?? "—"}</strong>
                </div>
              ))}
            </div>
          )}

          <div className="os-actions">
            <button
              type="button"
              className="os-primary"
              onClick={() => setTab("products")}
            >
              Review pending products
            </button>

            <button
              type="button"
              className="os-primary"
              onClick={() => setTab("offers")}
            >
              Review pending offers
            </button>
          </div>
        </section>
      )}

      {tab === "categories" && (
        <AdminShoppingCategories
          onChanged={statistics.retry}
        />
      )}

      {tab === "shops" && <AdminShopDirectory />}

      {tab === "products" && (
        <AdminShoppingModeration
          key="products"
          mode="products"
          onChanged={statistics.retry}
        />
      )}

      {tab === "offers" && (
        <AdminShoppingModeration
          key="offers"
          mode="offers"
          onChanged={statistics.retry}
        />
      )}

    </div>
  );
}


export default function AdminShopping() {
  const { user, loading } = useAuth();

  if (loading) return <p>Checking session...</p>;

  if (user?.role !== "admin") {
    return <p>Administrator access required.</p>;
  }

  return <AdminShoppingWorkspace key={user.id} />;
}