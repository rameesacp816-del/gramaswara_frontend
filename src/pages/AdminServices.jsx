import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api/axios";
import OfficerSidebar from "../components/OfficerSidebar";

const EMPTY_SERVICE = {
  key: "",
  name_en: "",
  name_ml: "",
  description_en: "",
  description_ml: "",
  category: "certificate",
  keywords: "",
  fields: [],
  infoOnly: false,
  infoAnswer_en: "",
  infoAnswer_ml: "",
  purpose_en: "",
  purpose_ml: "",
  documentsDisclaimer_en: "",
  documentsDisclaimer_ml: "",
  requiredDocuments_en: "",
  requiredDocuments_ml: "",
  registrationRequirements_en: "",
  registrationRequirements_ml: "",
  governmentFee: "",
  serviceCharge: "",
  otherCharges: "",
  stampCharge: "",
  scanningPrintingChargePerPage: "",
  feeTotal: "",
  isFreeService: false,
  feeInformation_en: "",
  feeInformation_ml: "",
  feeDetails: [],
  concessions_en: "",
  concessions_ml: "",
  requiredDocumentsDetailed: [],
  relatedDocumentsDetailed: [],
  processingTime_en: "",
  processingTime_ml: "",
  expectedDelivery_en: "",
  expectedDelivery_ml: "",
  validity_en: "",
  validity_ml: "",
};

const EMPTY_FIELD = {
  key: "",
  label_en: "",
  label_ml: "",
  prompt_en: "",
  prompt_ml: "",
  confirmSpelling: false,
};

const EMPTY_DOCUMENT = { name_en: "", name_ml: "", description_en: "", description_ml: "", required: true };
const EMPTY_RELATED_DOCUMENT = {
  name_en: "",
  name_ml: "",
  description_en: "",
  description_ml: "",
  serviceKey: "",
  to: "",
  url: "",
};
const EMPTY_FEE = { item_en: "", item_ml: "", amount_en: "", amount_ml: "" };
const parseLines = (value) => value.split(/\r?\n/).map((item) => item.trim()).filter(Boolean);
const parseFee = (value) => value === "" ? null : Number(value);

function serviceToForm(service) {
  return {
    ...EMPTY_SERVICE,
    ...service,
    keywords: Array.isArray(service.keywords) ? service.keywords.join(", ") : "",
    fields: (service.fields || []).map((field) => ({ ...EMPTY_FIELD, ...field })),
    feeDetails: (service.feeDetails || []).map((fee) => ({ ...EMPTY_FEE, ...fee })),
    infoOnly: Boolean(service.infoOnly),
    infoAnswer_en: service.infoAnswer_en || "",
    infoAnswer_ml: service.infoAnswer_ml || "",
    requiredDocuments_en: (service.requiredDocuments_en || []).join("\n"),
    requiredDocuments_ml: (service.requiredDocuments_ml || []).join("\n"),
    registrationRequirements_en: (service.registrationRequirements_en || []).join("\n"),
    registrationRequirements_ml: (service.registrationRequirements_ml || []).join("\n"),
    governmentFee: service.governmentFee == null ? "" : String(service.governmentFee),
    serviceCharge: service.serviceCharge == null ? "" : String(service.serviceCharge),
    otherCharges: service.otherCharges == null ? "" : String(service.otherCharges),
    stampCharge: service.stampCharge == null ? "" : String(service.stampCharge),
    scanningPrintingChargePerPage: service.scanningPrintingChargePerPage == null
      ? ""
      : String(service.scanningPrintingChargePerPage),
    feeTotal: service.feeTotal == null ? "" : String(service.feeTotal),
    isFreeService: Boolean(service.isFreeService),
    requiredDocumentsDetailed: service.requiredDocumentsDetailed?.length
      ? service.requiredDocumentsDetailed.map((item) => ({ ...EMPTY_DOCUMENT, ...item, required: item.required !== false }))
      : legacyDocumentEntries(service.requiredDocuments_en || [], service.requiredDocuments_ml || []),
    relatedDocumentsDetailed: service.relatedDocumentsDetailed?.length
      ? service.relatedDocumentsDetailed.map((item) => ({ ...EMPTY_RELATED_DOCUMENT, ...item }))
      : legacyDocumentEntries(service.relatedDocuments_en || [], service.relatedDocuments_ml || [], true),
  };
}

function residenceBaseTotal(form) {
  if (form.governmentFee === "" || form.serviceCharge === "") return "";
  return ["governmentFee", "serviceCharge", "otherCharges", "stampCharge"]
    .reduce((total, field) => total + (form[field] === "" ? 0 : Number(form[field])), 0);
}

function legacyDocumentEntries(enItems = [], mlItems = [], includeDescription = false) {
  return Array.from({ length: Math.max(enItems.length, mlItems.length) }, (_, index) => {
    const parseItem = (item) => {
      if (!includeDescription) return { name: item || "", description: "" };
      const [name, ...description] = (item || "").split(" — ");
      return { name, description: description.join(" — ") };
    };
    const english = parseItem(enItems[index]);
    const malayalam = parseItem(mlItems[index]);
    return {
      name_en: english.name || malayalam.name,
      name_ml: malayalam.name || english.name,
      description_en: english.description,
      description_ml: malayalam.description,
      required: true,
      serviceKey: "",
      to: "",
      url: "",
    };
  }).filter((item) => item.name_en.trim() || item.name_ml.trim());
}

