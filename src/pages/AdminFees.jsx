import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api/axios";
import OfficerSidebar from "../components/OfficerSidebar";

const EMPTY_FEE_FORM = {
  key: "",
  governmentFee: "",
  serviceCharge: "",
  otherCharges: "",
  stampCharge: "",
  scanningPrintingChargePerPage: "",
  feeTotal: "",
  isFreeService: false,
  feeInformation_en: "",
  feeInformation_ml: "",
  concessions_en: "",
  concessions_ml: "",
};

const MONEY_FIELDS = [
  "governmentFee",
  "serviceCharge",
  "otherCharges",
  "stampCharge",
  "scanningPrintingChargePerPage",
  "feeTotal",
];

const toInputValue = (value) => value === null || value === undefined ? "" : String(value);
const toAmount = (value) => value === "" ? null : Number(value);

function formatAmount(value) {
  if (value === null || value === undefined || value === "" || !Number.isFinite(Number(value))) return "—";
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(value));
}

function feeFormFor(service) {
  return {
    ...EMPTY_FEE_FORM,
    key: service.key,
    governmentFee: toInputValue(service.governmentFee),
    serviceCharge: toInputValue(service.serviceCharge),
    otherCharges: toInputValue(service.otherCharges),
    stampCharge: toInputValue(service.stampCharge),
    scanningPrintingChargePerPage: toInputValue(service.scanningPrintingChargePerPage),
    feeTotal: toInputValue(service.feeTotal),
    isFreeService: Boolean(service.isFreeService),
    feeInformation_en: service.feeInformation_en || "",
    feeInformation_ml: service.feeInformation_ml || "",
    concessions_en: service.concessions_en || "",
    concessions_ml: service.concessions_ml || "",
  };
}

function residenceFeeTotal(form) {
  if (form.governmentFee === "" || form.serviceCharge === "") return "";
  return ["governmentFee", "serviceCharge", "otherCharges", "stampCharge"]
    .reduce((total, field) => total + (form[field] === "" ? 0 : Number(form[field])), 0);
}

