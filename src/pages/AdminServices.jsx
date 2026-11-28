import { useEffect, useState } from "react";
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

const EMPTY_DOCUMENT = { name_en: "", name_ml: "", description_en: "", description_ml: "" };
const EMPTY_RELATED_DOCUMENT = {
  name_en: "",
  name_ml: "",
  description_en: "",
  description_ml: "",
  url: "",
};
const parseLines = (value) => value.split(/\r?\n/).map((item) => item.trim()).filter(Boolean);
const parseFee = (value) => value === "" ? null : Number(value);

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
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState("");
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
      const [serviceRes, categoryRes] = await Promise.all([
        api.get("/services"),
        api.get("/categories"),
      ]);
      setServices(serviceRes.data);
      setCategories(categoryRes.data);
    } catch (err) {
      if (err.response?.status === 401) handleLogout();
      else setError("Failed to load services.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadServices();
  }, []);

  const openAddService = () => {
    setEditingId(null);
    setError("");
    setSuccess("");
    setForm({ ...EMPTY_SERVICE, category: categories[0]?.name || "" });
    setModalOpen(true);
  };

  const openEditService = (service) => {
    setEditingId(service._id);
    setError("");
    setSuccess("");
    setForm({
      ...EMPTY_SERVICE,
      ...service,
      keywords: Array.isArray(service.keywords) ? service.keywords.join(", ") : "",
      fields: (service.fields || []).map((field) => ({ ...EMPTY_FIELD, ...field })),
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
        ? service.requiredDocumentsDetailed.map((item) => ({ ...EMPTY_DOCUMENT, ...item }))
        : legacyDocumentEntries(service.requiredDocuments_en || [], service.requiredDocuments_ml || []),
      relatedDocumentsDetailed: service.relatedDocumentsDetailed?.length
        ? service.relatedDocumentsDetailed.map((item) => ({ ...EMPTY_RELATED_DOCUMENT, ...item }))
        : legacyDocumentEntries(service.relatedDocuments_en || [], service.relatedDocuments_ml || [], true),
    });
    setModalOpen(true);
  };

  const saveService = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    setSuccess("");
    const numericFields = [
      "governmentFee",
      "serviceCharge",
      "otherCharges",
      "stampCharge",
      "scanningPrintingChargePerPage",
      "feeTotal",
    ];
    if (numericFields.some((field) => form[field] !== "" && (!Number.isFinite(Number(form[field])) || Number(form[field]) < 0))) {
      setError("Fees must be valid amounts of zero or more.");
      setSaving(false);
      return;
    }
    if (form.requiredDocumentsDetailed.some((item) =>
      !item.name_en.trim() ||
      !item.name_ml.trim() ||
      (form.key === "residence_certificate" && (!item.description_en.trim() || !item.description_ml.trim()))
    )) {
      setError(form.key === "residence_certificate"
        ? "Enter each document name and description in English and Malayalam, or remove the incomplete row."
        : "Enter each required document name in English and Malayalam, or remove the empty row.");
      setSaving(false);
      return;
    }
    if (form.relatedDocumentsDetailed.some((item) =>
      !item.name_en.trim() || !item.name_ml.trim() || !isHttpUrl(item.url.trim())
    )) {
      setError("Enter each related document name in both languages and use a valid HTTP or HTTPS link.");
      setSaving(false);
      return;
    }

    const requiredDocumentsDetailed = form.requiredDocumentsDetailed.map((item) => ({
      ...item,
      name_en: item.name_en.trim(),
      name_ml: item.name_ml.trim(),
      description_en: item.description_en.trim(),
      description_ml: item.description_ml.trim(),
    }));
    const relatedDocumentsDetailed = form.relatedDocumentsDetailed.map((item) => ({
      ...item,
      name_en: item.name_en.trim(),
      name_ml: item.name_ml.trim(),
      url: item.url.trim(),
    }));
    const payload = {
      ...form,
      _id: undefined,
      __v: undefined,
      createdAt: undefined,
      updatedAt: undefined,
      keywords: form.keywords
        .split(",")
        .map((item) => item.trim())
        .filter(Boolean),
      requiredDocumentsDetailed,
      requiredDocuments_en: requiredDocumentsDetailed.map((item) => item.name_en),
      requiredDocuments_ml: requiredDocumentsDetailed.map((item) => item.name_ml),
      registrationRequirements_en: parseLines(form.registrationRequirements_en),
      registrationRequirements_ml: parseLines(form.registrationRequirements_ml),
      governmentFee: parseFee(form.governmentFee),
      serviceCharge: parseFee(form.serviceCharge),
      otherCharges: parseFee(form.otherCharges),
      stampCharge: parseFee(form.stampCharge),
      scanningPrintingChargePerPage: parseFee(form.scanningPrintingChargePerPage),
      feeTotal: form.key === "residence_certificate"
        ? parseFee(String(residenceBaseTotal(form)))
        : parseFee(form.feeTotal),
      relatedDocumentsDetailed,
      relatedDocuments_en: relatedDocumentsDetailed.map((item) =>
        item.description_en ? `${item.name_en} — ${item.description_en}` : item.name_en
      ),
      relatedDocuments_ml: relatedDocumentsDetailed.map((item) =>
        item.description_ml ? `${item.name_ml} — ${item.description_ml}` : item.name_ml
      ),
    };
    try {
      if (editingId) await api.patch(`/services/${editingId}`, payload);
      else await api.post("/services", payload);
      setModalOpen(false);
      await loadServices();
      setSuccess(editingId ? "Service details saved successfully." : "Service created successfully.");
      window.setTimeout(() => setSuccess(""), 5000);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to save service.");
    } finally {
      setSaving(false);
    }
  };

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
          <div className="officer-page-heading">
            <div><span className="officer-breadcrumb">Officer / Services</span><h1>Service Management</h1></div>
            <div className="service-management-actions">
              <button className="btn btn-primary service-add-button" onClick={openAddService}>＋ Add new service</button>
            </div>
          </div>

          {error && !modalOpen && <div className="panel-state panel-error">{error}</div>}
          {success && <div className="service-save-success" role="status">{success}</div>}
          {loading ? <div className="panel-state">Loading services…</div> : (
            <section className="service-grid">
              {services.map((service) => (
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
              {!services.length && <div className="panel-state service-empty"><strong>No services available</strong><button className="btn btn-primary" onClick={openAddService}>Add first service</button></div>}
            </section>
          )}

        </div>
      </main>

      {modalOpen && (
        <>
          <button className="detail-backdrop" aria-label="Close service form" onClick={() => setModalOpen(false)} />
          <aside className="service-modal">
            <div className="detail-header"><div><span>{editingId ? "Edit" : "Add"} service</span><h2>{editingId ? form.name_en : "New service"}</h2></div><button onClick={() => setModalOpen(false)} aria-label="Close">×</button></div>
            <form className="service-form" onSubmit={saveService}>
              {error && <div className="panel-state panel-error" role="alert">{error}</div>}
              <div className="form-grid">
                <div className="form-group"><label htmlFor="service-key">Service key</label><input id="service-key" value={form.key} onChange={(e) => updateService("key", e.target.value)} placeholder="residence_certificate" required readOnly={Boolean(editingId)} /></div>
                <div className="form-group"><label htmlFor="service-category">Category</label><select id="service-category" value={form.category} onChange={(e) => updateService("category", e.target.value)} required><option value="" disabled>Select category</option>{categories.map((category) => <option key={category._id} value={category.name}>{lang === "ml" && category.name_ml ? category.name_ml : category.name}</option>)}</select>{categories.length === 0 && <small>Create a category before adding a service.</small>}</div>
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
              <section className="service-details-form-section">
                <h3>Public service details</h3>
                <div className="form-grid">
                  <div className="form-group"><label htmlFor="service-purpose-en">Purpose (English)</label><textarea id="service-purpose-en" value={form.purpose_en} onChange={(e) => updateService("purpose_en", e.target.value)} /></div>
                  <div className="form-group"><label htmlFor="service-purpose-ml">Purpose (Malayalam)</label><textarea id="service-purpose-ml" value={form.purpose_ml} onChange={(e) => updateService("purpose_ml", e.target.value)} /></div>
                  {["income_certificate", "complaint_registration", "welfare_scheme_enquiry"].includes(form.key) && (
                    <>
                      <div className="form-group"><label htmlFor="service-documents-note-en">Documents note (English)</label><textarea id="service-documents-note-en" value={form.documentsDisclaimer_en} onChange={(e) => updateService("documentsDisclaimer_en", e.target.value)} /></div>
                      <div className="form-group"><label htmlFor="service-documents-note-ml">Documents note (Malayalam)</label><textarea id="service-documents-note-ml" value={form.documentsDisclaimer_ml} onChange={(e) => updateService("documentsDisclaimer_ml", e.target.value)} /></div>
                    </>
                  )}
                  <div className="form-group"><label htmlFor="service-registration-en">New registration requirements (English, one per line)</label><textarea id="service-registration-en" value={form.registrationRequirements_en} onChange={(e) => updateService("registrationRequirements_en", e.target.value)} /></div>
                  <div className="form-group"><label htmlFor="service-registration-ml">New registration requirements (Malayalam, one per line)</label><textarea id="service-registration-ml" value={form.registrationRequirements_ml} onChange={(e) => updateService("registrationRequirements_ml", e.target.value)} /></div>
                  <div className="form-group"><label htmlFor="service-processing-en">Processing time (English)</label><input id="service-processing-en" value={form.processingTime_en} onChange={(e) => updateService("processingTime_en", e.target.value)} /></div>
                  <div className="form-group"><label htmlFor="service-processing-ml">Processing time (Malayalam)</label><input id="service-processing-ml" value={form.processingTime_ml} onChange={(e) => updateService("processingTime_ml", e.target.value)} /></div>
                  <div className="form-group"><label htmlFor="service-delivery-en">Expected delivery time (English)</label><input id="service-delivery-en" value={form.expectedDelivery_en} onChange={(e) => updateService("expectedDelivery_en", e.target.value)} /></div>
                  <div className="form-group"><label htmlFor="service-delivery-ml">Expected delivery time (Malayalam)</label><input id="service-delivery-ml" value={form.expectedDelivery_ml} onChange={(e) => updateService("expectedDelivery_ml", e.target.value)} /></div>
                  <div className="form-group"><label htmlFor="service-validity-en">Validity (English)</label><input id="service-validity-en" value={form.validity_en} onChange={(e) => updateService("validity_en", e.target.value)} /></div>
                  <div className="form-group"><label htmlFor="service-validity-ml">Validity (Malayalam)</label><input id="service-validity-ml" value={form.validity_ml} onChange={(e) => updateService("validity_ml", e.target.value)} /></div>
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
                      <button type="button" className="danger-action" onClick={() => setForm((current) => ({
                        ...current,
                        requiredDocumentsDetailed: current.requiredDocumentsDetailed.filter((_, itemIndex) => itemIndex !== index),
                      }))}>Remove document</button>
                    </fieldset>
                  ))}
                </section>
                <section className="service-entry-editor" aria-label="Fee details">
                  <h4>Fee details</h4>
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
                <section className="service-entry-editor" aria-label="Related documents">
                  <div className="service-fields-header">
                    <strong>Related documents</strong>
                    <button type="button" onClick={() => setForm((current) => ({
                      ...current,
                      relatedDocumentsDetailed: [...current.relatedDocumentsDetailed, { ...EMPTY_RELATED_DOCUMENT }],
                    }))}>＋ Add related document</button>
                  </div>
                  {form.relatedDocumentsDetailed.map((document, index) => (
                    <fieldset className="service-entry-card" key={`related-${index}`}>
                      <legend>Related document {index + 1}</legend>
                      <div className="form-grid">
                        <div className="form-group"><label htmlFor={`related-document-${index}-name-en`}>Name (English)</label><input id={`related-document-${index}-name-en`} value={document.name_en} onChange={(e) => updateDocument("relatedDocumentsDetailed", index, "name_en", e.target.value)} /></div>
                        <div className="form-group"><label htmlFor={`related-document-${index}-name-ml`}>Name (Malayalam)</label><input id={`related-document-${index}-name-ml`} value={document.name_ml} onChange={(e) => updateDocument("relatedDocumentsDetailed", index, "name_ml", e.target.value)} /></div>
                        <div className="form-group"><label htmlFor={`related-document-${index}-description-en`}>Description (English)</label><textarea id={`related-document-${index}-description-en`} value={document.description_en} onChange={(e) => updateDocument("relatedDocumentsDetailed", index, "description_en", e.target.value)} /></div>
                        <div className="form-group"><label htmlFor={`related-document-${index}-description-ml`}>Description (Malayalam)</label><textarea id={`related-document-${index}-description-ml`} value={document.description_ml} onChange={(e) => updateDocument("relatedDocumentsDetailed", index, "description_ml", e.target.value)} /></div>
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
              <section className="service-fields-editor" aria-label="Application form fields">
                <div className="service-fields-header">
                  <strong>Application form fields</strong>
                  <button type="button" onClick={() => setForm((current) => ({ ...current, fields: [...current.fields, { ...EMPTY_FIELD }] }))}>＋ Add field</button>
                </div>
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
              <button className="btn btn-primary service-save" type="submit" disabled={saving}>{saving ? "Saving…" : editingId ? "Save changes" : "Create service"}</button>
            </form>
          </aside>
        </>
      )}

    </div>
  );
}
