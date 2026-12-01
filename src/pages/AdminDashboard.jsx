import { useCallback, useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import api from "../api/axios";
import OfficerSidebar from "../components/OfficerSidebar";

const STATUS_OPTIONS = ["Pending Verification", "Verified", "Submitted", "Rejected"];
const APPLICATION_FILTER_STATUS_OPTIONS = [
  "Pending Verification",
  "Verified",
  "Under Processing",
  "Documents Required",
  "Approved",
  "Rejected",
  "Completed",
  "Submitted",
];
const STATUS_CLASS = {
  "Pending Verification": "pending",
  Verified: "verified",
  Submitted: "submitted",
  "Under Processing": "processing",
  "Documents Required": "documents-required",
  Approved: "approved",
  Rejected: "rejected",
  Completed: "completed",
};

const ANALYTICS_METRICS = [
  { key: "total", label: "Total Applications" },
  { key: "submitted", label: "Submitted", status: "Submitted" },
  { key: "pending", label: "Pending Verification", status: "Pending Verification" },
  { key: "verified", label: "Verified", status: "Verified" },
  { key: "rejected", label: "Rejected", status: "Rejected" },
];

const DATE_FILTERS = [
  { value: "today", label: "Today" },
  { value: "week", label: "This Week" },
  { value: "month", label: "This Month" },
  { value: "all", label: "All Time" },
];

function getDateFilterStart(filter) {
  const start = new Date();
  start.setHours(0, 0, 0, 0);

  if (filter === "week") {
    const daysSinceMonday = (start.getDay() + 6) % 7;
    start.setDate(start.getDate() - daysSinceMonday);
  } else if (filter === "month") {
    start.setDate(1);
  }

  return filter === "all" ? null : start;
}

function getCitizenName(application) {
  const answers = application.answers;
  if (!answers || typeof answers !== "object") return "—";

  const preferredKeys = [
    "full_name",
    "applicant_name",
    "citizen_name",
    "fullName",
    "applicantName",
    "name",
    "beneficiary_name",
    "child_name",
    "deceased_name",
  ];
  for (const key of preferredKeys) {
    const value = answers[key];
    if (typeof value === "string" && value.trim()) return value.trim();
  }

  const namedAnswer = Object.entries(answers).find(([key, value]) =>
    /^(applicant|citizen|full)_?name$/i.test(key.replace(/[-\s]/g, "_")) &&
    typeof value === "string" &&
    value.trim()
  );
  return namedAnswer ? namedAnswer[1].trim() : "—";
}

function smoothLinePath(points) {
  if (!points.length) return "";
  return points.reduce((path, point, index) => {
    if (index === 0) return `M ${point.x} ${point.y}`;

    const previous = points[index - 1];
    const previousPrevious = points[index - 2] || previous;
    const next = points[index + 1] || point;
    const controlOne = {
      x: previous.x + (point.x - previousPrevious.x) / 6,
      y: previous.y + (point.y - previousPrevious.y) / 6,
    };
    const controlTwo = {
      x: point.x - (next.x - previous.x) / 6,
      y: point.y - (next.y - previous.y) / 6,
    };
    return `${path} C ${controlOne.x} ${controlOne.y}, ${controlTwo.x} ${controlTwo.y}, ${point.x} ${point.y}`;
  }, "");
}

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
  const [analyticsDateFilter, setAnalyticsDateFilter] = useState("all");
  const [analyticsMetric, setAnalyticsMetric] = useState("total");
  const [hoveredMetric, setHoveredMetric] = useState(null);
  const adminName = localStorage.getItem("gramaswara_admin_name") || "Officer";

  const handleLogout = useCallback(() => {
    localStorage.removeItem("gramaswara_admin_token");
    localStorage.removeItem("gramaswara_admin_name");
    navigate("/officer/login");
  }, [navigate]);

  const openApplications = (status = "") => {
    setSidebarOpen(false);
    navigate("/officer/applications", { state: status ? { status } : null });
  };

  const load = useCallback((silent = false) => {
    if (!silent) setLoading(true);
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
      .finally(() => {
        if (!silent) setLoading(false);
      });
  }, [handleLogout, statusFilter]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (view !== "dashboard") return undefined;
    const intervalId = window.setInterval(() => load(true), 15_000);
    return () => window.clearInterval(intervalId);
  }, [load, view]);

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

  const dateFilteredApplications = useMemo(() => {
    const start = getDateFilterStart(analyticsDateFilter);
    if (!start) return applications;
    return applications.filter((app) => {
      const createdAt = new Date(app.createdAt);
      return !Number.isNaN(createdAt.getTime()) && createdAt >= start;
    });
  }, [analyticsDateFilter, applications]);

  const analyticsCounts = useMemo(() => {
    const result = {
      total: dateFilteredApplications.length,
      submitted: 0,
      pending: 0,
      verified: 0,
      rejected: 0,
    };
    dateFilteredApplications.forEach((app) => {
      if (app.status === "Submitted") result.submitted += 1;
      if (app.status === "Pending Verification") result.pending += 1;
      if (app.status === "Verified") result.verified += 1;
      if (app.status === "Rejected") result.rejected += 1;
    });
    return result;
  }, [dateFilteredApplications]);

  const selectedMetric = ANALYTICS_METRICS.find((metric) => metric.key === analyticsMetric);
  const analyticsApplications = dateFilteredApplications.filter((app) =>
    !selectedMetric?.status || app.status === selectedMetric.status
  );
  const graphMax = Math.max(1, ...ANALYTICS_METRICS.map((metric) => analyticsCounts[metric.key]));
  const chartPoints = ANALYTICS_METRICS.map((metric, index) => ({
    ...metric,
    value: analyticsCounts[metric.key],
    x: 70 + index * 185,
    y: 218 - (analyticsCounts[metric.key] / graphMax) * 166,
  }));
  const hoveredMetricData = chartPoints.find((point) => point.key === hoveredMetric);
  const graphPath = smoothLinePath(chartPoints);
  const graphTicks = [...new Set([0, Math.round(graphMax / 2), graphMax])].sort((a, b) => a - b);

  return (
    <div className="officer-panel">
      <OfficerSidebar
        active={view === "applications" ? "applications" : "dashboard"}
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        onLogout={handleLogout}
        adminName={adminName}
      />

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
            <>
              {error && <div className="panel-state panel-error" role="alert">{error}</div>}

              <section className="applications-panel application-analytics-panel">
                <div className="analytics-heading">
                  <div>
                    <h2>Application Analytics</h2>
                    <p>Application counts by current status</p>
                  </div>
                  <label className="analytics-date-filter">
                    <span>Date range</span>
                    <select
                      value={analyticsDateFilter}
                      onChange={(event) => setAnalyticsDateFilter(event.target.value)}
                      aria-label="Filter analytics by date range"
                    >
                      {DATE_FILTERS.map((filter) => (
                        <option key={filter.value} value={filter.value}>{filter.label}</option>
                      ))}
                    </select>
                  </label>
                </div>

                <div className="analytics-chart-wrap">
                  {loading && applications.length === 0 ? (
                    <div className="analytics-state" role="status">Loading application analytics…</div>
                  ) : error && applications.length === 0 ? (
                    <div className="analytics-state" role="alert">Application analytics could not be loaded.</div>
                  ) : (
                    <>
                      {hoveredMetricData && (
                        <div
                          className="analytics-tooltip"
                          role="status"
                          style={{ left: `${Math.min(83, Math.max(17, 8 + chartPoints.findIndex((point) => point.key === hoveredMetric) * 21))}%` }}
                        >
                          <strong>{hoveredMetricData.label}</strong>
                          <span>{hoveredMetricData.value} applications</span>
                        </div>
                      )}
                      <svg
                        className="application-analytics-chart"
                        viewBox="0 0 880 290"
                        role="group"
                        aria-label="Interactive line graph of total applications and application status counts"
                      >
                        {graphTicks.map((tick) => {
                          const y = 218 - (tick / graphMax) * 166;
                          return (
                            <g key={tick} className="analytics-gridline">
                              <line x1="58" x2="822" y1={y} y2={y} />
                              <text x="44" y={y + 4} textAnchor="end">{tick}</text>
                            </g>
                          );
                        })}
                        <line className="analytics-axis" x1="58" x2="822" y1="218" y2="218" />
                        <path className="analytics-line" d={graphPath} />
                        {chartPoints.map((point) => {
                          const labelLines = point.label === "Total Applications"
                            ? ["Total", "Applications"]
                            : point.label === "Pending Verification"
                              ? ["Pending", "Verification"]
                              : [point.label];
                          return (
                            <g key={point.key}>
                              <g
                                className={`analytics-point${analyticsMetric === point.key ? " selected" : ""}`}
                                role="button"
                                tabIndex={0}
                                aria-label={`${point.label}: ${point.value} applications. Select to view records.`}
                                aria-pressed={analyticsMetric === point.key}
                                onClick={() => setAnalyticsMetric(point.key)}
                                onKeyDown={(event) => {
                                  if (event.key === "Enter" || event.key === " ") {
                                    event.preventDefault();
                                    setAnalyticsMetric(point.key);
                                  }
                                }}
                                onMouseEnter={() => setHoveredMetric(point.key)}
                                onMouseLeave={() => setHoveredMetric(null)}
                                onFocus={() => setHoveredMetric(point.key)}
                                onBlur={() => setHoveredMetric(null)}
                              >
                                <title>{point.label}: {point.value} applications</title>
                                <circle className="analytics-point-hit-area" cx={point.x} cy={point.y} r="22" />
                                <circle className="analytics-point-outer" cx={point.x} cy={point.y} r="8" />
                                <circle className="analytics-point-inner" cx={point.x} cy={point.y} r="4" />
                              </g>
                              <text className="analytics-count-label" x={point.x} y={point.y - 15} textAnchor="middle">
                                {point.value}
                              </text>
                              <text className="analytics-category-label" x={point.x} y="246" textAnchor="middle">
                                {labelLines.map((line, lineIndex) => (
                                  <tspan key={line} x={point.x} dy={lineIndex === 0 ? 0 : 14}>{line}</tspan>
                                ))}
                              </text>
                            </g>
                          );
                        })}
                      </svg>
                    </>
                  )}
                </div>

                <div className="analytics-records">
                  <div className="analytics-records-heading">
                    <div>
                      <h3>{selectedMetric?.label || "Applications"}</h3>
                      <p>{analyticsApplications.length} matching applications</p>
                    </div>
                  </div>
                  {loading && applications.length === 0 ? (
                    <div className="analytics-state">Loading application records…</div>
                  ) : error && applications.length === 0 ? (
                    <div className="analytics-state" role="alert">Application records could not be loaded.</div>
                  ) : analyticsApplications.length === 0 ? (
                    <div className="analytics-state">No applications found for this selection.</div>
                  ) : (
                    <div className="analytics-table-wrap">
                      <table className="analytics-table">
                        <thead>
                          <tr>
                            <th>Application ID</th>
                            <th>Citizen Name</th>
                            <th>Service Name</th>
                            <th>Submission Date</th>
                            <th>Current Status</th>
                            <th aria-label="Actions"></th>
                          </tr>
                        </thead>
                        <tbody>
                          {analyticsApplications.map((app) => (
                            <tr key={app._id}>
                              <td><strong className="app-id">{app.applicationId}</strong></td>
                              <td>{getCitizenName(app)}</td>
                              <td>{lang === "ml" ? app.serviceName_ml || app.serviceName_en : app.serviceName_en}</td>
                              <td>{app.createdAt ? new Date(app.createdAt).toLocaleString() : "—"}</td>
                              <td><span className={`status-pill ${STATUS_CLASS[app.status] || ""}`}>{app.status}</span></td>
                              <td>
                                <button
                                  type="button"
                                  className="analytics-view-button"
                                  onClick={() => setSelected(app)}
                                  aria-label={`View application ${app.applicationId}`}
                                >
                                  View
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </section>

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
            </>
          ) : (
            <section className="applications-panel application-records-panel">
              <div className="applications-toolbar">
                <div className="application-records-title">
                  <h2>Application records</h2>
                  <p>{filteredApplications.length} records shown</p>
                </div>
                <div className="applications-controls">
                  <label className="search-box officer-list-search">
                    <svg className="officer-list-search-icon" viewBox="0 0 24 24" aria-hidden="true">
                      <circle cx="10.8" cy="10.8" r="6.8" />
                      <path d="m16 16 4.2 4.2" />
                    </svg>
                    <input
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      placeholder="Search applications..."
                      aria-label="Search applications"
                    />
                  </label>
                  <select
                    className="panel-select"
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                  >
                    <option value="">All statuses</option>
                    {APPLICATION_FILTER_STATUS_OPTIONS.map((status) => <option key={status} value={status}>{status}</option>)}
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
                      </tr>
                    </thead>
                    <tbody>
                      {filteredApplications.map((app) => (
                        <tr
                          key={app._id}
                          className="application-row-clickable"
                          tabIndex={0}
                          role="link"
                          aria-label={`Open application ${app.applicationId}`}
                          onClick={() => navigate(`/officer/applications/${encodeURIComponent(app.applicationId || app._id)}`)}
                          onKeyDown={(event) => {
                            if (event.key === "Enter" || event.key === " ") {
                              event.preventDefault();
                              navigate(`/officer/applications/${encodeURIComponent(app.applicationId || app._id)}`);
                            }
                          }}
                        >
                          <td><strong className="app-id">{app.applicationId}</strong></td>
                          <td>{lang === "ml" ? app.serviceName_ml || app.serviceName_en : app.serviceName_en}</td>
                          <td>{app.callerPhone || "—"}</td>
                          <td>{new Date(app.createdAt).toLocaleDateString()}</td>
                          <td><span className={`status-pill ${STATUS_CLASS[app.status] || ""}`}>{app.status}</span></td>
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
                {selected.payment && (
                  <>
                    <div>
                      <dt>Payment</dt>
                      <dd>{selected.payment.status === "paid" ? "Paid" : "Not required"}</dd>
                    </div>
                    {selected.payment.status === "paid" && (
                      <>
                        <div>
                          <dt>Amount</dt>
                          <dd>₹{(selected.payment.amountPaise / 100).toFixed(2)}</dd>
                        </div>
                        <div><dt>Razorpay payment ID</dt><dd>{selected.payment.paymentId}</dd></div>
                      </>
                    )}
                  </>
                )}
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
