import BrandLogo from "./components/BrandLogo.jsx";
import DistrictLanding from "./pages/DistrictLanding.jsx";
import React, { useState, useEffect } from "react";

import {
  Routes,
  Route,
  Link,
  NavLink,
  Navigate,
  useLocation,
} from "react-router-dom";


// ==========================================
// PUBLIC PAGES
// ==========================================

import Home from "./pages/Home.jsx";
import Explore from "./pages/Explore.jsx";
import About from "./pages/About.jsx";
import Login from "./pages/Login.jsx";
import Register from "./pages/Register.jsx";
import AddBusiness from "./pages/AddBusiness.jsx";
import BusinessDetails from "./pages/BusinessDetails.jsx";


// ==========================================
// SHOPPING & RETAIL PAGES
// ==========================================

import ShoppingHome from "./pages/shopping/ShoppingHome.jsx";
import ProductDetails from "./pages/shopping/ProductDetails.jsx";
import ShopDetails from "./pages/shopping/ShopDetails.jsx";
import ShopListings from "./pages/shopping/ShopListings.jsx";


// ==========================================
// JOBS & EMPLOYMENT PAGES
// ==========================================

import JobsHome from "./pages/jobs/JobsHome.jsx";
import JobListings from "./pages/jobs/JobListings.jsx";
import JobDetails from "./pages/jobs/JobDetails.jsx";
import EmployerDetails from "./pages/jobs/EmployerDetails.jsx";


// ==========================================
// DASHBOARD PAGES
// ==========================================

import UserPortal from "./pages/user/UserPortal.jsx";
import BusinessDashboard from "./pages/BusinessDashboard.jsx";
import AdminDashboard from "./pages/AdminDashboard.jsx";
import BusinessImages from "./pages/BusinessImages.jsx";


// ==========================================
// AUTHENTICATION
// ==========================================

import ProtectedRoute from "./components/ProtectedRoute.jsx";
import { useAuth } from "./context/AuthContext.jsx";
import { dashboardPath } from "./services/authHelpers.js";


// ==========================================
// STYLES
// ==========================================

import "./styles/dashboard.css";


// ==========================================
// SAMPLE LISTINGS
// ==========================================

const listings = [
  {
    name: "Bazaar Bookshop",
    category: "Businesses",
    district: "Palamu",
    location: "Medininagar",
    details: "School books, exam guides, and stationery.",
  },
  {
    name: "Main Road Stationery",
    category: "Businesses",
    district: "Garhwa",
    location: "Garhwa town",
    details: "Notebooks, art supplies, and photocopy services.",
  },
  {
    name: "Market Road Rooms",
    category: "Property",
    district: "Palamu",
    location: "Medininagar",
    details:
      "Single room with a shared kitchen. Example rent: ₹4,500 per month.",
  },
  {
    name: "Courtyard Rooms",
    category: "Property",
    district: "Garhwa",
    location: "Garhwa town",
    details:
      "Ground-floor room with a shared courtyard. Example rent: ₹4,000 per month.",
  },
  {
    name: "Town Cycle Workshop",
    category: "Local Services",
    district: "Palamu",
    location: "Medininagar",
    details:
      "Cycle repairs, puncture repairs, and brake adjustments.",
  },
  {
    name: "Pedal Repair Studio",
    category: "Local Services",
    district: "Garhwa",
    location: "Garhwa town",
    details:
      "Bicycle servicing, tyre changes, and chain repairs.",
  },
  {
    name: "Ghar Ka Tiffin",
    category: "Food",
    district: "Palamu",
    location: "Medininagar",
    details:
      "Home-style lunch boxes with dal, rice, roti, and seasonal vegetables.",
  },
  {
    name: "Town Tiffin Kitchen",
    category: "Food",
    district: "Garhwa",
    location: "Garhwa town",
    details:
      "Vegetarian lunch boxes with a weekly tiffin plan.",
  },
  {
    name: "Neighbourhood Pharmacy",
    category: "Healthcare",
    district: "Palamu",
    location: "Medininagar",
    details:
      "Neighbourhood pharmacy with a retail counter for everyday health supplies.",
  },
  {
    name: "Market Lane Pharmacy",
    category: "Healthcare",
    district: "Garhwa",
    location: "Garhwa town",
    details:
      "Local pharmacy with first-aid and personal care supplies.",
  },
  {
    name: "Learning Circle",
    category: "Education",
    district: "Palamu",
    location: "Medininagar",
    details:
      "Small-group maths tuition for school students.",
  },
  {
    name: "Shiksha Study Room",
    category: "Education",
    district: "Garhwa",
    location: "Garhwa town",
    details:
      "Evening maths classes and weekend revision sessions.",
  },
  {
    name: "District Travel Desk",
    category: "Transport",
    district: "Palamu",
    location: "Medininagar",
    details:
      "Local bus route information and taxi enquiries.",
  },
  {
    name: "Town Travel Desk",
    category: "Transport",
    district: "Garhwa",
    location: "Garhwa town",
    details:
      "Bus route enquiries and information about local travel options.",
  },
];


