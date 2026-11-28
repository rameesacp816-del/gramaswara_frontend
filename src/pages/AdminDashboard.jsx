import { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import api from "../api/axios";

const STATUS_OPTIONS = ["Pending Verification", "Verified", "Submitted", "Rejected"];
const STATUS_CLASS = {
  "Pending Verification": "pending",
  Verified: "verified",
  Submitted: "submitted",
  Rejected: "rejected",
};

export default function AdminDashboard({ lang, view = "dashboard" }) {
  const navigate = useNavigate();
  const location = useLocation();
  const [applications, setApplications] = useState([]);
  const [statusFilter, setStatusFilter] = useState(location.state?.status || "");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selected, setSelected] = useState(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const adminName = localStorage.getItem("gramaswara_admin_name") || "Officer";

  const handleLogout = () => {
    localStorage.removeItem("gramaswara_admin_token");
    localStorage.removeItem("gramaswara_admin_name");
    navigate("/officer/login");
  };

  const openApplications = (status = "") => {
    setSidebarOpen(false);
    navigate("/officer/applications", { state: status ? { status } : null });
  };

  const load = () => {
    setLoading(true);
    setError("");
    api
      .get("/applications", { params: statusFilter ? { status: statusFilter } : {} })
      .then((res) => {
        setApplications(res.data);
        setSelected((current) =>
          current ? res.data.find((app) => app._id === current._id) || null : null
        );
      })
      .catch((err) => {
        if (err.response?.status === 401) handleLogout();
        else setError("Failed to load applications.");
      })
      .finally(() => setLoading(false));
  };

  useEffect(load, [statusFilter]);

  useEffect(() => {
    setStatusFilter(location.state?.status || "");
  }, [location.state]);

  const updateStatus = async (id, status) => {
    try {
      await api.patch(`/applications/${id}/status`, { status });
      load();
    } catch {
      alert("Failed to update status.");
    }
  };

  const filteredApplications = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return applications;
    return applications.filter((app) =>
      [app.applicationId, app.serviceName_en, app.serviceName_ml, app.callerPhone]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(term))
    );
  }, [applications, search]);

  const counts = useMemo(() => {
    const result = {
      total: applications.length,
      pending: 0,
      verified: 0,
      submitted: 0,
      rejected: 0,
    };
    applications.forEach((app) => {
      if (app.status === "Pending Verification") result.pending += 1;
      if (app.status === "Verified") result.verified += 1;
      if (app.status === "Submitted") result.submitted += 1;
      if (app.status === "Rejected") result.rejected += 1;
    });
    return result;
  }, [applications]);

  return (
    <div className="officer-panel">
      {sidebarOpen && <button className="panel-backdrop" aria-label="Close menu" onClick={() => setSidebarOpen(false)} />}

      <aside className={`officer-sidebar${sidebarOpen ? " open" : ""}`}>
        <div className="officer-brand">
          <span className="officer-brand-mark">🌾</span>
          <div>
            <strong>Gramaswara</strong>
            <small>Officer Panel</small>
          </div>
        </div>

        <nav className="officer-nav" aria-label="Officer navigation">
          <button className={view === "dashboard" ? "active" : ""} onClick={() => navigate("/officer/dashboard")}>
            <span>▦</span> Dashboard
          </button>
          <button className={view === "applications" ? "active" : ""} onClick={() => openApplications("")}>
            <span>▤</span> Applications
          </button>
          <button onClick={() => navigate("/officer/services")}><span>◆</span> Services</button>
        </nav>

        <div className="officer-profile">
          <div className="officer-avatar">{adminName.charAt(0).toUpperCase()}</div>
          <div>
            <strong>{adminName}</strong>
            <small>Village Officer</small>
          </div>
          <button onClick={handleLogout} title="Logout" aria-label="Logout">⏻</button>
        </div>
      </aside>

      <main className="officer-main">
        <button className="officer-menu mobile-only" onClick={() => setSidebarOpen(true)} aria-label="Open menu">☰</button>

        <div className="officer-content officer-page-content">
          {view === "dashboard" && (
            <div className="officer-page-heading">
              <div>
                <span className="officer-breadcrumb">Officer / Dashboard</span>
                <h1>Overview</h1>
              </div>
              <button className="topbar-action" onClick={load} title="Refresh">↻ <span>Refresh</span></button>
            </div>
          )}

          {view === "applications" && (
            <div className="officer-page-heading">
              <div>
                <span className="officer-breadcrumb">Officer / Applications</span>
                <h1>Applications</h1>
              </div>
              <button className="topbar-action" onClick={load} title="Refresh">↻ <span>Refresh</span></button>
            </div>
          )}

          <div className="stat-grid">
            <article className="stat-card" onClick={() => openApplications("") }>
              <div className="stat-icon green">▦</div>
              <div><span>Total applications</span><strong>{counts.total}</strong></div>
            </article>
            <article className="stat-card" onClick={() => openApplications("Pending Verification")}>
              <div className="stat-icon amber">◷</div>
              <div><span>Pending verification</span><strong>{counts.pending}</strong></div>
            </article>
            <article className="stat-card" onClick={() => openApplications("Verified")}>
              <div className="stat-icon blue">✓</div>
              <div><span>Verified</span><strong>{counts.verified}</strong></div>
            </article>
            <article className="stat-card" onClick={() => openApplications("Rejected")}>
              <div className="stat-icon red">×</div>
              <div><span>Rejected</span><strong>{counts.rejected}</strong></div>
            </article>
          </div>

          {view === "dashboard" ? (
            <div className="dashboard-grid">
              <section className="applications-panel dashboard-status-panel">
                <div className="applications-toolbar">
                  <div>
                    <h2>Application overview</h2>
                    <p>Current status distribution</p>
                  </div>
                </div>
                <div className="status-overview">
                  <div
                    className="status-donut"
                    style={{
                      background: `conic-gradient(#c68a2e 0 ${counts.total ? (counts.pending / counts.total) * 100 : 0}%, #397395 ${counts.total ? (counts.pending / counts.total) * 100 : 0}% ${counts.total ? ((counts.pending + counts.verified) / counts.total) * 100 : 0}%, #28704f ${counts.total ? ((counts.pending + counts.verified) / counts.total) * 100 : 0}% ${counts.total ? ((counts.pending + counts.verified + counts.submitted) / counts.total) * 100 : 0}%, #b75248 ${counts.total ? ((counts.pending + counts.verified + counts.submitted) / counts.total) * 100 : 0}% 100%)`
                    }}
                  >
                    <div><strong>{counts.total}</strong><span>Applications</span></div>
                  </div>
                  <div className="status-bars">
                    {[
                      ["Pending", counts.pending, "#c68a2e", "Pending Verification"],
                      ["Verified", counts.verified, "#397395", "Verified"],
                      ["Submitted", counts.submitted, "#28704f", "Submitted"],
                      ["Rejected", counts.rejected, "#b75248", "Rejected"],
                    ].map(([label, value, color, status]) => (
                      <button key={label} onClick={() => openApplications(status)}>
                        <div className="status-bar-label"><span>{label}</span><strong>{value}</strong></div>
                        <div className="status-bar-track"><span style={{ width: `${counts.total ? (value / counts.total) * 100 : 0}%`, background: color }} /></div>
                      </button>
                    ))}
                  </div>
                </div>
              </section>

              <section className="applications-panel recent-panel">
                <div className="applications-toolbar">
                  <div>
                    <h2>Recent applications</h2>
                    <p>Latest submitted records</p>
                  </div>
                  <button className="text-action" onClick={() => openApplications("")}>View all</button>
                </div>
                {applications.length === 0 ? (
                  <div className="panel-state"><strong>No applications yet</strong></div>
                ) : (
                  <div className="recent-list">
                    {applications.slice(0, 6).map((app) => (
                      <button key={app._id} onClick={() => setSelected(app)}>
                        <div className="recent-app-icon">{app.applicationId?.charAt(0) || "A"}</div>
                        <div className="recent-app-main">
                          <strong>{app.applicationId}</strong>
                          <span>{lang === "ml" ? app.serviceName_ml || app.serviceName_en : app.serviceName_en}</span>
                        </div>
                        <span className={`status-pill ${STATUS_CLASS[app.status]}`}>{app.status}</span>
                      </button>
                    ))}
                  </div>
                )}
              </section>
            </div>
          ) : (
            <section className="applications-panel">
              <div className="applications-toolbar">
                <div>
                  <h2>Application records</h2>
                  <p>{filteredApplications.length} records shown</p>
                </div>
                <div className="applications-controls">
                  <label className="search-box">
                    <span>⌕</span>
                    <input
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      placeholder="Search applications"
                    />
                  </label>
                  <select
                    className="panel-select"
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                  >
                    <option value="">All statuses</option>
                    {STATUS_OPTIONS.map((status) => <option key={status} value={status}>{status}</option>)}
                  </select>
                </div>
              </div>

              {loading && <div className="panel-state">Loading applications…</div>}
              {error && <div className="panel-state panel-error">{error}</div>}

              {!loading && !error && filteredApplications.length === 0 && (
                <div className="panel-state">
                  <div className="empty-icon">⌕</div>
                  <strong>No applications found</strong>
                  <span>Try changing the search or status filter.</span>
                </div>
              )}

              {!loading && filteredApplications.length > 0 && (
                <div className="application-table-wrap">
                  <table className="application-table">
                    <thead>
                      <tr>
                        <th>Application ID</th>
                        <th>Service</th>
                        <th>Phone</th>
                        <th>Submitted</th>
                        <th>Status</th>
                        <th aria-label="Actions"></th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredApplications.map((app) => (
                        <tr key={app._id} onClick={() => setSelected(app)}>
                          <td><strong className="app-id">{app.applicationId}</strong></td>
                          <td>{lang === "ml" ? app.serviceName_ml || app.serviceName_en : app.serviceName_en}</td>
                          <td>{app.callerPhone || "—"}</td>
                          <td>{new Date(app.createdAt).toLocaleDateString()}</td>
                          <td><span className={`status-pill ${STATUS_CLASS[app.status]}`}>{app.status}</span></td>
                          <td>
                            <button className="row-action" onClick={(e) => { e.stopPropagation(); setSelected(app); }}>›</button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          )}
        </div>
      </main>

      {selected && (
        <>
          <button className="detail-backdrop" aria-label="Close details" onClick={() => setSelected(null)} />
          <aside className="application-detail">
            <div className="detail-header">
              <div>
                <span>Application</span>
                <h2>{selected.applicationId}</h2>
              </div>
              <button onClick={() => setSelected(null)} aria-label="Close">×</button>
            </div>
            <div className="detail-body">
              <span className={`status-pill ${STATUS_CLASS[selected.status]}`}>{selected.status}</span>
              <dl>
                <div><dt>Service</dt><dd>{lang === "ml" ? selected.serviceName_ml || selected.serviceName_en : selected.serviceName_en}</dd></div>
                <div><dt>Phone</dt><dd>{selected.callerPhone || "—"}</dd></div>
                <div><dt>Submitted</dt><dd>{new Date(selected.createdAt).toLocaleString()}</dd></div>
                {selected.answers && Object.entries(selected.answers).map(([key, value]) => (
                  <div key={key}><dt>{key}</dt><dd>{String(value)}</dd></div>
                ))}
              </dl>
            </div>
            <div className="detail-footer">
              <label htmlFor="detail-status">Update status</label>
              <select
                id="detail-status"
                className="panel-select"
                value={selected.status}
                onChange={(e) => updateStatus(selected._id, e.target.value)}
              >
                {STATUS_OPTIONS.map((status) => <option key={status} value={status}>{status}</option>)}
              </select>
            </div>
          </aside>
        </>
      )}
    </div>
  );
}
