import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api/axios";
import OfficerSidebar from "../components/OfficerSidebar";

const EMPTY_FILTERS = { search: "", from: "", to: "", serviceKey: "" };
const PAGE_SIZE = 25;

function formatAmount(amountPaise) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format((amountPaise || 0) / 100);
}

function formatDate(value) {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : date.toLocaleString();
}

export default function AdminRevenue({ lang }) {
  const navigate = useNavigate();
  const [transactions, setTransactions] = useState([]);
  const [summary, setSummary] = useState({
    capturedCount: 0,
    totalPaise: 0,
    liveCount: 0,
    livePaise: 0,
    testCount: 0,
    testPaise: 0,
    unclassifiedCount: 0,
    unclassifiedPaise: 0,
  });
  const [pagination, setPagination] = useState({ page: 1, limit: PAGE_SIZE, total: 0, pages: 0 });
  const [services, setServices] = useState([]);
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [appliedFilters, setAppliedFilters] = useState(EMPTY_FILTERS);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const adminName = localStorage.getItem("gramaswara_admin_name") || "Officer";

  const handleLogout = () => {
    localStorage.removeItem("gramaswara_admin_token");
    localStorage.removeItem("gramaswara_admin_name");
    navigate("/officer/login");
  };

  useEffect(() => {
    let active = true;
    api.get("/services")
      .then((response) => {
        if (active) setServices(response.data);
      })
      .catch((requestError) => {
        if (!active) return;
        if (requestError.response?.status === 401) handleLogout();
        else setError("Failed to load the service filter.");
      });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    let active = true;
    const params = { page, limit: PAGE_SIZE };
    Object.entries(appliedFilters).forEach(([key, value]) => {
      if (value.trim()) params[key] = value.trim();
    });

    setLoading(true);
    setError("");
    api.get("/payments/revenue", { params })
      .then((response) => {
        if (!active) return;
        setTransactions(response.data.transactions);
        setSummary(response.data.summary);
        setPagination(response.data.pagination);
      })
      .catch((requestError) => {
        if (!active) return;
        if (requestError.response?.status === 401) handleLogout();
        else setError(requestError.response?.data?.message || "Failed to load revenue transactions.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => { active = false; };
  }, [appliedFilters, page]);

  const updateFilter = (name, value) => {
    setFilters((current) => ({ ...current, [name]: value }));
  };

  const applyFilters = (event) => {
    event.preventDefault();
    setPage(1);
    setAppliedFilters({ ...filters });
  };

  const resetFilters = () => {
    setFilters(EMPTY_FILTERS);
    setAppliedFilters(EMPTY_FILTERS);
    setPage(1);
  };

  return (
    <div className="officer-panel">
      <OfficerSidebar
        active="revenue"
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
              <span className="officer-breadcrumb">Officer / Revenue</span>
              <h1>Revenue &amp; Transactions</h1>
            </div>
            <button className="topbar-action" type="button" onClick={() => setAppliedFilters({ ...appliedFilters })}>
              ↻ <span>Refresh</span>
            </button>
          </div>

          {error && <div className="panel-state panel-error" role="alert">{error}</div>}

          <section className="revenue-summary-grid" aria-label="Revenue summary">
            <article className="revenue-summary-card">
              <span>Captured total (incl. test)</span>
              <strong>{formatAmount(summary.totalPaise)}</strong>
              <small>{summary.capturedCount} captured transactions</small>
            </article>
            <article className="revenue-summary-card revenue-live-card">
              <span>Live revenue</span>
              <strong>{formatAmount(summary.livePaise)}</strong>
              <small>{summary.liveCount} live transactions</small>
            </article>
            <article className="revenue-summary-card revenue-test-card">
              <span>Test-mode payments</span>
              <strong>{formatAmount(summary.testPaise)}</strong>
              <small>{summary.testCount} test transactions (not real revenue)</small>
            </article>
            <article className="revenue-summary-card">
              <span>Unclassified payments</span>
              <strong>{formatAmount(summary.unclassifiedPaise)}</strong>
              <small>{summary.unclassifiedCount} transactions without mode data</small>
            </article>
          </section>

          <section className="applications-panel revenue-panel">
            <div className="applications-toolbar">
              <div>
                <h2>Payment transactions</h2>
                <p>Only backend-verified, captured Razorpay payments are listed.</p>
              </div>
            </div>
            <form className="revenue-filters" onSubmit={applyFilters}>
              <label className="search-box revenue-search">
                <svg className="revenue-search-icon" viewBox="0 0 24 24" aria-hidden="true">
                  <circle cx="10.8" cy="10.8" r="6.8" />
                  <path d="m16 16 4.2 4.2" />
                </svg>
                <input
                  value={filters.search}
                  onChange={(event) => updateFilter("search", event.target.value)}
                  placeholder="Search application or service..."
                  aria-label="Search application or service"
                  maxLength={100}
                />
              </label>
              <select
                className="panel-select"
                value={filters.serviceKey}
                onChange={(event) => updateFilter("serviceKey", event.target.value)}
                aria-label="Filter by service"
              >
                <option value="">All services</option>
                {services.map((service) => (
                  <option key={service.key} value={service.key}>{service.name_en}</option>
                ))}
              </select>
              <label className="revenue-date-filter">
                <span>From</span>
                <input type="date" value={filters.from} onChange={(event) => updateFilter("from", event.target.value)} />
              </label>
              <label className="revenue-date-filter">
                <span>To</span>
                <input type="date" value={filters.to} onChange={(event) => updateFilter("to", event.target.value)} />
              </label>
              <div className="revenue-filter-actions">
                <button className="btn btn-primary" type="submit">Apply filters</button>
                <button className="btn btn-outline" type="button" onClick={resetFilters}>Reset</button>
              </div>
            </form>

            {loading ? (
              <div className="panel-state">Loading transactions…</div>
            ) : transactions.length === 0 ? (
              <div className="panel-state">
                <strong>No captured transactions found</strong>
                <span>Try changing the filters. Successful payments will appear here.</span>
              </div>
            ) : (
              <div className="application-table-wrap revenue-table-wrap">
                <table className="application-table revenue-table">
                  <thead>
                    <tr>
                      <th>Paid at</th>
                      <th>Application</th>
                      <th>Service</th>
                      <th>Applicant phone</th>
                      <th>Amount</th>
                      <th>Mode</th>
                      <th>Razorpay payment ID</th>
                      <th>Order ID</th>
                    </tr>
                  </thead>
                  <tbody>
                    {transactions.map((transaction) => (
                      <tr key={transaction.payment.orderId}>
                        <td>{formatDate(transaction.payment.paidAt)}</td>
                        <td><strong className="app-id">{transaction.applicationId}</strong></td>
                        <td>{lang === "ml" ? transaction.serviceName_ml || transaction.serviceName_en : transaction.serviceName_en}</td>
                        <td>{transaction.callerPhone || "—"}</td>
                        <td className="revenue-amount">{formatAmount(transaction.payment.amountPaise)}</td>
                        <td>
                          <span className={`revenue-mode-badge revenue-mode-${transaction.payment.mode}`}>
                            {transaction.payment.mode === "test" ? "Test" : transaction.payment.mode === "live" ? "Live" : "Unclassified"}
                          </span>
                        </td>
                        <td className="revenue-transaction-id">{transaction.payment.paymentId || "—"}</td>
                        <td className="revenue-transaction-id">{transaction.payment.orderId}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {!loading && pagination.pages > 1 && (
              <div className="revenue-pagination">
                <span>
                  Page {pagination.page} of {pagination.pages} · {pagination.total} transactions
                </span>
                <div>
                  <button type="button" className="btn btn-outline" disabled={page <= 1} onClick={() => setPage((current) => current - 1)}>
                    Previous
                  </button>
                  <button type="button" className="btn btn-outline" disabled={page >= pagination.pages} onClick={() => setPage((current) => current + 1)}>
                    Next
                  </button>
                </div>
              </div>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}