function isHttpUrl(value) {
  if (!value) return true;
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

export default function AdminServices({ lang }) {
  const navigate = useNavigate();
  const [services, setServices] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_SERVICE);
  const [serviceFormReady, setServiceFormReady] = useState(false);
  const [loadingServiceDetails, setLoadingServiceDetails] = useState(false);
  const [saving, setSaving] = useState(false);
  const [autoSaveStatus, setAutoSaveStatus] = useState("idle");
  const [success, setSuccess] = useState("");
  const [serviceSearch, setServiceSearch] = useState("");
  const formSnapshotRef = useRef("");
  const editRequestRef = useRef(0);
  const saveInFlightRef = useRef(false);
  const failedSnapshotRef = useRef("");
  const adminName = localStorage.getItem("gramaswara_admin_name") || "Officer";
  const hasUnsavedChanges = serviceFormReady && formSnapshotRef.current !== JSON.stringify(form);

  const handleLogout = () => {
    localStorage.removeItem("gramaswara_admin_token");
    localStorage.removeItem("gramaswara_admin_name");
    navigate("/officer/login");
  };

  const loadServices = async () => {
    setLoading(true);
    setError("");
    try {
      const [serviceRes, categoryRes] = await Promise.all([
        api.get("/services"),
        api.get("/categories"),
      ]);
      setServices(serviceRes.data);
      setCategories(categoryRes.data);
      return true;
    } catch (err) {
      if (err.response?.status === 401) handleLogout();
      else setError(err.response?.data?.message || "Failed to load services.");
      return false;
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadServices();
  }, []);

  const filteredServices = useMemo(() => {
    const term = serviceSearch.trim().toLowerCase();
    if (!term) return services;
    return services.filter((service) =>
      [
        service.name_en,
        service.name_ml,
        service.key,
        service.description_en,
        service.description_ml,
        service.category,
      ]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(term))
    );
  }, [serviceSearch, services]);

  const openAddService = () => {
    editRequestRef.current += 1;
    failedSnapshotRef.current = "";
    setEditingId(null);
    setError("");
    setSuccess("");
    const newForm = { ...EMPTY_SERVICE, category: categories[0]?.name || "" };
    setForm(newForm);
    formSnapshotRef.current = JSON.stringify(newForm);
    setServiceFormReady(true);
    setLoadingServiceDetails(false);
    setAutoSaveStatus("idle");
    setModalOpen(true);
  };

  const openEditService = async (service) => {
    const requestId = editRequestRef.current + 1;
    editRequestRef.current = requestId;
    failedSnapshotRef.current = "";
    setEditingId(service._id);
    setError("");
    setSuccess("");
    setForm(serviceToForm(service));
    formSnapshotRef.current = "";
    setServiceFormReady(false);
    setLoadingServiceDetails(true);
    setAutoSaveStatus("idle");
    setModalOpen(true);

    try {
      if (!service._id) throw new Error("This service does not have a database ID.");
      const response = await api.get(`/services/${encodeURIComponent(service._id)}`);
      if (editRequestRef.current !== requestId) return;
      const loadedForm = serviceToForm(response.data);
      setForm(loadedForm);
      formSnapshotRef.current = JSON.stringify(loadedForm);
      setServiceFormReady(true);
      setAutoSaveStatus("saved");
    } catch (err) {
      if (editRequestRef.current !== requestId) return;
      if (err.response?.status === 401) handleLogout();
      setError(err.response?.data?.message || err.message || "Failed to load service details.");
    } finally {
      if (editRequestRef.current === requestId) setLoadingServiceDetails(false);
    }
  };

  const closeServiceForm = () => {
    if (saving) return;
    if (hasUnsavedChanges && !window.confirm("Discard your unsaved changes?")) return;
    editRequestRef.current += 1;
    setLoadingServiceDetails(false);
    setServiceFormReady(false);
    setModalOpen(false);
    setAutoSaveStatus("idle");
    setError("");
  };

  const saveService = async (e, { closeAfterSave = true } = {}) => {
    e?.preventDefault();
    if (!serviceFormReady || saveInFlightRef.current) return;
    const formToSave = form;
    const savedSnapshot = JSON.stringify(formToSave);
    setSaving(true);
    saveInFlightRef.current = true;
    setError("");
    setSuccess("");
    setAutoSaveStatus("saving");

    const numericFields = [
      "governmentFee",
      "serviceCharge",
      "otherCharges",
      "stampCharge",
      "scanningPrintingChargePerPage",
      "feeTotal",
    ];
    let validationError = "";
    if (!formToSave.key.trim() || !formToSave.category.trim() ||
      !formToSave.name_en.trim() || !formToSave.name_ml.trim() ||
      !formToSave.description_en.trim() || !formToSave.description_ml.trim()) {
      validationError = "Complete the service key, category, names and descriptions.";
    } else if (numericFields.some((field) => formToSave[field] !== "" && (!Number.isFinite(Number(formToSave[field])) || Number(formToSave[field]) < 0))) {
      validationError = "Fees must be valid amounts of zero or more.";
    } else if (formToSave.feeDetails.some((fee) =>
      !fee.item_en.trim() || !fee.item_ml.trim() || !fee.amount_en.trim() || !fee.amount_ml.trim()
    )) {
      validationError = "Complete each fee item in English and Malayalam, or remove the empty row.";
    } else if (formToSave.requiredDocumentsDetailed.some((item) =>
      !item.name_en.trim() ||
      !item.name_ml.trim() ||
      (formToSave.key === "residence_certificate" && (!item.description_en.trim() || !item.description_ml.trim()))
    )) {
      validationError = formToSave.key === "residence_certificate"
        ? "Enter each document name and description in English and Malayalam, or remove the incomplete row."
        : "Enter each required document name in English and Malayalam, or remove the empty row.";
    } else if (formToSave.relatedDocumentsDetailed.some((item) =>
      !item.name_en.trim() || !item.name_ml.trim() || !isHttpUrl(item.url.trim())
    )) {
      validationError = "Enter each related document name in both languages and use a valid HTTP or HTTPS link.";
    } else if (formToSave.fields.some((field) =>
      !field.key.trim() || !field.label_en.trim() || !field.label_ml.trim() ||
      !field.prompt_en.trim() || !field.prompt_ml.trim()
    )) {
      validationError = "Complete each application field in both languages, or remove the incomplete field.";
    }

    if (validationError) {
      setError(validationError);
      setAutoSaveStatus("error");
      failedSnapshotRef.current = savedSnapshot;
      setSaving(false);
      saveInFlightRef.current = false;
      return;
    }

    const requiredDocumentsDetailed = formToSave.requiredDocumentsDetailed.map((item) => ({
      ...item,
      name_en: item.name_en.trim(),
      name_ml: item.name_ml.trim(),
      description_en: item.description_en.trim(),
      description_ml: item.description_ml.trim(),
    }));
    const relatedDocumentsDetailed = formToSave.relatedDocumentsDetailed.map((item) => ({
      ...item,
      name_en: item.name_en.trim(),
      name_ml: item.name_ml.trim(),
      description_en: item.description_en.trim(),
      description_ml: item.description_ml.trim(),
      serviceKey: item.serviceKey.trim(),
      to: item.to.trim(),
      url: item.url.trim(),
    }));
    const payload = {
      ...formToSave,
      _id: undefined,
      __v: undefined,
      createdAt: undefined,
      updatedAt: undefined,
      keywords: formToSave.keywords
        .split(",")
        .map((item) => item.trim())
        .filter(Boolean),
      feeDetails: formToSave.feeDetails.map((fee) => ({
        item_en: fee.item_en.trim(),
        item_ml: fee.item_ml.trim(),
        amount_en: fee.amount_en.trim(),
        amount_ml: fee.amount_ml.trim(),
      })),
      requiredDocumentsDetailed,
      requiredDocuments_en: requiredDocumentsDetailed.map((item) => item.name_en),
      requiredDocuments_ml: requiredDocumentsDetailed.map((item) => item.name_ml),
      registrationRequirements_en: parseLines(formToSave.registrationRequirements_en),
      registrationRequirements_ml: parseLines(formToSave.registrationRequirements_ml),
      governmentFee: parseFee(formToSave.governmentFee),
      serviceCharge: parseFee(formToSave.serviceCharge),
      otherCharges: parseFee(formToSave.otherCharges),
      stampCharge: parseFee(formToSave.stampCharge),
      scanningPrintingChargePerPage: parseFee(formToSave.scanningPrintingChargePerPage),
      feeTotal: formToSave.key === "residence_certificate"
        ? parseFee(String(residenceBaseTotal(formToSave)))
        : parseFee(formToSave.feeTotal),
      relatedDocumentsDetailed,
      relatedDocuments_en: relatedDocumentsDetailed.map((item) =>
        item.description_en ? `${item.name_en} — ${item.description_en}` : item.name_en
      ),
      relatedDocuments_ml: relatedDocumentsDetailed.map((item) =>
        item.description_ml ? `${item.name_ml} — ${item.description_ml}` : item.name_ml
      ),
    };
    try {
      if (editingId) {
        const response = await api.patch(`/services/${encodeURIComponent(editingId)}`, payload);
        setServices((current) => current.map((service) =>
          service._id === editingId ? response.data : service
        ));
        formSnapshotRef.current = savedSnapshot;
        failedSnapshotRef.current = "";
        setAutoSaveStatus("saved");
        if (closeAfterSave) {
          setModalOpen(false);
          setServiceFormReady(false);
          setSuccess("Service details saved successfully.");
          window.setTimeout(() => setSuccess(""), 5000);
        }
      } else {
        await api.post("/services", payload);
        setModalOpen(false);
        setServiceFormReady(false);
        const refreshed = await loadServices();
        setSuccess(refreshed
          ? "Service created successfully."
          : "Service created successfully. The service list could not be refreshed; reload to see the saved changes.");
        window.setTimeout(() => setSuccess(""), 5000);
      }
    } catch (err) {
      setError(err.response?.data?.message || "Failed to save service.");
      setAutoSaveStatus("error");
      failedSnapshotRef.current = savedSnapshot;
    } finally {
      setSaving(false);
      saveInFlightRef.current = false;
    }
  };

  useEffect(() => {
    if (!modalOpen || !editingId || !serviceFormReady || loadingServiceDetails || saving) return undefined;
    const snapshot = JSON.stringify(form);
    if (snapshot === formSnapshotRef.current) return undefined;
    if (failedSnapshotRef.current === snapshot) {
      setAutoSaveStatus("error");
      return undefined;
    }

    setAutoSaveStatus("pending");
    const timer = window.setTimeout(() => {
      saveService(null, { closeAfterSave: false });
    }, 700);
    return () => window.clearTimeout(timer);
  }, [form, editingId, modalOpen, serviceFormReady, loadingServiceDetails, saving]);

  const removeService = async (service) => {
    if (!window.confirm(`Delete ${service.name_en}?`)) return;
    try {
      await api.delete(`/services/${service._id}`);
      await loadServices();
    } catch (err) {
      alert(err.response?.data?.message || "Failed to delete service.");
    }
  };

  const updateService = (name, value) => setForm((current) => ({ ...current, [name]: value }));
  const updateServiceField = (index, name, value) => {
    setForm((current) => ({
      ...current,
      fields: current.fields.map((field, fieldIndex) =>
        fieldIndex === index ? { ...field, [name]: value } : field
      ),
    }));
  };
  const updateDocument = (field, index, name, value) => {
    setForm((current) => ({
      ...current,
      [field]: current[field].map((item, itemIndex) =>
        itemIndex === index ? { ...item, [name]: value } : item
      ),
    }));
  };

  return (
    <div className="officer-panel">
      <OfficerSidebar
        active="services"
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        onLogout={handleLogout}
        adminName={adminName}
      />

      <main className="officer-main">
        <button className="officer-menu mobile-only" onClick={() => setSidebarOpen(true)} aria-label="Open menu">☰</button>
        <div className="officer-content officer-page-content">
          <div className="officer-page-heading service-page-heading">
            <div className="service-heading-title">
              <span className="officer-breadcrumb">Officer / Services</span>
              <h1>Service Management</h1>
            </div>
            <div className="service-heading-tools">
              <div className="service-search-field">
                <svg className="service-search-icon" viewBox="0 0 24 24" aria-hidden="true">
                  <circle cx="10.8" cy="10.8" r="6.8" />
                  <path d="m16 16 4.2 4.2" />
                </svg>
                <input
                  type="search"
                  className="service-search-input"
                  value={serviceSearch}
                  onChange={(event) => setServiceSearch(event.target.value)}
                  placeholder="Search services..."
                  aria-label="Search services by name, key, description or category"
                />
                {serviceSearch && (
                  <button
                    type="button"
                    className="service-search-clear"
                    onClick={() => setServiceSearch("")}
                    aria-label="Clear service search"
                  >
                    ×
                  </button>
                )}
              </div>
              <div className="service-management-actions">
                <button className="btn btn-primary service-add-button" onClick={openAddService}>＋ Add New Service</button>
              </div>
            </div>
          </div>

          {error && !modalOpen && <div className="panel-state panel-error">{error}</div>}
          {success && <div className="service-save-success" role="status">{success}</div>}
          {loading ? <div className="panel-state">Loading services…</div> : (
            <section className="service-grid">
              {filteredServices.map((service) => (
                <article className="service-admin-card" key={service._id || service.key}>
                  <div className="service-admin-card-head">
                    <span className="service-admin-icon">{service.category === "complaint" ? "!" : service.category === "information" ? "i" : "▣"}</span>
                    <span className="service-category">{service.category}</span>
                  </div>
                  <h2>{lang === "ml" ? service.name_ml : service.name_en}</h2>
                  <p>{lang === "ml" ? service.description_ml : service.description_en}</p>
                  <div className="service-card-meta"><span>Key: {service.key}</span><span>{service.fields?.length || 0} fields</span></div>
                  <div className="service-card-actions">
                    <button onClick={() => openEditService(service)}>Edit</button>
                    <button className="danger-action" onClick={() => removeService(service)}>Delete</button>
                  </div>
                </article>
              ))}
              {serviceSearch.trim() && filteredServices.length === 0 && (
                <div className="panel-state service-empty service-search-empty" role="status">
                  <strong>No services found.</strong>
                </div>
              )}
              {!services.length && !serviceSearch.trim() && (
                <div className="panel-state service-empty">
                  <strong>No services available</strong>
                  <button className="btn btn-primary" onClick={openAddService}>Add first service</button>
                </div>
              )}
            </section>
          )}

        </div>
      </main>

      {modalOpen && (
        <>
          <button
            className="detail-backdrop"
            type="button"
            aria-label="Close service form"
            onClick={closeServiceForm}
            disabled={saving}
          />
          <aside className="service-modal">
            <div className="detail-header">
              <div><span>{editingId ? "Edit" : "Add"} service</span><h2>{editingId ? form.name_en : "New service"}</h2></div>
              <button type="button" onClick={closeServiceForm} aria-label="Close" disabled={saving}>×</button>
            </div>
            <form className="service-form" onSubmit={saveService}>
              {loadingServiceDetails && <div className="panel-state" role="status">Loading saved service details…</div>}
              {error && <div className="panel-state panel-error" role="alert">{error}</div>}
              {editingId && (
                <div className={`service-autosave-status${autoSaveStatus === "error" ? " is-error" : ""}`} role="status" aria-live="polite">
                  <span>
                    {autoSaveStatus === "pending" && "Changes will save shortly."}
                    {autoSaveStatus === "saving" && "Saving…"}
                    {autoSaveStatus === "saved" && "Saved successfully."}
                    {autoSaveStatus === "error" && "Changes could not be saved."}
                  </span>
                  {autoSaveStatus === "error" && (
                    <button
                      type="button"
                      onClick={() => {
                        failedSnapshotRef.current = "";
                        saveService(null, { closeAfterSave: false });
                      }}
                      disabled={saving || !serviceFormReady}
                    >
                      Retry save
                    </button>
                  )}
                </div>
              )}
              <fieldset className="service-form-fields" disabled={!serviceFormReady || loadingServiceDetails || saving} aria-label="Service details">
              <section className="service-details-form-section" aria-label="Basic service information">
                <h3>Basic Service Information</h3>
              <div className="form-grid">
                <div className="form-group"><label htmlFor="service-key">Service key</label><input id="service-key" value={form.key} onChange={(e) => updateService("key", e.target.value)} placeholder="residence_certificate" required readOnly={Boolean(editingId)} /></div>
                <div className="form-group"><label htmlFor="service-category">Category</label><select id="service-category" value={form.category} onChange={(e) => updateService("category", e.target.value)} required><option value="" disabled>Select category</option>{form.category && !categories.some((category) => category.name === form.category) && <option value={form.category}>{form.category}</option>}{categories.map((category) => <option key={category._id} value={category.name}>{lang === "ml" && category.name_ml ? category.name_ml : category.name}</option>)}</select>{categories.length === 0 && <small>Create a category before adding a service.</small>}</div>
              </div>
              <div className="form-grid">
                <div className="form-group"><label htmlFor="service-name-en">Name (English)</label><input id="service-name-en" value={form.name_en} onChange={(e) => updateService("name_en", e.target.value)} required /></div>
                <div className="form-group"><label htmlFor="service-name-ml">Name (Malayalam)</label><input id="service-name-ml" value={form.name_ml} onChange={(e) => updateService("name_ml", e.target.value)} required /></div>
              </div>
              <div className="form-group"><label htmlFor="service-description-en">Description (English)</label><textarea id="service-description-en" value={form.description_en} onChange={(e) => updateService("description_en", e.target.value)} required /></div>
              <div className="form-group"><label htmlFor="service-description-ml">Description (Malayalam)</label><textarea id="service-description-ml" value={form.description_ml} onChange={(e) => updateService("description_ml", e.target.value)} required /></div>
              <div className="form-group"><label htmlFor="service-keywords">Keywords</label><input id="service-keywords" value={form.keywords} onChange={(e) => updateService("keywords", e.target.value)} placeholder="certificate, residence, address" /></div>
              <label className="service-info-only">
                <input
                  type="checkbox"
                  checked={form.infoOnly}
                  onChange={(e) => updateService("infoOnly", e.target.checked)}
                />
                Information-only service
              </label>
              {form.infoOnly && (
                <>
                  <div className="form-group"><label htmlFor="service-answer-en">Information answer (English)</label><textarea id="service-answer-en" value={form.infoAnswer_en} onChange={(e) => updateService("infoAnswer_en", e.target.value)} /></div>
                  <div className="form-group"><label htmlFor="service-answer-ml">Information answer (Malayalam)</label><textarea id="service-answer-ml" value={form.infoAnswer_ml} onChange={(e) => updateService("infoAnswer_ml", e.target.value)} /></div>
                </>
              )}
              </section>
              <section className="service-details-form-section">
                <h3>Purpose of Service</h3>
                <div className="form-grid">
                  <div className="form-group"><label htmlFor="service-purpose-en">Purpose (English)</label><textarea id="service-purpose-en" value={form.purpose_en} onChange={(e) => updateService("purpose_en", e.target.value)} /></div>
                  <div className="form-group"><label htmlFor="service-purpose-ml">Purpose (Malayalam)</label><textarea id="service-purpose-ml" value={form.purpose_ml} onChange={(e) => updateService("purpose_ml", e.target.value)} /></div>
                </div>
              </section>
              <section className="service-details-form-section" aria-label="Documents required">
                <h3>Documents Required</h3>
                <div className="form-grid">
                  {["income_certificate", "complaint_registration", "welfare_scheme_enquiry"].includes(form.key) && (
                    <>
                      <div className="form-group"><label htmlFor="service-documents-note-en">Documents note (English)</label><textarea id="service-documents-note-en" value={form.documentsDisclaimer_en} onChange={(e) => updateService("documentsDisclaimer_en", e.target.value)} /></div>
                      <div className="form-group"><label htmlFor="service-documents-note-ml">Documents note (Malayalam)</label><textarea id="service-documents-note-ml" value={form.documentsDisclaimer_ml} onChange={(e) => updateService("documentsDisclaimer_ml", e.target.value)} /></div>
                    </>
                  )}
                  <div className="form-group"><label htmlFor="service-registration-en">New registration requirements (English, one per line)</label><textarea id="service-registration-en" value={form.registrationRequirements_en} onChange={(e) => updateService("registrationRequirements_en", e.target.value)} /></div>
                  <div className="form-group"><label htmlFor="service-registration-ml">New registration requirements (Malayalam, one per line)</label><textarea id="service-registration-ml" value={form.registrationRequirements_ml} onChange={(e) => updateService("registrationRequirements_ml", e.target.value)} /></div>
                </div>
                <section className="service-entry-editor" aria-label="Required documents">
                  <div className="service-fields-header">
                    <strong>Documents needed</strong>
                    <button type="button" onClick={() => setForm((current) => ({
                      ...current,
                      requiredDocumentsDetailed: [...current.requiredDocumentsDetailed, { ...EMPTY_DOCUMENT }],
                    }))}>＋ Add document</button>
                  </div>
                  {form.requiredDocumentsDetailed.map((document, index) => (
                    <fieldset className="service-entry-card" key={`required-${index}`}>
                      <legend>Document {index + 1}</legend>
                      <div className="form-grid">
                        <div className="form-group"><label htmlFor={`required-document-${index}-en`}>Name (English)</label><input id={`required-document-${index}-en`} value={document.name_en} onChange={(e) => updateDocument("requiredDocumentsDetailed", index, "name_en", e.target.value)} /></div>
                        <div className="form-group"><label htmlFor={`required-document-${index}-ml`}>Name (Malayalam)</label><input id={`required-document-${index}-ml`} value={document.name_ml} onChange={(e) => updateDocument("requiredDocumentsDetailed", index, "name_ml", e.target.value)} /></div>
                        <div className="form-group"><label htmlFor={`required-document-${index}-description-en`}>Description (English)</label><textarea id={`required-document-${index}-description-en`} value={document.description_en} onChange={(e) => updateDocument("requiredDocumentsDetailed", index, "description_en", e.target.value)} required={form.key === "residence_certificate"} /></div>
                        <div className="form-group"><label htmlFor={`required-document-${index}-description-ml`}>Description (Malayalam)</label><textarea id={`required-document-${index}-description-ml`} value={document.description_ml} onChange={(e) => updateDocument("requiredDocumentsDetailed", index, "description_ml", e.target.value)} required={form.key === "residence_certificate"} /></div>
                      </div>
                      <label className="service-info-only">
                        <input type="checkbox" checked={document.required !== false} onChange={(e) => updateDocument("requiredDocumentsDetailed", index, "required", e.target.checked)} />
                        Mandatory document
                      </label>
                      <button type="button" className="danger-action" onClick={() => setForm((current) => ({
                        ...current,
                        requiredDocumentsDetailed: current.requiredDocumentsDetailed.filter((_, itemIndex) => itemIndex !== index),
                      }))}>Remove document</button>
                    </fieldset>
                  ))}
                </section>
              </section>
              <section className="service-details-form-section" aria-label="Fee details">
                <h3>Fee Details</h3>
                <section className="service-entry-editor" aria-label="Fee details">
                  <div className="service-fields-header">
                    <strong>Fee items</strong>
                    <button type="button" onClick={() => setForm((current) => ({
                      ...current,
                      feeDetails: [...current.feeDetails, { ...EMPTY_FEE }],
                    }))}>＋ Add fee item</button>
                  </div>
                  {form.feeDetails.map((fee, index) => (
                    <fieldset className="service-entry-card" key={`fee-${index}`}>
                      <legend>Fee item {index + 1}</legend>
                      <div className="form-grid">
                        <div className="form-group"><label htmlFor={`service-fee-item-${index}-en`}>Fee item (English)</label><input id={`service-fee-item-${index}-en`} value={fee.item_en} onChange={(e) => updateDocument("feeDetails", index, "item_en", e.target.value)} /></div>
                        <div className="form-group"><label htmlFor={`service-fee-item-${index}-ml`}>Fee item (Malayalam)</label><input id={`service-fee-item-${index}-ml`} value={fee.item_ml} onChange={(e) => updateDocument("feeDetails", index, "item_ml", e.target.value)} /></div>
                        <div className="form-group"><label htmlFor={`service-fee-amount-${index}-en`}>Amount or note (English)</label><input id={`service-fee-amount-${index}-en`} value={fee.amount_en} onChange={(e) => updateDocument("feeDetails", index, "amount_en", e.target.value)} /></div>
                        <div className="form-group"><label htmlFor={`service-fee-amount-${index}-ml`}>Amount or note (Malayalam)</label><input id={`service-fee-amount-${index}-ml`} value={fee.amount_ml} onChange={(e) => updateDocument("feeDetails", index, "amount_ml", e.target.value)} /></div>
                      </div>
                      <button type="button" className="danger-action" onClick={() => setForm((current) => ({
                        ...current,
                        feeDetails: current.feeDetails.filter((_, itemIndex) => itemIndex !== index),
                      }))}>Remove fee item</button>
                    </fieldset>
                  ))}
                  <label className="service-info-only">
                    <input type="checkbox" checked={form.isFreeService} onChange={(e) => updateService("isFreeService", e.target.checked)} />
                    This is a free service
                  </label>
                  <div className="form-grid">
                    <div className="form-group"><label htmlFor="service-government-fee">{form.key === "residence_certificate" ? "Government service charge (INR)" : "Government fee (INR)"}</label><input id="service-government-fee" type="number" min="0" step="0.01" value={form.governmentFee} onChange={(e) => updateService("governmentFee", e.target.value)} /></div>
                    <div className="form-group"><label htmlFor="service-charge">Akshaya service charge (INR)</label><input id="service-charge" type="number" min="0" step="0.01" value={form.serviceCharge} onChange={(e) => updateService("serviceCharge", e.target.value)} /></div>
                    <div className="form-group"><label htmlFor="service-other-charges">Additional charges, if applicable (INR)</label><input id="service-other-charges" type="number" min="0" step="0.01" value={form.otherCharges} onChange={(e) => updateService("otherCharges", e.target.value)} /></div>
                    {form.key === "residence_certificate" && (
                      <>
                        <div className="form-group"><label htmlFor="service-stamp-charge">Stamp charge (INR, if applicable)</label><input id="service-stamp-charge" type="number" min="0" step="0.01" value={form.stampCharge} onChange={(e) => updateService("stampCharge", e.target.value)} /></div>
                        <div className="form-group"><label htmlFor="service-scanning-charge">Scanning / printing charge per page (INR)</label><input id="service-scanning-charge" type="number" min="0" step="0.01" value={form.scanningPrintingChargePerPage} onChange={(e) => updateService("scanningPrintingChargePerPage", e.target.value)} /></div>
                      </>
                    )}
                    <div className="form-group"><label htmlFor="service-total-fee">{form.key === "residence_certificate" ? "Calculated base total before per-page charges (INR)" : "Total fee (INR; enter the official total)"}</label><input id="service-total-fee" type="number" min="0" step="0.01" value={form.key === "residence_certificate" ? residenceBaseTotal(form) : form.feeTotal} onChange={(e) => updateService("feeTotal", e.target.value)} readOnly={form.key === "residence_certificate"} /></div>
                    <div className="form-group"><label htmlFor="service-fee-info-en">Fee notes (English)</label><textarea id="service-fee-info-en" value={form.feeInformation_en} onChange={(e) => updateService("feeInformation_en", e.target.value)} /></div>
                    <div className="form-group"><label htmlFor="service-fee-info-ml">Fee notes (Malayalam)</label><textarea id="service-fee-info-ml" value={form.feeInformation_ml} onChange={(e) => updateService("feeInformation_ml", e.target.value)} /></div>
                    {form.key === "residence_certificate" && (
                      <>
                        <div className="form-group"><label htmlFor="service-concessions-en">Fee concessions (English)</label><textarea id="service-concessions-en" value={form.concessions_en} onChange={(e) => updateService("concessions_en", e.target.value)} /></div>
                        <div className="form-group"><label htmlFor="service-concessions-ml">Fee concessions (Malayalam)</label><textarea id="service-concessions-ml" value={form.concessions_ml} onChange={(e) => updateService("concessions_ml", e.target.value)} /></div>
                      </>
                    )}
                  </div>
                </section>
              </section>
              <section className="service-details-form-section" aria-label="Related documents and services">
                <h3>Related Documents &amp; Services</h3>
                <section className="service-entry-editor" aria-label="Related documents and services">
                  <div className="service-fields-header">
                    <strong>Related documents and services</strong>
                    <button type="button" onClick={() => setForm((current) => ({
                      ...current,
                      relatedDocumentsDetailed: [...current.relatedDocumentsDetailed, { ...EMPTY_RELATED_DOCUMENT }],
                    }))}>＋ Add related item</button>
                  </div>
                  {form.relatedDocumentsDetailed.map((document, index) => (
                    <fieldset className="service-entry-card" key={`related-${index}`}>
                      <legend>Related document {index + 1}</legend>
                      <div className="form-grid">
                        <div className="form-group"><label htmlFor={`related-document-${index}-name-en`}>Name (English)</label><input id={`related-document-${index}-name-en`} value={document.name_en} onChange={(e) => updateDocument("relatedDocumentsDetailed", index, "name_en", e.target.value)} /></div>
                        <div className="form-group"><label htmlFor={`related-document-${index}-name-ml`}>Name (Malayalam)</label><input id={`related-document-${index}-name-ml`} value={document.name_ml} onChange={(e) => updateDocument("relatedDocumentsDetailed", index, "name_ml", e.target.value)} /></div>
                        <div className="form-group"><label htmlFor={`related-document-${index}-description-en`}>Description (English)</label><textarea id={`related-document-${index}-description-en`} value={document.description_en} onChange={(e) => updateDocument("relatedDocumentsDetailed", index, "description_en", e.target.value)} /></div>
                        <div className="form-group"><label htmlFor={`related-document-${index}-description-ml`}>Description (Malayalam)</label><textarea id={`related-document-${index}-description-ml`} value={document.description_ml} onChange={(e) => updateDocument("relatedDocumentsDetailed", index, "description_ml", e.target.value)} /></div>
                        <div className="form-group"><label htmlFor={`related-document-${index}-service-key`}>Related service key (optional)</label><input id={`related-document-${index}-service-key`} value={document.serviceKey} onChange={(e) => updateDocument("relatedDocumentsDetailed", index, "serviceKey", e.target.value)} /></div>
                        <div className="form-group"><label htmlFor={`related-document-${index}-route`}>Internal route (optional)</label><input id={`related-document-${index}-route`} value={document.to} onChange={(e) => updateDocument("relatedDocumentsDetailed", index, "to", e.target.value)} placeholder="/services" /></div>
                        <div className="form-group"><label htmlFor={`related-document-${index}-url`}>Official link (HTTP or HTTPS)</label><input id={`related-document-${index}-url`} type="url" value={document.url} onChange={(e) => updateDocument("relatedDocumentsDetailed", index, "url", e.target.value)} placeholder="https://" /></div>
                      </div>
                      <button type="button" className="danger-action" onClick={() => setForm((current) => ({
                        ...current,
                        relatedDocumentsDetailed: current.relatedDocumentsDetailed.filter((_, itemIndex) => itemIndex !== index),
                      }))}>Remove related document</button>
                    </fieldset>
                  ))}
                </section>
              </section>
              <section className="service-details-form-section" aria-label="Processing time">
                <h3>Processing Time</h3>
                <div className="form-grid">
                  <div className="form-group"><label htmlFor="service-processing-en">Application processing time (English)</label><textarea id="service-processing-en" value={form.processingTime_en} onChange={(e) => updateService("processingTime_en", e.target.value)} /></div>
                  <div className="form-group"><label htmlFor="service-processing-ml">Application processing time (Malayalam)</label><textarea id="service-processing-ml" value={form.processingTime_ml} onChange={(e) => updateService("processingTime_ml", e.target.value)} /></div>
                  <div className="form-group"><label htmlFor="service-delivery-en">Expected completion time (English)</label><input id="service-delivery-en" value={form.expectedDelivery_en} onChange={(e) => updateService("expectedDelivery_en", e.target.value)} /></div>
                  <div className="form-group"><label htmlFor="service-delivery-ml">Expected completion time (Malayalam)</label><input id="service-delivery-ml" value={form.expectedDelivery_ml} onChange={(e) => updateService("expectedDelivery_ml", e.target.value)} /></div>
                </div>
              </section>
              <section className="service-details-form-section" aria-label="Validity information">
                <h3>Validity Information</h3>
                <div className="form-grid">
                  <div className="form-group"><label htmlFor="service-validity-en">Validity and conditions (English)</label><textarea id="service-validity-en" value={form.validity_en} onChange={(e) => updateService("validity_en", e.target.value)} /></div>
                  <div className="form-group"><label htmlFor="service-validity-ml">Validity and conditions (Malayalam)</label><textarea id="service-validity-ml" value={form.validity_ml} onChange={(e) => updateService("validity_ml", e.target.value)} /></div>
                </div>
              </section>
              <section className="service-fields-editor" aria-label="Application form fields">
                <div className="service-fields-header">
                  <strong>Application form fields</strong>
                  <button type="button" onClick={() => setForm((current) => ({ ...current, fields: [...current.fields, { ...EMPTY_FIELD }] }))}>＋ Add field</button>
                </div>
                <p className="service-schema-note">This schema supports field keys, bilingual labels and prompts, and spelling confirmation; field types and applicant required/optional flags are not stored.</p>
                {form.fields.map((field, index) => (
                  <fieldset className="service-field-card" key={`${index}-${field.key}`}>
                    <legend>Field {index + 1}</legend>
                    <div className="form-grid">
                      <div className="form-group"><label htmlFor={`service-field-${index}-key`}>Field key</label><input id={`service-field-${index}-key`} value={field.key} onChange={(e) => updateServiceField(index, "key", e.target.value)} required /></div>
                      <div className="form-group"><label htmlFor={`service-field-${index}-label-en`}>Label (English)</label><input id={`service-field-${index}-label-en`} value={field.label_en} onChange={(e) => updateServiceField(index, "label_en", e.target.value)} required /></div>
                      <div className="form-group"><label htmlFor={`service-field-${index}-label-ml`}>Label (Malayalam)</label><input id={`service-field-${index}-label-ml`} value={field.label_ml} onChange={(e) => updateServiceField(index, "label_ml", e.target.value)} required /></div>
                      <div className="form-group"><label htmlFor={`service-field-${index}-prompt-en`}>Prompt (English)</label><textarea id={`service-field-${index}-prompt-en`} value={field.prompt_en} onChange={(e) => updateServiceField(index, "prompt_en", e.target.value)} required /></div>
                      <div className="form-group"><label htmlFor={`service-field-${index}-prompt-ml`}>Prompt (Malayalam)</label><textarea id={`service-field-${index}-prompt-ml`} value={field.prompt_ml} onChange={(e) => updateServiceField(index, "prompt_ml", e.target.value)} required /></div>
                    </div>
                    <div className="service-field-footer">
                      <label><input type="checkbox" checked={field.confirmSpelling} onChange={(e) => updateServiceField(index, "confirmSpelling", e.target.checked)} /> Confirm spelling</label>
                      <button type="button" className="danger-action" onClick={() => setForm((current) => ({ ...current, fields: current.fields.filter((_, fieldIndex) => fieldIndex !== index) }))}>Remove field</button>
                    </div>
                  </fieldset>
                ))}
              </section>
              </fieldset>
              <div className="service-form-actions">
                <button className="btn btn-outline" type="button" onClick={closeServiceForm} disabled={saving}>Cancel</button>
                <button className="btn btn-primary service-save" type="submit" disabled={saving || !serviceFormReady || loadingServiceDetails}>
                  {saving ? "Saving…" : editingId ? "Save changes" : "Create service"}
                </button>
              </div>
            </form>
          </aside>
        </>
      )}

    </div>
  );
}