// ==========================================
// WEBSITE CATEGORIES
// ==========================================

const categories = [
  {
    name: "Businesses",
    slug: "businesses",
    icon: "🏪",
  },
  {
    name: "Shopping & Retail",
    slug: "shopping",
    icon: "🛒",
  },
  {
    name: "Jobs",
    slug: "jobs",
    icon: "💼",
  },
  {
    name: "Property",
    slug: "property",
    icon: "🏠",
  },
  {
    name: "Local Services",
    slug: "services",
    icon: "🛠️",
  },
  {
    name: "Food",
    slug: "food",
    icon: "🍔",
  },
  {
    name: "Healthcare",
    slug: "healthcare",
    icon: "🏥",
  },
  {
    name: "Education",
    slug: "education",
    icon: "🎓",
  },
  {
    name: "Transport",
    slug: "transport",
    icon: "🚌",
  },
  {
    name: "Events",
    slug: "events",
    icon: "📅",
  },
  {
    name: "Marketplace",
    slug: "marketplace",
    icon: "🛍️",
  },
  {
    name: "News",
    slug: "news",
    icon: "📰",
  },
  {
    name: "Notices",
    slug: "notices",
    icon: "📢",
  },
];


// ==========================================
// DYNAMIC HEADER ACCOUNT ACTIONS
// ==========================================

function AccountActions() {

  const { user, loading, logout } = useAuth();

  const [signingOut, setSigningOut] =
    useState(false);


  async function handleLogout() {

    setSigningOut(true);

    try {

      await logout();

    } finally {

      setSigningOut(false);

    }

  }


  // ========================================
  // CHECK EXISTING SESSION
  // ========================================

  if (loading) {

    return (
      <span className="account-loading">
        Checking session...
      </span>
    );

  }


  // ========================================
  // LOGGED-IN USER
  // ========================================

  if (user) {

    return (

      <div className="ls-account-actions">

        <Link
          className="ls-account-primary"
          to={dashboardPath(user.role)}
        >
          My Dashboard
        </Link>

        <button
          type="button"
          onClick={handleLogout}
          disabled={signingOut}
        >
          {signingOut
            ? "Signing out..."
            : "Logout"}
        </button>

      </div>

    );

  }


  // ========================================
  // GUEST USER
  // ========================================

  return (

    <div className="ls-account-actions">

      <Link
        to="/login"
        className="login-link"
      >
        Login
      </Link>

      <Link
        to="/register"
        className="ls-account-primary"
      >
        Register
      </Link>

    </div>

  );

}


// ==========================================
// MAIN APPLICATION
// ==========================================

