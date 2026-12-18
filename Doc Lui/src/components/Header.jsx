import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { clearAccess, readAccess } from "../access";
import Login from "../pages/Login";
import Profile from "../pages/Profile";

function Header({ logo }) {
  const [access, setAccess] = useState(readAccess);
  const [profileOpen, setProfileOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [loginOpen, setLoginOpen] = useState(false);
  const [logoutOpen, setLogoutOpen] = useState(false);
  const [logoutBusy, setLogoutBusy] = useState(false);
  const [logoutError, setLogoutError] = useState("");
  const [notice, setNotice] = useState(null);
  const [activeSection, setActiveSection] = useState("home");
  const [darkMode, setDarkMode] = useState(() => localStorage.getItem("docLuiTheme") === "dark");
  const { pathname, hash, search, state } = useLocation();
  const navigate = useNavigate();
  const logoutDialogRef = useRef(null);

  useEffect(() => {
    const syncAccess = event => {
      setAccess(readAccess());
      if (event.detail?.notice) {
        setNotice({ message: event.detail.notice, type: "success" });
      }
    };
    window.addEventListener("doc-lui-access-changed", syncAccess);
    const openProfile = () => setProfileOpen(true);
    const openLogout = () => {
      setLogoutError("");
      setLogoutOpen(true);
    };
    window.addEventListener("doc-lui-open-profile", openProfile);
    window.addEventListener("doc-lui-open-logout", openLogout);
    return () => {
      window.removeEventListener("doc-lui-access-changed", syncAccess);
      window.removeEventListener("doc-lui-open-profile", openProfile);
      window.removeEventListener("doc-lui-open-logout", openLogout);
    };
  }, []);

  useEffect(() => {
    setAccess(readAccess());
    setMenuOpen(false);
    if (state?.authNotice) {
      setNotice({ message: state.authNotice, type: "success" });
      navigate(`${pathname}${search}${hash}`, { replace: true, state: null });
    }
  }, [pathname, hash, search, state, navigate]);

  useEffect(() => {
    const section = state?.activeSection || hash.slice(1);
    if (["home", "services", "medicines", "contact"].includes(section)) {
      setActiveSection(section);
    } else {
      setActiveSection("home");
    }
  }, [pathname, hash, state]);

  useEffect(() => {
    if (pathname !== "/" && pathname !== "/index.html") return undefined;
    const sections = ["home", "services", "medicines", "contact"]
      .map(id => document.getElementById(id))
      .filter(Boolean);
    const updateActiveSection = () => {
      let active = "home";
      for (const section of sections) {
        if (section.getBoundingClientRect().top > 120) break;
        active = section.id;
      }
      if (window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2) {
        active = "contact";
      }
      setActiveSection(active);
    };

    if (!hash) updateActiveSection();
    window.addEventListener("scroll", updateActiveSection, { passive: true });
    window.addEventListener("resize", updateActiveSection);
    return () => {
      window.removeEventListener("scroll", updateActiveSection);
      window.removeEventListener("resize", updateActiveSection);
    };
  }, [pathname, hash]);

  useEffect(() => {
    if (!notice) return undefined;
    const timer = window.setTimeout(() => setNotice(null), 4000);
    return () => window.clearTimeout(timer);
  }, [notice]);

  useEffect(() => {
    const dialog = logoutDialogRef.current;
    if (!dialog) return;
    if (logoutOpen && !dialog.open) dialog.showModal();
    if (!logoutOpen && dialog.open) dialog.close();
  }, [logoutOpen]);

  const signOut = async () => {
    setLogoutBusy(true);
    setLogoutError("");
    try {
      await clearAccess();
      setAccess(null);
      window.dispatchEvent(new CustomEvent("doc-lui-access-changed"));
      setMenuOpen(false);
      setProfileOpen(false);
      setLogoutOpen(false);
      setNotice({ message: "You have successfully logged out.", type: "success" });
      navigate("/");
    } catch (signOutError) {
      setLogoutError(signOutError instanceof Error ? signOutError.message : "Unable to log out.");
    } finally {
      setLogoutBusy(false);
    }
  };

  const toggleTheme = () => {
    const nextDarkMode = !darkMode;
    document.documentElement.classList.toggle("dark", nextDarkMode);
    localStorage.setItem("docLuiTheme", nextDarkMode ? "dark" : "light");
    setDarkMode(nextDarkMode);
  };

  return (
    <header className={`site-header${pathname === "/login.html" || loginOpen ? " site-header-login" : ""}${access?.role === "admin" ? " site-header-admin" : ""}`}>
      <nav className="nav-container" aria-label="Main navigation">
        <Link className="brand" to="/#home">
          <img src={logo} alt="Doc Lui Veterinary Clinic logo" />
          <span>
            <strong>DOC LUI</strong>
            <small>VETERINARY CLINIC</small>
          </span>
        </Link>

        {access?.role !== "admin" && (
          <div className="top-nav" aria-label="Site sections">
            <Link className={activeSection === "home" ? "active" : ""} to="/#home" aria-current={activeSection === "home" ? "location" : undefined}>Home</Link>
            <Link className={activeSection === "services" ? "active" : ""} to="/#services" aria-current={activeSection === "services" ? "location" : undefined}>Services</Link>
            <Link className={activeSection === "medicines" ? "active" : ""} to="/#medicines" aria-current={activeSection === "medicines" ? "location" : undefined}>Medicines</Link>
            <Link className={activeSection === "contact" ? "active" : ""} to="/#contact" aria-current={activeSection === "contact" ? "location" : undefined}>Contact</Link>
          </div>
        )}

        <div className="nav-actions">
          {access?.role !== "admin" && (
            <button
              className="theme-toggle"
              type="button"
              onClick={toggleTheme}
              aria-label={darkMode ? "Switch to light mode" : "Switch to dark mode"}
              aria-pressed={darkMode}
              title={darkMode ? "Switch to light mode" : "Switch to dark mode"}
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
            </button>
          )}
          {(pathname !== "/login.html" || access) && (
            access ? (
              access.role === "admin" ? null : (
              <button
                className="menu-button"
                type="button"
                onClick={() => setMenuOpen(value => !value)}
                aria-expanded={menuOpen}
                aria-controls="account-menu"
                aria-label={menuOpen ? "Close account menu" : "Open account menu"}
              >
                {menuOpen ? "×" : "☰"}
              </button>
              )
            ) : (
              <button
                className="nav-auth-button"
                type="button"
                onClick={() => setLoginOpen(true)}
                aria-haspopup="dialog"
                aria-expanded={loginOpen}
                aria-controls="login-dialog"
              >
                Log in
              </button>
            )
          )}
        </div>
      </nav>
      {menuOpen && access && (
        <div className="account-menu" id="account-menu">
          <button
            className="account-menu-item"
            type="button"
            onClick={() => {
              setMenuOpen(false);
              setProfileOpen(true);
            }}
          >
            <svg className="account-menu-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
              <circle cx="12" cy="8" r="3.5" />
              <path d="M5 20a7 7 0 0 1 14 0" />
            </svg>
            <span>Profile</span>
          </button>
          {access.role === "admin" && (
            <>
              <Link className="account-menu-item" to="/admin/pets.html">
                <svg className="account-menu-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                  <circle cx="12" cy="8" r="3.5" />
                  <path d="M5 20a7 7 0 0 1 14 0" />
                </svg>
                <span>Pet records</span>
              </Link>
              <Link className="account-menu-item" to="/admin/calendar.html">
                <svg className="account-menu-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                  <rect x="3" y="5" width="18" height="16" rx="2" />
                  <path d="M7 3v4M17 3v4M3 10h18" />
                </svg>
                <span>Appointment calendar</span>
              </Link>
              <Link className="account-menu-item" to="/inventory.html">
                <svg className="account-menu-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                  <path d="M4 7h16M6 7v12h12V7M9 7V4h6v3M9 11h6m-6 4h6" />
                </svg>
                <span>Inventory & dispensing</span>
              </Link>
            </>
          )}
          <Link className="account-menu-item" to="/requests.html">
            <svg className="account-menu-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
              <rect x="5" y="4" width="14" height="17" rx="2" />
              <path d="M9 4.5h6M9 10h6M9 14h6M9 18h3" />
            </svg>
            <span>{access.role === "admin" ? "Client Requests" : "My Requests"}</span>
          </Link>
          <button
            className="account-menu-item"
            type="button"
            onClick={() => {
              setMenuOpen(false);
              setLogoutError("");
              setLogoutOpen(true);
            }}
          >
            <svg className="account-menu-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
              <path d="M10 17l5-5-5-5M15 12H3" />
              <path d="M12 3h6a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-6" />
            </svg>
            <span>Log out</span>
          </button>
        </div>
      )}
      {!access && loginOpen && pathname !== "/login.html" && (
        <Login
          modal
          open={loginOpen}
          onClose={() => setLoginOpen(false)}
          onAuthenticated={() => {
            setAccess(readAccess());
            window.dispatchEvent(new CustomEvent("doc-lui-access-changed"));
            setLoginOpen(false);
            setNotice({ message: "You have successfully logged in.", type: "success" });
          }}
        />
      )}
      {access && <Profile open={profileOpen} onClose={() => setProfileOpen(false)} />}
      {logoutOpen && (
        <dialog
          className="logout-confirm-dialog"
          ref={logoutDialogRef}
          aria-labelledby="logout-confirm-title"
          aria-describedby="logout-confirm-description"
          onCancel={event => {
            event.preventDefault();
            if (logoutBusy) return;
            setLogoutOpen(false);
            setLogoutError("");
          }}
          onClick={event => {
            if (event.target === event.currentTarget && !logoutBusy) {
              setLogoutOpen(false);
              setLogoutError("");
            }
          }}
        >
          <button
            className="logout-confirm-close"
            type="button"
            aria-label="Close logout confirmation"
            onClick={() => {
              setLogoutOpen(false);
              setLogoutError("");
            }}
            disabled={logoutBusy}
          >
            ×
          </button>
          <div className="logout-confirm-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
              <path d="M10 17l5-5-5-5M15 12H3" />
              <path d="M12 3h6a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-6" />
            </svg>
          </div>
          <h2 id="logout-confirm-title">Confirm Logout</h2>
          <p id="logout-confirm-description">
            Are you sure you want to log out of your account? You will need to log in again to access the system.
          </p>
          {logoutError && <p className="logout-confirm-error" role="alert">{logoutError}</p>}
          <div className="logout-confirm-actions">
            <button
              className="logout-confirm-cancel"
              type="button"
              onClick={() => {
                setLogoutOpen(false);
                setLogoutError("");
              }}
              disabled={logoutBusy}
            >
              Cancel
            </button>
            <button className="logout-confirm-submit" type="button" onClick={signOut} disabled={logoutBusy}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                <path d="M10 17l5-5-5-5M15 12H3" />
                <path d="M12 3h6a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-6" />
              </svg>
              {logoutBusy ? "Logging out..." : "Log Out"}
            </button>
          </div>
        </dialog>
      )}
      {notice && (
        <div
          className={`auth-notice auth-notice-${notice.type}`}
          role={notice.type === "error" ? "alert" : "status"}
          aria-live={notice.type === "error" ? "assertive" : "polite"}
        >
          {notice.message}
        </div>
      )}
    </header>
  );
}

export default Header;