export default function AdminFees({ lang }) {
  const navigate = useNavigate();
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [editingService, setEditingService] = useState(null);
  const [form, setForm] = useState(EMPTY_FEE_FORM);
  const [saving, setSaving] = useState(false);
  const adminName = localStorage.getItem("gramaswara_admin_name") || "Officer";

  const handleLogout = () => {
    localStorage.removeItem("gramaswara_admin_token");
    localStorage.removeItem("gramaswara_admin_name");
    navigate("/officer/login");
  };

  const loadServices = async () => {
    setLoading(true);
    setError("");
    try {
      const response = await api.get("/services");
      setServices(response.data);
    } catch (requestError) {
      if (requestError.response?.status === 401) handleLogout();
      else setError(requestError.response?.data?.message || "Failed to load fee details.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadServices();
  }, []);

  const categories = useMemo(
    () => [...new Set(services.map((service) => service.category).filter(Boolean))].sort(),
    [services]
  );
  const filteredServices = useMemo(() => {
    const term = search.trim().toLowerCase();
    return services.filter((service) => {
      const matchesCategory = !categoryFilter || service.category === categoryFilter;
      const matchesSearch = !term || [
        service.name_en,
        service.name_ml,
        service.category,
      ].filter(Boolean).some((value) => value.toLowerCase().includes(term));
      return matchesCategory && matchesSearch;
    });
  }, [categoryFilter, search, services]);

  const openFeeEditor = (service) => {
    setEditingService(service);
    setForm(feeFormFor(service));
    setError("");
    setSuccess("");
  };

  const saveFees = async (event) => {
    event.preventDefault();
    if (MONEY_FIELDS.some((field) =>
      form[field] !== "" && (!Number.isFinite(Number(form[field])) || Number(form[field]) < 0)
    )) {
      setError("Fee amounts must be valid numbers of zero or more.");
      return;
    }

    const feeTotal = form.key === "residence_certificate"
      ? residenceFeeTotal(form)
      : form.feeTotal;
    const payload = {
      governmentFee: toAmount(form.governmentFee),
      serviceCharge: toAmount(form.serviceCharge),
      otherCharges: toAmount(form.otherCharges),
      feeTotal: toAmount(feeTotal),
      isFreeService: form.isFreeService,
      feeInformation_en: form.feeInformation_en.trim(),
      feeInformation_ml: form.feeInformation_ml.trim(),
    };
    if (form.key === "residence_certificate") {
      payload.stampCharge = toAmount(form.stampCharge);
      payload.scanningPrintingChargePerPage = toAmount(form.scanningPrintingChargePerPage);
      payload.concessions_en = form.concessions_en.trim();
      payload.concessions_ml = form.concessions_ml.trim();
    }

    setSaving(true);
    setError("");
    setSuccess("");
    try {
      await api.patch(`/services/${editingService._id}`, payload);
      setEditingService(null);
      setSuccess("Fee details updated successfully.");
      await loadServices();
    } catch (requestError) {
      if (requestError.response?.status === 401) handleLogout();
      else setError(requestError.response?.data?.message || "Failed to save fee details.");
    } finally {
      setSaving(false);
    }
  };

  const updateFee = (name, value) => {
    setForm((current) => ({ ...current, [name]: value }));
  };

  return (
    <div className="officer-panel">
      <OfficerSidebar
        active="fees"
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
              <span className="officer-breadcrumb">Officer / Fee Management</span>
              <h1>Fee Management</h1>
            </div>
          </div>

          {error && !editingService && <div className="panel-state panel-error" role="alert">{error}</div>}
          {success && <div className="service-save-success" role="status">{success}</div>}

          <section className="applications-panel fee-management-panel">
            <div className="applications-toolbar">
              <div>
                <h2>Service fees</h2>
                <p>Update official charges and bilingual fee notes for each service.</p>
              </div>
              <div className="applications-controls">
                <label className="search-box officer-list-search">
                  <svg className="officer-list-search-icon" viewBox="0 0 24 24" aria-hidden="true">
                    <circle cx="10.8" cy="10.8" r="6.8" />
                    <path d="m16 16 4.2 4.2" />
                  </svg>
                  <input
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder="Search services..."
                    aria-label="Search services"
                  />
                </label>
                <select className="panel-select" value={categoryFilter} onChange={(event) => setCategoryFilter(event.target.value)}>
                  <option value="">All categories</option>
                  {categories.map((category) => <option key={category} value={category}>{category}</option>)}
                </select>
              </div>
            </div>

            {loading ? (
              <div className="panel-state">Loading fee details…</div>
            ) : error && services.length === 0 ? (
              <div className="panel-state panel-error" role="alert">{error}</div>
            ) : filteredServices.length === 0 ? (
              <div className="panel-state"><strong>No matching services</strong></div>
            ) : (
              <div className="fee-management-grid">
                {filteredServices.map((service) => (
                  <article className="fee-management-card" key={service._id}>
                    <div className="fee-management-card-heading">
                      <div>
                        <span className="service-category">{service.category}</span>
                        <h2>{lang === "ml" ? service.name_ml || service.name_en : service.name_en}</h2>
                      </div>
                      {service.isFreeService && <span className="fee-free-badge">Free</span>}
                    </div>
                    <dl className="fee-summary-list">
                      <div><dt>Government fee</dt><dd>{formatAmount(service.governmentFee)}</dd></div>
                      <div><dt>Akshaya service charge</dt><dd>{formatAmount(service.serviceCharge)}</dd></div>
                      <div><dt>Additional charges</dt><dd>{formatAmount(service.otherCharges)}</dd></div>
                      <div className="fee-summary-total"><dt>Total fee</dt><dd>{formatAmount(service.feeTotal)}</dd></div>
                      {service.key === "residence_certificate" && (
                        <div><dt>Scanning / printing per page</dt><dd>{formatAmount(service.scanningPrintingChargePerPage)}</dd></div>
                      )}
                    </dl>
                    <button className="btn btn-outline fee-edit-button" onClick={() => openFeeEditor(service)}>
                      Edit fees
                    </button>
                  </article>
                ))}
              </div>
            )}
          </section>
        </div>
      </main>

      {editingService && (
        <>
          <button className="detail-backdrop" aria-label="Close fee editor" onClick={() => setEditingService(null)} />
          <aside className="service-modal">
            <div className="detail-header">
              <div>
                <span>Fee Management</span>
                <h2>{lang === "ml" ? editingService.name_ml || editingService.name_en : editingService.name_en}</h2>
              </div>
              <button onClick={() => setEditingService(null)} aria-label="Close">×</button>
            </div>
            <form className="service-form" onSubmit={saveFees}>
              {error && <div className="panel-state panel-error" role="alert">{error}</div>}
              <label className="service-info-only">
                <input type="checkbox" checked={form.isFreeService} onChange={(event) => updateFee("isFreeService", event.target.checked)} />
                This is a free service
              </label>
              <div className="form-grid">
                <div className="form-group">
                  <label htmlFor="fee-government">Government fee (INR)</label>
                  <input id="fee-government" type="number" min="0" step="0.01" value={form.governmentFee} onChange={(event) => updateFee("governmentFee", event.target.value)} />
                </div>
                <div className="form-group">
                  <label htmlFor="fee-akshaya">Akshaya service charge (INR)</label>
                  <input id="fee-akshaya" type="number" min="0" step="0.01" value={form.serviceCharge} onChange={(event) => updateFee("serviceCharge", event.target.value)} />
                </div>
                <div className="form-group">
                  <label htmlFor="fee-additional">Additional charges (INR)</label>
                  <input id="fee-additional" type="number" min="0" step="0.01" value={form.otherCharges} onChange={(event) => updateFee("otherCharges", event.target.value)} />
                </div>
                {form.key === "residence_certificate" && (
                  <>
                    <div className="form-group">
                      <label htmlFor="fee-stamp">Stamp charge (INR)</label>
                      <input id="fee-stamp" type="number" min="0" step="0.01" value={form.stampCharge} onChange={(event) => updateFee("stampCharge", event.target.value)} />
                    </div>
                    <div className="form-group">
                      <label htmlFor="fee-scanning">Scanning / printing per page (INR)</label>
                      <input id="fee-scanning" type="number" min="0" step="0.01" value={form.scanningPrintingChargePerPage} onChange={(event) => updateFee("scanningPrintingChargePerPage", event.target.value)} />
                    </div>
                  </>
                )}
                <div className="form-group">
                  <label htmlFor="fee-total">{form.key === "residence_certificate" ? "Calculated base total (INR)" : "Total fee (INR)"}</label>
                  <input
                    id="fee-total"
                    type="number"
                    min="0"
                    step="0.01"
                    value={form.key === "residence_certificate" ? residenceFeeTotal(form) : form.feeTotal}
                    onChange={(event) => updateFee("feeTotal", event.target.value)}
                    readOnly={form.key === "residence_certificate"}
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="fee-notes-en">Fee notes (English)</label>
                  <textarea id="fee-notes-en" value={form.feeInformation_en} onChange={(event) => updateFee("feeInformation_en", event.target.value)} />
                </div>
                <div className="form-group">
                  <label htmlFor="fee-notes-ml">Fee notes (Malayalam)</label>
                  <textarea id="fee-notes-ml" value={form.feeInformation_ml} onChange={(event) => updateFee("feeInformation_ml", event.target.value)} />
                </div>
                {form.key === "residence_certificate" && (
                  <>
                    <div className="form-group">
                      <label htmlFor="fee-concessions-en">Concessions (English)</label>
                      <textarea id="fee-concessions-en" value={form.concessions_en} onChange={(event) => updateFee("concessions_en", event.target.value)} />
                    </div>
                    <div className="form-group">
                      <label htmlFor="fee-concessions-ml">Concessions (Malayalam)</label>
                      <textarea id="fee-concessions-ml" value={form.concessions_ml} onChange={(event) => updateFee("concessions_ml", event.target.value)} />
                    </div>
                  </>
                )}
              </div>
              <button className="btn btn-primary service-save" type="submit" disabled={saving}>
                {saving ? "Saving…" : "Save fee changes"}
              </button>
            </form>
          </aside>
        </>
      )}
    </div>
  );
}
