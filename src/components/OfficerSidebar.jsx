import { useNavigate } from "react-router-dom";

const NAV_ITEMS = [
  { id: "dashboard", label: "Dashboard", path: "/officer/dashboard", icon: "▦" },
  { id: "applications", label: "Applications", path: "/officer/applications", icon: "▤" },
  { id: "services", label: "Services", path: "/officer/services", icon: "◆" },
  { id: "categories", label: "Categories", path: "/officer/categories", icon: "◇" },
  { id: "fees", label: "Fee Management", path: "/officer/fees", icon: "₹" },
  { id: "revenue", label: "Revenue", path: "/officer/revenue", icon: "↗" },
  { id: "citizens", label: "User Management", path: "/officer/citizens", icon: "♙" },
];

export default function OfficerSidebar({
  active,
  open,
  onClose,
  onLogout,
  adminName,
}) {
  const navigate = useNavigate();

  const goTo = (path) => {
    onClose();
    navigate(path);
  };

  return (
    <>
      {open && (
        <button
          className="panel-backdrop"
          aria-label="Close menu"
          onClick={onClose}
        />
      )}
      <aside className={`officer-sidebar${open ? " open" : ""}`}>
        <div className="officer-brand">
          <span className="officer-brand-mark">🌾</span>
          <div>
            <strong>Gramaswara</strong>
            <small>Officer Panel</small>
          </div>
        </div>

        <nav className="officer-nav" aria-label="Officer navigation">
          {NAV_ITEMS.map((item) => (
            <button
              key={item.id}
              className={active === item.id ? "active" : ""}
              aria-current={active === item.id ? "page" : undefined}
              onClick={() => goTo(item.path)}
            >
              <span>{item.icon}</span>
              {item.label}
            </button>
          ))}
        </nav>

        <div className="officer-profile">
          <div className="officer-avatar">{adminName.charAt(0).toUpperCase()}</div>
          <div>
            <strong>{adminName}</strong>
            <small>Village Officer</small>
          </div>
          <button onClick={onLogout} title="Logout" aria-label="Logout">⏻</button>
        </div>
      </aside>
    </>
  );
}
