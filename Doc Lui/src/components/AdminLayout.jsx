import { useState } from "react";
import { NavLink, Link } from "react-router-dom";
const adminLinks = [
  {
    to: "/requests.html",
    label: "Appointment requests",
    end: true,
    icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4.5h6M9 10h6M9 14h6M9 18h3"/></svg>
  },
  {
    to: "/admin/calendar.html",
    label: "Appointment calendar",
    icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4M17 3v4M3 10h18"/><path d="M8 14h3v3H8z"/></svg>
  },
  {
    to: "/admin/pets.html",
    label: "Pet records",
    icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><circle cx="12" cy="9" r="3"/><circle cx="5" cy="7" r="2"/><circle cx="19" cy="7" r="2"/><path d="M5 20c1-4 3-6 7-6s6 2 7 6"/></svg>
  },
  {
    to: "/inventory.html",
    label: "Inventory & dispensing",
    icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M4 7h16M6 7v12h12V7M9 7V4h6v3"/><path d="M9 11h6m-6 4h6"/></svg>
  },
  {
    to: "/admin/content.html",
    label: "Website content",
    icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M4 5h16v14H4z"/><path d="M8 9h8M8 13h8M8 17h4"/></svg>
  }
];

function AdminLayout({ children, logo }) {
  const [darkMode, setDarkMode] = useState(() => localStorage.getItem("docLuiTheme") === "dark");

  const toggleTheme = () => {
    const nextDarkMode = !darkMode;
    document.documentElement.classList.toggle("dark", nextDarkMode);
    localStorage.setItem("docLuiTheme", nextDarkMode ? "dark" : "light");
    setDarkMode(nextDarkMode);
  };

  return (
    <div className="admin-layout">
      <aside className="admin-sidebar" aria-label="Admin navigation">
        <Link className="admin-sidebar-brand" to="/#home">
          <img src={logo} alt="" />
          <span>
            <strong>DOC LUI</strong>
            <small>VETERINARY CLINIC</small>
          </span>
        </Link>
        <p className="admin-sidebar-label">CLINIC ADMIN</p>
        <nav className="admin-sidebar-links">
          {adminLinks.map(item => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) => `admin-sidebar-link${isActive ? " is-active" : ""}`}
            >
              <span className="admin-sidebar-icon">{item.icon}</span>
              {item.label}
            </NavLink>
          ))}
          <Link className="admin-sidebar-link" to="/#services">
            <span className="admin-sidebar-icon">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h10"/></svg>
            </span>
            Services &amp; catalog
          </Link>
          <button
            type="button"
            className="admin-sidebar-link"
            onClick={() => window.dispatchEvent(new CustomEvent("doc-lui-open-profile"))}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><circle cx="12" cy="8" r="3.5"/><path d="M5 20a7 7 0 0 1 14 0"/></svg>
            Profile
          </button>
          <button
            type="button"
            className="admin-sidebar-link admin-sidebar-logout"
            onClick={() => window.dispatchEvent(new CustomEvent("doc-lui-open-logout"))}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M10 17l5-5-5-5M15 12H3"/><path d="M12 3h6a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-6"/></svg>
            Log out
          </button>
          <button
            type="button"
            className="admin-sidebar-theme"
            onClick={toggleTheme}
            aria-label={darkMode ? "Switch to light mode" : "Switch to dark mode"}
            aria-pressed={darkMode}
          >
            {darkMode ? (
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                <circle cx="12" cy="12" r="4" />
                <path d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42" />
              </svg>
            ) : (
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                <path d="M20.5 15.5A8.5 8.5 0 0 1 8.5 3.5 8.5 8.5 0 1 0 20.5 15.5Z" />
              </svg>
            )}
            <span>{darkMode ? "Light mode" : "Dark mode"}</span>
          </button>
        </nav>
      </aside>
      <div className="admin-content">{children}</div>
    </div>
  );
}

export default AdminLayout;
