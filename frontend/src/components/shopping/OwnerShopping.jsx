import { useCallback, useState } from "react";
import { Link } from "react-router-dom";

import { useAuth } from "../../context/AuthContext";
import shoppingApi from "../../services/shoppingApi";

import OwnerShops from "./OwnerShops";
import OwnerProducts from "./OwnerProducts";
import OwnerOffers from "./OwnerOffers";
import OwnerEnquiries from "./OwnerEnquiries";

import {
  useShoppingResource,
  OwnerState,
  OwnerStatus,
} from "./OwnerShoppingShared";

import "../../styles/shopping.css";
import "../../styles/shopDashboard.css";


const tabs = [
  ["profile", "🏪", "Shop profile"],
  ["products", "📦", "Products & images"],
  ["offers", "🏷️", "Offers"],
  ["enquiries", "✉️", "Enquiries"],
];


function ShoppingWorkspace({ onBusinessChanged }) {
  const [selectedBusinessId, setSelectedBusinessId] =
    useState("");

  const [tab, setTab] = useState("profile");


  // LOAD OWNER BUSINESSES

  const loadBusinesses = useCallback(
    () => shoppingApi.getOwnerRetailBusinesses(),
    []
  );

  const businessesResource =
    useShoppingResource(loadBusinesses);

  const businesses =
    businessesResource.data?.businesses || [];

  const business =
    businesses.find(
      (item) =>
        String(item.id) === selectedBusinessId
    ) || businesses[0];

  const shopId = business?.shop_id;


  // LOAD RETAIL CATEGORIES

  const loadCategories = useCallback(
    (signal) => shoppingApi.getCategories({ signal }),
    []
  );

  const categoriesResource =
    useShoppingResource(loadCategories);

  const categories =
    categoriesResource.data?.categories || [];


  // LOAD SELECTED SHOP PROFILE

  const loadShop = useCallback(
    () =>
      shopId
        ? shoppingApi.getOwnerShop(shopId)
        : Promise.resolve(null),

    [shopId]
  );

  const shopResource =
    useShoppingResource(loadShop);

  const shop = shopResource.data?.shop;


  function refreshAll() {
    businessesResource.retry();
    categoriesResource.retry();
    shopResource.retry();
    onBusinessChanged?.();
  }


  function changeBusiness(event) {
    setSelectedBusinessId(event.target.value);
    setTab("profile");
  }


  const activeTab = shop ? tab : "profile";


  return (
    <div className="os-dashboard">

      {/* DASHBOARD HEADER */}

      <section className="os-hero">

        <div>
          <span>LOCALSETU BUSINESS CENTRE</span>

          <h1>Shopping & Retail</h1>

          <p>
            Manage your retail shop, catalogue,
            offers and customer enquiries.
          </p>
        </div>

        <Link to="/shopping">
          View shopping website →
        </Link>

      </section>


      {/* BUSINESS SELECTION */}

      <OwnerState resource={businessesResource} />

      {!businessesResource.loading &&
        !businessesResource.error && (
          <>
            {businesses.length === 0 ? (
              <section className="os-panel os-empty">

                <h2>Register your retail business</h2>

                <p>
                  Add a business under the Shopping & Retail
                  category before creating a shop profile.
                </p>

                <Link
                  to="/business/dashboard?tab=add"
                  className="os-primary"
                >
                  + Add retail business
                </Link>

              </section>
            ) : (
              <>
                <section className="os-panel">

                  <div className="os-panel-heading">
                    <div>
                      <h2>Select your business</h2>

                      <p>
                        Manage one retail shop at a time.
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={refreshAll}
                    >
                      Refresh
                    </button>
                  </div>

                  <div className="os-toolbar">

                    <select
                      aria-label="Select retail business"
                      value={String(business.id)}
                      onChange={changeBusiness}
                    >
                      {businesses.map((item) => (
                        <option
                          key={item.id}
                          value={item.id}
                        >
                          {item.business_name} — {item.district}
                        </option>
                      ))}
                    </select>

                    <OwnerStatus
                      status={
                        shop?.business_status ||
                        business.status
                      }
                    />

                  </div>

                </section>


                {/* SHOPPING MANAGEMENT TABS */}

                <nav
                  className="os-tabs"
                  aria-label="Retail management"
                >
                  {tabs.map(([id, icon, label]) => (
                    <button
                      type="button"
                      key={id}
                      disabled={
                        id !== "profile" && !shop
                      }
                      className={
                        activeTab === id
                          ? "is-active"
                          : ""
                      }
                      aria-pressed={activeTab === id}
                      onClick={() => setTab(id)}
                    >
                      <span>{icon}</span>
                      {label}
                    </button>
                  ))}
                </nav>


                {/* APPROVAL NOTICE */}

                {shop &&
                  shop.business_status !== "approved" && (
                    <div className="os-warning">
                      Your business is currently{" "}
                      <strong>{shop.business_status}</strong>.
                      You can prepare products and offers,
                      but they cannot become public until
                      the required approvals are completed.
                    </div>
                  )}


                {/* SHOP PROFILE */}

                <OwnerState resource={shopResource} />

                {!shopResource.loading &&
                  !shopResource.error && (
                    <>
                      {shopId && !shop ? (
                        <div className="os-error">
                          Shop profile could not be loaded.

                          <button
                            type="button"
                            onClick={refreshAll}
                          >
                            Retry
                          </button>
                        </div>
                      ) : (
                        <>
                          {activeTab === "profile" && (
                            <>
                              <OwnerState
                                resource={categoriesResource}
                              />

                              {!categoriesResource.loading &&
                                !categoriesResource.error && (
                                  <OwnerShops
                                    key={business.id}
                                    business={business}
                                    shop={shop}
                                    categories={categories}
                                    onChanged={refreshAll}
                                  />
                                )}
                            </>
                          )}

                          {shop && activeTab === "products" && (
                            <OwnerProducts
                              key={shop.id}
                              shopId={shop.id}
                            />
                          )}

                          {shop && activeTab === "offers" && (
                            <OwnerOffers
                              key={shop.id}
                              shopId={shop.id}
                            />
                          )}

                          {shop && activeTab === "enquiries" && (
                            <OwnerEnquiries
                              key={shop.id}
                              shopId={shop.id}
                            />
                          )}
                        </>
                      )}
                    </>
                  )}
              </>
            )}
          </>
        )}

    </div>
  );
}


export default function OwnerShopping({
  onBusinessChanged,
}) {
  const { user, loading } = useAuth();

  if (loading) return <p>Checking session...</p>;

  if (!user || user.role !== "business") {
    return (
      <p>
        This section is available only to business owners.
      </p>
    );
  }

  return (
    <ShoppingWorkspace
      key={user.id}
      onBusinessChanged={onBusinessChanged}
    />
  );
}