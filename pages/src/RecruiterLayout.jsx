import { NavLink, useNavigate } from "react-router-dom";
import "./recruiter-theme.css";
import NotificationBell from "./NotificationBell";

function RecruiterLayout({ children }) {
  const navigate = useNavigate();

  const handleLogout = async () => {
    try {
      await fetch("/api/auth/logout", { method: "POST", credentials: "same-origin" });
    } finally {
      navigate("/recruiter/login");
    }
  };

  return (
    <div className="rt-shell">
      <header className="rt-nav">
        <div className="rt-nav-inner">
          <NavLink to="/recruiter/jobs" className="rt-brand">
            <span className="rt-brand-mark">CC</span>
            <span className="rt-brand-name">CareerConnect</span>
          </NavLink>

          <nav className="rt-nav-links">
            <NavLink to="/recruiter/jobs" end>
              My postings
            </NavLink>
            <NavLink to="/recruiter/jobs/new">New posting</NavLink>
            <NavLink to="/recruiter/profile">Profile</NavLink>
          </nav>

          <NotificationBell />

          <button className="rt-nav-logout" onClick={handleLogout}>
            Log out
          </button>
        </div>
      </header>

      <main className="rt-container">{children}</main>
    </div>
  );
}

export default RecruiterLayout;