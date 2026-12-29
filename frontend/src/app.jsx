import Support, { SupportWidget } from "./components/Support.jsx";





import PropertyListings from "./pages/property/PropertyListings.jsx";
import PropertyHome from "./pages/property/PropertyHome.jsx";
import PremiumFooter from "./components/PremiumFooter.jsx";
import PremiumNavbar from "./components/PremiumNavbar.jsx";
import {districts as areas} from "./state/districts.js";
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

import BusinessDetails from "./pages/BusinessDetails.jsx";


// ==========================================
// SHOPPING & RETAIL PAGES
// ==========================================

import ShoppingHome from "./pages/shopping/ShoppingHome.jsx";


import ShopListings from "./pages/shopping/ShopListings.jsx";


// ==========================================
// JOBS & EMPLOYMENT PAGES
// ==========================================

import JobsLayout from "./pages/jobs/JobsLayout.jsx";


import JobsHome from "./pages/jobs/JobsHome.jsx";
import JobListings from "./pages/jobs/JobListings.jsx";




// ==========================================
// DASHBOARD PAGES
// ==========================================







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

const PropertyDetails = React.lazy(() => import("./pages/property/PropertyDetails.jsx"));
const AddBusiness = React.lazy(() => import("./pages/AddBusiness.jsx"));
const ProductDetails = React.lazy(() => import("./pages/shopping/ProductDetails.jsx"));
const ShopDetails = React.lazy(() => import("./pages/shopping/ShopDetails.jsx"));
const MyApplicationsPage = React.lazy(() => import("./pages/jobs/MyApplicationsPage.jsx"));
const SavedJobsPage = React.lazy(() => import("./pages/jobs/SavedJobsPage.jsx"));
const JobDetails = React.lazy(() => import("./pages/jobs/JobDetails.jsx"));
const EmployerDetails = React.lazy(() => import("./pages/jobs/EmployerDetails.jsx"));
const PropertyForm = React.lazy(() => import("./pages/property/PropertyForm.jsx"));
const PropertyAdmin = React.lazy(() => import("./pages/property/PropertyAdmin.jsx"));
const PropertyDashboard = React.lazy(() => import("./pages/property/PropertyDashboard.jsx"));
const UserPortal = React.lazy(() => import("./pages/user/UserPortal.jsx"));
const BusinessDashboard = React.lazy(() => import("./pages/BusinessDashboard.jsx"));
const AdminDashboard = React.lazy(() => import("./pages/AdminDashboard.jsx"));
const BusinessImages = React.lazy(() => import("./pages/BusinessImages.jsx"));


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

      return ["", ...areas].includes(saved)
        ? saved
        : "";

    } catch {

      return "";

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

    if (!["", ...areas].includes(name)) {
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

      <PremiumNavbar
        district={district}
        changeDistrict={changeDistrict}
        categories={categories}
      >
        <AccountActions />
      </PremiumNavbar>


      {/* ==================================
                  WEBSITE ROUTES
      ================================== */}

      <React.Suspense fallback={<main className="container section" role="status">Loading page…</main>}>
      <Routes>
        <Route path="/support" element={<Support />} />

        <Route
          path="/property/owner/add"
          element={<PropertyForm />}
        />

        <Route
          path="/property/owner/edit/:propertyId"
          element={<PropertyForm />}
        />

        <Route
          path="/admin/properties"
          element={<PropertyAdmin />}
        />

        <Route
          path="/property/saved"
          element={<PropertyDashboard mode="wishlist" />}
        />

        <Route
          path="/property/enquiries"
          element={<PropertyDashboard mode="enquiries" />}
        />

        <Route
          path="/property/owner"
          element={<PropertyDashboard mode="owner" />}
        />

        <Route
          path="/property/owner/enquiries"
          element={<PropertyDashboard mode="owner-enquiries" />}
        />

        <Route
          path="/property/:propertyId"
          element={<PropertyDetails />}
        />

        <Route
          path="/property/listings"
          element={<PropertyListings />}
        />

        {/* ==================================
              PROPERTY MARKETPLACE
        ================================== */}

        <Route
          path="/property"
          element={
            <PropertyHome
              key={district}
              district={district}
            />
          }
        />

        <Route
          path="/explore/property"
          element={
            <Navigate to="/property" replace />
          }
        />

        {areas.map(name => <Route key={name}
          path={"/district/"+name.toLowerCase().replaceAll(" ","-")}
          element={<DistrictLanding
            key={name}
            name={name}
            categories={categories}
            changeDistrict={changeDistrict}
          />}
        />)}

        {/* ==================================
                    HOMEPAGE
        ================================== */}

        <Route
          path="/"
          element={
            <Home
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

        <Route element={<JobsLayout />}>

          <Route
            path="/jobs/applications"
            element={<MyApplicationsPage />}
          />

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

        </Route>

        <Route
          path="/jobs/saved"
          element={<SavedJobsPage />}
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
                key={user?.id}
                categories={categories}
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

              <BusinessDashboard key={user?.id} />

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
      </React.Suspense>


      {/* ==================================
                  WEBSITE FOOTER
      ================================== */}

      <SupportWidget />
      <PremiumFooter changeDistrict={changeDistrict} />

    </>

  );

}
