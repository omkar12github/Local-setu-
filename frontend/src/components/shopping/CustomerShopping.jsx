import { useState } from "react";
import { Link } from "react-router-dom";

import { useAuth } from "../../context/AuthContext";

import SavedProducts from "./SavedProducts";
import MyEnquiries from "./MyEnquiries";

import "../../styles/shopping.css";
import "../../styles/shopDashboard.css";
import "../../styles/adminShopping.css";


function CustomerWorkspace() {
  const [tab, setTab] = useState("saved");

  return (
    <div className="os-dashboard">

      <section className="os-hero">
        <div>
          <span>LOCALSETU CUSTOMER CENTRE</span>

          <h1>My Shopping</h1>

          <p>
            Manage your favourite products and shopping enquiries.
          </p>
        </div>

        <Link to="/shopping">
          Explore shopping →
        </Link>
      </section>

      <nav
        className="os-tabs"
        aria-label="My shopping"
      >
        <button
          type="button"
          aria-pressed={tab === "saved"}
          className={tab === "saved" ? "is-active" : ""}
          onClick={() => setTab("saved")}
        >
          ♡ Saved products
        </button>

        <button
          type="button"
          aria-pressed={tab === "enquiries"}
          className={tab === "enquiries" ? "is-active" : ""}
          onClick={() => setTab("enquiries")}
        >
          ✉ My enquiries
        </button>
      </nav>

      {tab === "saved" && <SavedProducts />}

      {tab === "enquiries" && <MyEnquiries />}

    </div>
  );
}


export default function CustomerShopping() {
  const { user, loading } = useAuth();

  if (loading) {
    return <p>Checking your session...</p>;
  }

  if (user?.role !== "user") {
    return (
      <p>This section requires an individual customer account.</p>
    );
  }

  return <CustomerWorkspace key={user.id} />;
}