export default function App() {

  const { user, loading } = useAuth();

  const location = useLocation();


  // ========================================
  // DISTRICT STATE
  // ========================================

  const [district, setDistrict] = useState(() => {

    try {

      const saved = localStorage.getItem(
        "localsetu-district"
      );

      return ["Palamu", "Garhwa"].includes(saved)
        ? saved
        : "Palamu";

    } catch {

      return "Palamu";

    }

  });


  // ========================================
  // SCROLL TO TOP
  // ========================================

  useEffect(() => {

    window.scrollTo(0, 0);

  }, [location.pathname]);


  // ========================================
  // CHANGE DISTRICT
  // ========================================

  function changeDistrict(name) {

    if (!["Palamu", "Garhwa"].includes(name)) {
      return;
    }

    setDistrict(name);

    try {

      localStorage.setItem(
        "localsetu-district",
        name
      );

    } catch {

      // Continue if browser storage is unavailable.

    }

  }


  // ========================================
  // APPLICATION UI
  // ========================================

  return (

    <>

      {/* ==================================
                  WEBSITE HEADER
      ================================== */}

      <header className="header">

        <div className="container navbar">


        {/* WEBSITE LOGO */}

<BrandLogo variant="header" /> 


          {/* NAVIGATION MENU */}

          <nav className="nav-links">

            <NavLink to="/" end>
              Home
            </NavLink>

            <NavLink to="/explore">
              Explore
            </NavLink>

            <NavLink to="/shopping">
              Shopping
            </NavLink>

            <NavLink to="/jobs">
              Jobs
            </NavLink>

            <NavLink to="/add-business">
              Add Business
            </NavLink>

            <NavLink to="/about">
              About Us
            </NavLink>

          </nav>


          {/* HEADER ACTIONS */}

          <div className="header-actions">

            <select
              className="district-select"
              aria-label="Choose district"
              value={district}
              onChange={(event) =>
                changeDistrict(event.target.value)
              }
            >

              <option value="Palamu">
                📍 Palamu
              </option>

              <option value="Garhwa">
                📍 Garhwa
              </option>

            </select>

            <AccountActions />

          </div>

        </div>

      </header>


      {/* ==================================
                  WEBSITE ROUTES
      ================================== */}

      <Routes>
        <Route
          path="/district/palamu"
          element={<DistrictLanding name="Palamu" changeDistrict={changeDistrict} />}
        />
        <Route
          path="/district/garhwa"
          element={<DistrictLanding name="Garhwa" changeDistrict={changeDistrict} />}
        />



        {/* ==================================
                    HOMEPAGE
        ================================== */}

        <Route
          path="/"
          element={
            <Home
              key={district}
              district={district}
              changeDistrict={changeDistrict}
              categories={categories}
              listings={listings}
            />
          }
        />


        {/* ==================================
                    EXPLORE PAGE
        ================================== */}

        <Route
          path="/explore"
          element={
            <Explore
              key={`${location.pathname}/${district}`}
              district={district}
              categories={categories}
              listings={listings}
            />
          }
        />


        {/* ==================================
                 INDIVIDUAL CATEGORY
        ================================== */}

        <Route
          path="/explore/:slug"
          element={
            <Explore
              key={`${location.pathname}/${district}`}
              district={district}
              categories={categories}
              listings={listings}
            />
          }
        />


        {/* ==================================
              SHOPPING & RETAIL HOMEPAGE
        ================================== */}

        <Route
          path="/shopping"
          element={
            <ShoppingHome key={district} />
          }
        />


        {/* SHOPPING CATEGORY REDIRECT */}

        <Route
          path="/explore/shopping"
          element={
            <Navigate to="/shopping" replace />
          }
        />


        {/* SHOP LISTINGS */}

        <Route
          path="/shopping/shops"
          element={
            <ShopListings mode="shops" />
          }
        />


        {/* PRODUCT LISTINGS */}

        <Route
          path="/shopping/products"
          element={
            <ShopListings mode="products" />
          }
        />


        {/* SHOP DETAILS */}

        <Route
          path="/shopping/shops/:shopId"
          element={<ShopDetails />}
        />


        {/* PRODUCT DETAILS */}

        <Route
          path="/shopping/products/:productId"
          element={<ProductDetails />}
        />


        {/* ==================================
              JOBS & EMPLOYMENT HOMEPAGE
        ================================== */}

        <Route
          path="/jobs"
          element={<JobsHome />}
        />


        {/* JOBS CATEGORY REDIRECT */}

        <Route
          path="/explore/jobs"
          element={
            <Navigate to="/jobs" replace />
          }
        />


        {/* ==================================
               ADVANCED JOB LISTINGS
               STEP 23.18
        ================================== */}

        <Route
          path="/jobs/listings"
          element={<JobListings />}
        />


        {/* ==================================
               INDIVIDUAL JOB DETAILS
               STEP 23.18
        ================================== */}

        <Route
          path="/jobs/listings/:jobId"
          element={
            <JobDetails
              key={location.pathname}
            />
          }
        />


        {/* ==================================
                 EMPLOYER PROFILE
                 STEP 23.18
        ================================== */}

        <Route
          path="/jobs/employers/:employerId"
          element={
            <EmployerDetails
              key={location.pathname}
            />
          }
        />


        {/* ==================================
                     ABOUT US
        ================================== */}

        <Route
          path="/about"
          element={<About />}
        />


        {/* ==================================
                       LOGIN
        ================================== */}

        <Route
          path="/login"
          element={<Login />}
        />


        {/* ==================================
                    REGISTRATION
        ================================== */}

        <Route
          path="/register"
          element={<Register />}
        />


        {/* ==================================
                    ADD BUSINESS
        ================================== */}

      <Route
  path="/add-business"
  element={
    loading ? (
      <p className="ls-session-loading">
        Checking your account...
      </p>
    ) : !user ? (
      <section className="ls-business-auth">
        <div className="ls-business-auth-card">

          <BrandLogo variant="auth" />

          <h1>Grow Your Business with LocalSetu</h1>

          <p>
            Register as a business owner or log in
            to submit your business for approval.
          </p>

          <div className="ls-business-auth-actions">

            <Link to="/login?next=add-business">
              Login to Your Account
            </Link>

            <Link to="/register?role=business&next=add-business">
              Register as Business Owner
            </Link>

          </div>

          <small>
            All business listings require admin approval
            before publication.
          </small>

        </div>
      </section>
    ) : user.role === "business" ? (
      <AddBusiness
        key={district}
        district={district}
      />
    ) : (
      <section className="ls-business-auth">
        <div className="ls-business-auth-card">

          <BrandLogo variant="auth" />

          <h1>Business Owner Account Required</h1>

          <p>
            You are currently signed in with a
            non-business account. Please sign in
            using an authorized business owner account.
          </p>

          <Link
            to={dashboardPath(user.role)}
            className="primary-button"
          >
            Go to My Dashboard
          </Link>

        </div>
      </section>
    )
  }
/>


        {/* ==================================
              PROTECTED USER DASHBOARD
        ================================== */}

        <Route
          path="/dashboard"
          element={

            <ProtectedRoute roles={["user"]}>

              <UserPortal
                categories={categories}
                listings={listings}
                district={district}
                changeDistrict={changeDistrict}
              />

            </ProtectedRoute>

          }
        />


        {/* ==================================
             PROTECTED BUSINESS DASHBOARD
        ================================== */}

        <Route
          path="/business/dashboard"
          element={

            <ProtectedRoute roles={["business"]}>

              <BusinessDashboard />

            </ProtectedRoute>

          }
        />


        {/* ==================================
              BUSINESS IMAGE MANAGEMENT
        ================================== */}

        <Route
          path="/business/images"
          element={

            <ProtectedRoute roles={["business"]}>

              <BusinessImages />

            </ProtectedRoute>

          }
        />


        {/* ==================================
              PROTECTED ADMIN DASHBOARD
        ================================== */}

        <Route
          path="/admin/dashboard"
          element={

            <ProtectedRoute roles={["admin"]}>

              <AdminDashboard />

            </ProtectedRoute>

          }
        />


        {/* ==================================
              INDIVIDUAL BUSINESS DETAILS
        ================================== */}

        <Route
          path="/business/:id"
          element={

            <BusinessDetails
              key={location.pathname}
              changeDistrict={changeDistrict}
            />

          }
        />


        {/* ==================================
                     404 PAGE
        ================================== */}

        <Route
          path="*"
          element={

            <main className="container section directory-page">

              <div className="empty-state">

                <div>🔎</div>

                <h1>
                  404 - Page not found
                </h1>

                <p>
                  The page you are looking for
                  does not exist.
                </p>

                <Link
                  to="/"
                  className="primary-button"
                >
                  Return Home
                </Link>

              </div>

            </main>

          }
        />

      </Routes>


      {/* ==================================
                  WEBSITE FOOTER
      ================================== */}

      <footer className="footer">

        <div className="container footer-grid">


        {/* BRAND INFORMATION */}

<div>

  <BrandLogo variant="footer" />

  <p>
    Your district. Everything local.
    Connecting people, businesses and
    communities across Palamu and Garhwa,
    Jharkhand.
  </p>

</div>


          {/* QUICK LINKS */}

          <div>

            <h3>Quick Links</h3>

            <Link to="/">
              Home
            </Link>

            <Link to="/explore">
              Explore
            </Link>

            <Link to="/shopping">
              Shopping & Retail
            </Link>

            <Link to="/jobs">
              Jobs & Employment
            </Link>

            <Link to="/jobs/listings">
              Browse Job Listings
            </Link>

            
            <Link to="/district/palamu">Explore Palamu</Link>
            <Link to="/district/garhwa">Explore Garhwa</Link>

<Link to="/about">
              About Us
            </Link>


            {/* DYNAMIC ACCOUNT LINKS */}

            {!loading && (

              user ? (

                <Link to={dashboardPath(user.role)}>
                  My Dashboard
                </Link>

              ) : (

                <>

                  <Link to="/login">
                    Login
                  </Link>

                  <Link to="/register">
                    Register
                  </Link>

                </>

              )

            )}

            <Link to="/add-business">
              Add Business
            </Link>

          </div>


          {/* DISTRICT LINKS */}

          <div>

            <h3>Our Districts</h3>

            <Link
              to="/explore"
              onClick={() =>
                changeDistrict("Palamu")
              }
            >
              Palamu
            </Link>

            <Link
              to="/explore"
              onClick={() =>
                changeDistrict("Garhwa")
              }
            >
              Garhwa
            </Link>

          </div>


          {/* CATEGORY LINKS */}

          <div>

            <h3>Local Categories</h3>

            <Link to="/explore/businesses">
              Businesses
            </Link>

            <Link to="/shopping">
              Shopping & Retail
            </Link>

            <Link to="/jobs">
              Jobs & Employment
            </Link>

            <Link to="/explore/property">
              Property
            </Link>

            <Link to="/explore/services">
              Local Services
            </Link>

            <Link to="/explore/food">
              Food
            </Link>

            <Link to="/explore/education">
              Education
            </Link>

            <Link to="/explore/healthcare">
              Healthcare
            </Link>

          </div>

        </div>


        {/* COPYRIGHT */}

        <div className="footer-bottom">

          © {new Date().getFullYear()} LocalSetu.
          All rights reserved.

        </div>

      </footer>

    </>

  );

}