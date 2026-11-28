import { NavLink } from "react-router-dom";
import strings from "../i18n/strings";

export default function Navbar({ lang, setLang }) {
  const t = strings[lang];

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
    </header>
  );
}
