import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api/axios";
import OfficerSidebar from "../components/OfficerSidebar";

const PAGE_SIZE = 20;
const EMPTY_PROFILE = { name: "", email: "", mobileNumber: "" };

function formatDate(value) {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : date.toLocaleDateString();
}

export default function AdminCitizens() {
  const navigate = useNavigate();
  const [citizens, setCitizens] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: PAGE_SIZE, total: 0, pages: 0 });
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [editingCitizen, setEditingCitizen] = useState(null);
  const [profile, setProfile] = useState(EMPTY_PROFILE);
  const adminName = localStorage.getItem("gramaswara_admin_name") || "Officer";

  const handleLogout = () => {
    localStorage.removeItem("gramaswara_admin_token");
    localStorage.removeItem("gramaswara_admin_name");
    navigate("/officer/login");
  };

  useEffect(() => {
    let active = true;
    const timer = window.setTimeout(() => {
      setLoading(true);
      setError("");
      api.get("/citizens", {
        params: { page, limit: PAGE_SIZE, search: search.trim() },
      })
        .then((response) => {
          if (!active) return;
          setCitizens(response.data.citizens);
          setPagination(response.data.pagination);
          if (response.data.pagination.pages > 0 && page > response.data.pagination.pages) {
            setPage(response.data.pagination.pages);
          }
        })
        .catch((requestError) => {
          if (!active) return;
          if (requestError.response?.status === 401) handleLogout();
          else setError(requestError.response?.data?.message || "Failed to load citizen accounts.");
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    }, search ? 250 : 0);

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [page, search, refreshKey]);

  const openEditor = (citizen) => {
    setEditingCitizen(citizen);
    setProfile({
      name: citizen.name,
      email: citizen.email,
      mobileNumber: citizen.mobileNumber,
    });
    setError("");
    setSuccess("");
  };

  const saveProfile = async (event) => {
    event.preventDefault();
    if (!editingCitizen) return;

    setSaving(true);
    setError("");
    setSuccess("");
    try {
      await api.patch(`/citizens/${editingCitizen._id}`, {
        name: profile.name.trim(),
        email: profile.email.trim(),
        mobileNumber: profile.mobileNumber.trim(),
      });
      setEditingCitizen(null);
      setSuccess("Citizen profile updated.");
      setRefreshKey((current) => current + 1);
    } catch (requestError) {
      if (requestError.response?.status === 401) handleLogout();
      else setError(requestError.response?.data?.message || "Failed to update citizen profile.");
    } finally {
      setSaving(false);
    }
  };

  const toggleStatus = async (citizen) => {
    const isActive = !citizen.isActive;
    if (!isActive && !window.confirm(`Suspend sign-in for ${citizen.name}?`)) return;

    setError("");
    setSuccess("");
    try {
      const response = await api.patch(`/citizens/${citizen._id}/status`, { isActive });
      setCitizens((current) => current.map((item) =>
        item._id === citizen._id ? response.data.citizen : item
      ));
      setSuccess(isActive ? "Citizen account reactivated." : "Citizen account suspended.");
    } catch (requestError) {
      if (requestError.response?.status === 401) handleLogout();
      else setError(requestError.response?.data?.message || "Failed to change account status.");
    }
  };

  return (
    <div className="officer-panel">
      <OfficerSidebar
        active="citizens"
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        onLogout={handleLogout}
        adminName={adminName}
      />

      <main className="officer-main">
        <button className="officer-menu mobile-only" onClick={() => setSidebarOpen(true)} aria-label="Open menu">☰</button>
        <div className="officer-content officer-page-content">
          <div className="officer-page-heading">
            <div>
              <span className="officer-breadcrumb">Officer / User Management</span>
              <h1>Citizen Accounts</h1>
            </div>
            <button
              className="topbar-action"
              type="button"
              onClick={() => setRefreshKey((current) => current + 1)}
              disabled={loading}
            >
              ↻ <span>Refresh</span>
            </button>
          </div>

          {error && !editingCitizen && citizens.length > 0 && <div className="panel-state panel-error" role="alert">{error}</div>}
          {success && <div className="service-save-success" role="status">{success}</div>}

          <section className="applications-panel citizen-management-panel">
            <div className="applications-toolbar">
              <div>
                <h2>Registered citizens</h2>
                <p>{pagination.total} total accounts</p>
              </div>
              <label className="search-box">
                <span aria-hidden="true">⌕</span>
                <input
                  type="search"
                  value={search}
                  onChange={(event) => {
                    setSearch(event.target.value);
                    setPage(1);
                  }}
                  placeholder="Search name, email or phone"
                  aria-label="Search citizen accounts"
                  maxLength={100}
                />
              </label>
            </div>

            {loading ? (
              <div className="panel-state" role="status">Loading citizen accounts…</div>
            ) : error && citizens.length === 0 ? (
              <div className="panel-state panel-error" role="alert">{error}</div>
            ) : citizens.length === 0 ? (
              <div className="panel-state">
                <strong>{pagination.total ? "No matching accounts" : "No citizen accounts yet"}</strong>
                <span>{pagination.total ? "Try another search." : "Registered citizens will appear here."}</span>
              </div>
            ) : (
              <div className="application-table-wrap citizen-table-wrap">
                <table className="application-table citizen-table">
                  <thead>
                    <tr>
                      <th>Citizen</th>
                      <th>Email</th>
                      <th>Mobile number</th>
                      <th>Joined</th>
                      <th>Status</th>
                      <th aria-label="Actions"></th>
                    </tr>
                  </thead>
                  <tbody>
                    {citizens.map((citizen) => (
                      <tr key={citizen._id}>
                        <td><strong>{citizen.name}</strong></td>
                        <td>{citizen.email}</td>
                        <td>{citizen.mobileNumber}</td>
                        <td>{formatDate(citizen.createdAt)}</td>
                        <td>
                          <span className={`citizen-status ${citizen.isActive ? "active" : "suspended"}`}>
                            {citizen.isActive ? "Active" : "Suspended"}
                          </span>
                        </td>
                        <td>
                          <div className="citizen-row-actions">
                            <button type="button" onClick={() => openEditor(citizen)}>Edit</button>
                            <button
                              type="button"
                              className={citizen.isActive ? "suspend-action" : ""}
                              onClick={() => toggleStatus(citizen)}
                            >
                              {citizen.isActive ? "Suspend" : "Reactivate"}
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {!loading && pagination.pages > 1 && (
              <div className="citizen-pagination">
                <span>Page {pagination.page} of {pagination.pages}</span>
                <div>
                  <button
                    className="btn btn-outline"
                    type="button"
                    disabled={page <= 1}
                    onClick={() => setPage((current) => current - 1)}
                  >
                    Previous
                  </button>
                  <button
                    className="btn btn-outline"
                    type="button"
                    disabled={page >= pagination.pages}
                    onClick={() => setPage((current) => current + 1)}
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </section>
        </div>
      </main>

      {editingCitizen && (
        <>
          <button className="citizen-management-backdrop" aria-label="Close profile editor" onClick={() => setEditingCitizen(null)} />
          <aside className="service-modal citizen-profile-modal">
            <div className="detail-header">
              <div>
                <span>Citizen account</span>
                <h2>Edit profile</h2>
              </div>
              <button onClick={() => setEditingCitizen(null)} aria-label="Close">×</button>
            </div>
            <form className="service-form" onSubmit={saveProfile}>
              {error && <div className="panel-state panel-error" role="alert">{error}</div>}
              <div className="form-grid citizen-profile-form">
                <div className="form-group">
                  <label htmlFor="citizen-name">Full name</label>
                  <input
                    id="citizen-name"
                    value={profile.name}
                    onChange={(event) => setProfile((current) => ({ ...current, name: event.target.value }))}
                    minLength={2}
                    maxLength={100}
                    required
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="citizen-email">Email address</label>
                  <input
                    id="citizen-email"
                    type="email"
                    value={profile.email}
                    onChange={(event) => setProfile((current) => ({ ...current, email: event.target.value }))}
                    maxLength={254}
                    required
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="citizen-mobile">Mobile number</label>
                  <input
                    id="citizen-mobile"
                    type="tel"
                    value={profile.mobileNumber}
                    onChange={(event) => setProfile((current) => ({ ...current, mobileNumber: event.target.value }))}
                    maxLength={24}
                    required
                  />
                </div>
              </div>
              <button className="btn btn-primary service-save" type="submit" disabled={saving}>
                {saving ? "Saving…" : "Save profile"}
              </button>
            </form>
          </aside>
        </>
      )}
    </div>
  );
}
