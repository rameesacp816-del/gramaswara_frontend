import { useEffect, useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import citizenApi from "../api/citizen";
import strings from "../i18n/strings";

export default function Navbar({ lang, setLang }) {
  const t = strings[lang];
  const navigate = useNavigate();
  const [citizen, setCitizen] = useState(null);
  const [accountError, setAccountError] = useState("");

  useEffect(() => {
    let active = true;
    citizenApi
      .get("/auth/citizen/me")
      .then((response) => {
        if (active) setCitizen(response.data.citizen);
      })
      .catch((error) => {
        if (active && error.response?.status !== 401) {
          setAccountError("Account status is temporarily unavailable.");
        }
      });
    return () => {
      active = false;
    };
  }, []);

  const handleLogout = async () => {
    setAccountError("");
    try {
      await citizenApi.post("/auth/citizen/logout");
      setCitizen(null);
      navigate("/");
    } catch {
      setAccountError("Could not sign out. Please try again.");
    }
  };

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <NavLink to="/" className="brand">
          <span className="brand-mark">🌾</span>
          <span className={lang === "ml" ? "ml-text" : ""}>{t.appName}</span>
        </NavLink>

        <nav className="nav-links">
          <NavLink to="/" end className={({ isActive }) => `nav-link${isActive ? " active" : ""}`}>
            {t.navHome}
          </NavLink>
          <NavLink to="/services" className={({ isActive }) => `nav-link${isActive ? " active" : ""}`}>
            {t.navServices}
          </NavLink>
          <NavLink to="/assistant" className={({ isActive }) => `nav-link${isActive ? " active" : ""}`}>
            {t.navAssistant}
          </NavLink>
          <NavLink to="/track" className={({ isActive }) => `nav-link${isActive ? " active" : ""}`}>
            {t.navTrack}
          </NavLink>
          <NavLink to="/officer/login" className={({ isActive }) => `nav-link${isActive ? " active" : ""}`}>
            {t.navAdmin}
          </NavLink>

          {citizen ? (
            <>
              <Link to="/dashboard" className="nav-link citizen-nav-account">
                {citizen.name}
              </Link>
              <button type="button" className="nav-link citizen-nav-logout" onClick={handleLogout}>
                Log out
              </button>
            </>
          ) : (
            <Link to="/login" className="nav-link citizen-nav-login">Citizen Login</Link>
          )}

          <div className="lang-toggle">
            <button className={lang === "en" ? "active" : ""} onClick={() => setLang("en")}>
              EN
            </button>
            <button className={lang === "ml" ? "active" : ""} onClick={() => setLang("ml")}>
              മല
            </button>
          </div>
        </nav>
      </div>
      {accountError && <p className="navbar-account-error" role="status">{accountError}</p>}
    </header>
  );
}
