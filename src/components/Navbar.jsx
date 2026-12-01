import { useEffect, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import citizenApi from "../api/citizen";
import strings from "../i18n/strings";

export default function Navbar({ lang, setLang, citizen, setCitizen }) {
  const t = strings[lang];
  const navigate = useNavigate();
  const location = useLocation();
  const [accountError, setAccountError] = useState("");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!mobileMenuOpen) return undefined;
    const closeOnEscape = (event) => {
      if (event.key === "Escape") setMobileMenuOpen(false);
    };
    document.addEventListener("keydown", closeOnEscape);
    return () => document.removeEventListener("keydown", closeOnEscape);
  }, [mobileMenuOpen]);

  useEffect(() => {
    if (citizen) return undefined;
    let active = true;
    citizenApi
      .get("/auth/citizen/me")
      .then((response) => {
        if (active) {
          setAccountError("");
          setCitizen(response.data.citizen);
        }
      })
      .catch((error) => {
        if (active && error.response?.status === 401) {
          setCitizen(null);
        } else if (active) {
          setAccountError(lang === "ml" ? "അക്കൗണ്ട് വിവരം ഇപ്പോൾ ലഭ്യമല്ല." : "Account status is temporarily unavailable.");
        }
      });
    return () => {
      active = false;
    };
  }, [citizen, lang, setCitizen]);

  const handleLogout = async () => {
    setAccountError("");
    try {
      await citizenApi.post("/auth/citizen/logout");
      setCitizen(null);
      navigate("/");
    } catch {
      setAccountError(lang === "ml" ? "ലോഗ്ഔട്ട് ചെയ്യാനായില്ല. വീണ്ടും ശ്രമിക്കുക." : "Could not sign out. Please try again.");
    }
  };

  const closeMenu = () => setMobileMenuOpen(false);

  return (
    <header className={`navbar${lang === "ml" ? " ml-text" : ""}`}>
      <div className="navbar-inner">
        <NavLink to="/" className="brand" onClick={closeMenu}>
          <span className="brand-mark">🌾</span>
          <span className={lang === "ml" ? "ml-text" : ""}>{t.appName}</span>
        </NavLink>

        <button
          type="button"
          className="navbar-menu-toggle"
          aria-expanded={mobileMenuOpen}
          aria-controls="public-primary-navigation"
          aria-label={mobileMenuOpen ? t.navMenuClose : t.navMenuOpen}
          onClick={() => setMobileMenuOpen((open) => !open)}
        >
          <span />
          <span />
          <span />
        </button>

        <nav
          className={`nav-links${mobileMenuOpen ? " nav-links--open" : ""}`}
          id="public-primary-navigation"
          aria-label={lang === "ml" ? "പ്രധാന നാവിഗേഷൻ" : "Main navigation"}
        >
          <NavLink to="/services" onClick={closeMenu} className={({ isActive }) => `nav-link${isActive ? " active" : ""}`}>
            {t.navServices}
          </NavLink>
          <NavLink to="/assistant" onClick={closeMenu} className={({ isActive }) => `nav-link${isActive ? " active" : ""}`}>
            {t.navAssistant}
          </NavLink>
          <NavLink to="/track" onClick={closeMenu} className={({ isActive }) => `nav-link${isActive ? " active" : ""}`}>
            {t.navTrack}
          </NavLink>
          <NavLink to="/contact" onClick={closeMenu} className={({ isActive }) => `nav-link nav-contact-link${isActive ? " active" : ""}`}>
            <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
              <path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.4 19.4 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 2 .7 2.9a2 2 0 0 1-.5 2.1L8 9.9a16 16 0 0 0 6 6l1.2-1.3a2 2 0 0 1 2.1-.5c.9.3 1.9.6 2.9.7a2 2 0 0 1 1.8 2.1Z" />
            </svg>
            {t.navContact}
          </NavLink>
          <NavLink to="/faq" onClick={closeMenu} className={({ isActive }) => `nav-link${isActive ? " active" : ""}`}>
            {t.navFaq}
          </NavLink>

          {citizen ? (
            <>
              <Link to="/dashboard" onClick={closeMenu} className="nav-link citizen-nav-account">
                {citizen.name}
              </Link>
              <button type="button" className="nav-link citizen-nav-logout" onClick={() => { closeMenu(); handleLogout(); }}>
                {t.navLogout}
              </button>
            </>
          ) : (
            <Link to="/login" onClick={closeMenu} className="nav-link citizen-nav-login">{t.navCitizenLogin}</Link>
          )}

          <div className="lang-toggle" role="group" aria-label={lang === "ml" ? "ഭാഷ തിരഞ്ഞെടുക്കുക" : "Choose language"}>
            <button type="button" className={lang === "en" ? "active" : ""} aria-pressed={lang === "en"} onClick={() => setLang("en")}>
              English
            </button>
            <button type="button" className={lang === "ml" ? "active" : ""} aria-pressed={lang === "ml"} onClick={() => setLang("ml")}>
              മലയാളം
            </button>
          </div>
        </nav>
      </div>
      {accountError && <p className="navbar-account-error" role="status">{accountError}</p>}
    </header>
  );
}
