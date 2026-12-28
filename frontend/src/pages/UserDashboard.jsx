
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

import "../styles/dashboard.css";


export function AccountDashboard({
  title,
  description,
  links = [],
}) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [signingOut, setSigningOut] = useState(false);

  async function handleLogout() {
    setSigningOut(true);
    await logout();
    navigate("/login", { replace: true });
  }

  return (
    <main className="ls-dashboard">

      <aside className="ls-sidebar">

        <h2>LocalSetu</h2>
        <p>{title}</p>

        <nav>
          <Link to="/">Home</Link>
          <Link to="/explore">Explore Local</Link>

          {links.map((item) => (
            <Link key={item.to} to={item.to}>
              {item.label}
            </Link>
          ))}

          <Link to="/support?view=inbox">My support tickets</Link>
          <a href="#my-profile">My Profile</a>
        </nav>

        <button
          className="ls-logout-button"
          onClick={handleLogout}
          disabled={signingOut}
        >
          {signingOut ? "Signing out..." : "Logout"}
        </button>

      </aside>

      <section className="ls-dashboard-content">

        <div className="ls-dashboard-welcome">

          <span className="ls-eyebrow">{title}</span>

          <h1>Welcome, {user.name}!</h1>

          <p>{description}</p>

        </div>

        <div className="ls-stat-grid">

          <article>
            <span>Account Role</span>
            <h2>{user.role}</h2>
          </article>

          <article>
            <span>District</span>
            <h2>{user.district || "Not selected"}</h2>
          </article>

          <article>
            <span>Verification</span>
            <h2>
              {user.is_verified ? "Verified" : "Not verified"}
            </h2>
          </article>

        </div>

        <section className="ls-profile-card" id="my-profile">

          <h2>My Profile</h2>

          <div className="ls-profile-grid">

            <div>
              <span>Full Name</span>
              <strong>{user.name}</strong>
            </div>

            <div>
              <span>Email Address</span>
              <strong>{user.email}</strong>
            </div>

            <div>
              <span>Mobile Number</span>
              <strong>{user.phone || "Not provided"}</strong>
            </div>

            <div>
              <span>District</span>
              <strong>{user.district || "Not selected"}</strong>
            </div>

            {user.role === "business" && (
              <div>
                <span>Business Name</span>
                <strong>{user.business_name}</strong>
              </div>
            )}

          </div>

        </section>

      </section>

    </main>
  );
}


export default function UserDashboard() {
  return (
    <AccountDashboard
      title="User Dashboard"
      description="Discover businesses, services and opportunities around your district."
    />
  );
}
