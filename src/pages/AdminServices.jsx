import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api/axios";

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
  feeInformation_en: "",
  feeInformation_ml: "",
  relatedDocuments_en: "",
  relatedDocuments_ml: "",
  processingTime_en: "",
  processingTime_ml: "",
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

const parseLines = (value) => value.split(/\r?\n/).map((item) => item.trim()).filter(Boolean);
const parseFee = (value) => value === "" ? null : Number(value);

export default function AdminServices({ lang }) {
  const navigate = useNavigate();
  const [services, setServices] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [categoryModalOpen, setCategoryModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [categoryEditingId, setCategoryEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_SERVICE);
  const [categoryForm, setCategoryForm] = useState({ name: "", name_ml: "" });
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
    setForm({ ...EMPTY_SERVICE, category: categories[0]?.name || "" });
    setModalOpen(true);
  };

  const openEditService = (service) => {
    setEditingId(service._id);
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
      relatedDocuments_en: (service.relatedDocuments_en || []).join("\n"),
      relatedDocuments_ml: (service.relatedDocuments_ml || []).join("\n"),
    });
    setModalOpen(true);
  };

  const saveService = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    const payload = {
      ...form,
      keywords: form.keywords
        .split(",")
        .map((item) => item.trim())
        .filter(Boolean),
      requiredDocuments_en: parseLines(form.requiredDocuments_en),
      requiredDocuments_ml: parseLines(form.requiredDocuments_ml),
      registrationRequirements_en: parseLines(form.registrationRequirements_en),
      registrationRequirements_ml: parseLines(form.registrationRequirements_ml),
      governmentFee: parseFee(form.governmentFee),
      serviceCharge: parseFee(form.serviceCharge),
      otherCharges: parseFee(form.otherCharges),
      relatedDocuments_en: parseLines(form.relatedDocuments_en),
      relatedDocuments_ml: parseLines(form.relatedDocuments_ml),
    };
    try {
      if (editingId) await api.patch(`/services/${editingId}`, payload);
      else await api.post("/services", payload);
      setModalOpen(false);
      await loadServices();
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

  const openAddCategory = () => {
    setCategoryEditingId(null);
    setCategoryForm({ name: "", name_ml: "" });
    setCategoryModalOpen(true);
  };

  const openEditCategory = (category) => {
    setCategoryEditingId(category._id);
    setCategoryForm({
      name: category.name,
      name_ml: category.name_ml,
    });
    setCategoryModalOpen(true);
  };

  const saveCategory = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    const payload = { ...categoryForm };
    try {
      if (categoryEditingId) await api.patch(`/categories/${categoryEditingId}`, payload);
      else await api.post("/categories", payload);
      setCategoryModalOpen(false);
      await loadServices();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to save category.");
    } finally {
      setSaving(false);
    }
  };

  const removeCategory = async (category) => {
    if (!window.confirm(`Delete ${category.name}?`)) return;
    try {
      await api.delete(`/categories/${category._id}`);
      await loadServices();
    } catch (err) {
      alert(err.response?.data?.message || "Failed to delete category.");
    }
  };

  const updateCategory = (name, value) => setCategoryForm((current) => ({ ...current, [name]: value }));

  return (
    <div className="officer-panel">
      {sidebarOpen && <button className="panel-backdrop" aria-label="Close menu" onClick={() => setSidebarOpen(false)} />}
      <aside className={`officer-sidebar${sidebarOpen ? " open" : ""}`}>
        <div className="officer-brand"><span className="officer-brand-mark">🌾</span><div><strong>Gramaswara</strong><small>Officer Panel</small></div></div>
        <nav className="officer-nav" aria-label="Officer navigation">
          <button onClick={() => navigate("/officer/dashboard")}><span>▦</span> Dashboard</button>
          <button onClick={() => navigate("/officer/applications")}><span>▤</span> Applications</button>
          <button className="active" onClick={() => setSidebarOpen(false)}><span>◆</span> Services</button>
          <button className="officer-category-action" onClick={openAddCategory}><span>＋</span> Add category</button>
        </nav>
        <div className="officer-profile"><div className="officer-avatar">{adminName.charAt(0).toUpperCase()}</div><div><strong>{adminName}</strong><small>Village Officer</small></div><button onClick={handleLogout} aria-label="Logout">⏻</button></div>
      </aside>

      <main className="officer-main">
        <button className="officer-menu mobile-only" onClick={() => setSidebarOpen(true)} aria-label="Open menu">☰</button>
        <div className="officer-content officer-page-content">
          <div className="officer-page-heading">
            <div><span className="officer-breadcrumb">Officer / Services</span><h1>Service Management</h1></div>
            <div className="service-management-actions">
              <button className="btn btn-primary service-add-button" onClick={openAddService}>＋ Add new service</button>
            </div>
          </div>

          {error && <div className="panel-state panel-error">{error}</div>}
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

          {!loading && categories.length > 0 && (
            <section className="category-manager">
              <div className="category-manager-heading">
                <div><h2>Categories</h2><p>{categories.length} categories available</p></div>
              </div>
              <div className="category-chips">
                {categories.map((category) => (
                  <div className="category-chip" key={category._id}>
                    <span>{lang === "ml" && category.name_ml ? category.name_ml : category.name}</span>
                    <button onClick={() => openEditCategory(category)} title="Edit category">✎</button>
                    <button onClick={() => removeCategory(category)} title="Delete category">×</button>
                  </div>
                ))}
              </div>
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
              <div className="form-grid">
                <div className="form-group"><label htmlFor="service-key">Service key</label><input id="service-key" value={form.key} onChange={(e) => updateService("key", e.target.value)} placeholder="residence_certificate" required /></div>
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
                  <div className="form-group"><label htmlFor="service-documents-en">Required documents (English, one per line)</label><textarea id="service-documents-en" value={form.requiredDocuments_en} onChange={(e) => updateService("requiredDocuments_en", e.target.value)} /></div>
                  <div className="form-group"><label htmlFor="service-documents-ml">Required documents (Malayalam, one per line)</label><textarea id="service-documents-ml" value={form.requiredDocuments_ml} onChange={(e) => updateService("requiredDocuments_ml", e.target.value)} /></div>
                  {["income_certificate", "complaint_registration", "welfare_scheme_enquiry"].includes(form.key) && (
                    <>
                      <div className="form-group"><label htmlFor="service-documents-note-en">Documents note (English)</label><textarea id="service-documents-note-en" value={form.documentsDisclaimer_en} onChange={(e) => updateService("documentsDisclaimer_en", e.target.value)} /></div>
                      <div className="form-group"><label htmlFor="service-documents-note-ml">Documents note (Malayalam)</label><textarea id="service-documents-note-ml" value={form.documentsDisclaimer_ml} onChange={(e) => updateService("documentsDisclaimer_ml", e.target.value)} /></div>
                    </>
                  )}
                  <div className="form-group"><label htmlFor="service-registration-en">New registration requirements (English, one per line)</label><textarea id="service-registration-en" value={form.registrationRequirements_en} onChange={(e) => updateService("registrationRequirements_en", e.target.value)} /></div>
                  <div className="form-group"><label htmlFor="service-registration-ml">New registration requirements (Malayalam, one per line)</label><textarea id="service-registration-ml" value={form.registrationRequirements_ml} onChange={(e) => updateService("registrationRequirements_ml", e.target.value)} /></div>
                  <div className="form-group"><label htmlFor="service-government-fee">Government fee (INR)</label><input id="service-government-fee" type="number" min="0" step="0.01" value={form.governmentFee} onChange={(e) => updateService("governmentFee", e.target.value)} /></div>
                  <div className="form-group"><label htmlFor="service-charge">Service charge (INR)</label><input id="service-charge" type="number" min="0" step="0.01" value={form.serviceCharge} onChange={(e) => updateService("serviceCharge", e.target.value)} /></div>
                  <div className="form-group"><label htmlFor="service-other-charges">Other applicable charges (INR)</label><input id="service-other-charges" type="number" min="0" step="0.01" value={form.otherCharges} onChange={(e) => updateService("otherCharges", e.target.value)} /></div>
                  {["complaint_registration", "welfare_scheme_enquiry"].includes(form.key) && (
                    <>
                      <div className="form-group"><label htmlFor="service-fee-info-en">Fee information (English)</label><textarea id="service-fee-info-en" value={form.feeInformation_en} onChange={(e) => updateService("feeInformation_en", e.target.value)} /></div>
                      <div className="form-group"><label htmlFor="service-fee-info-ml">Fee information (Malayalam)</label><textarea id="service-fee-info-ml" value={form.feeInformation_ml} onChange={(e) => updateService("feeInformation_ml", e.target.value)} /></div>
                    </>
                  )}
                  <div className="form-group"><label htmlFor="service-related-en">Related documents (English, one per line)</label><textarea id="service-related-en" value={form.relatedDocuments_en} onChange={(e) => updateService("relatedDocuments_en", e.target.value)} /></div>
                  <div className="form-group"><label htmlFor="service-related-ml">Related documents (Malayalam, one per line)</label><textarea id="service-related-ml" value={form.relatedDocuments_ml} onChange={(e) => updateService("relatedDocuments_ml", e.target.value)} /></div>
                  <div className="form-group"><label htmlFor="service-processing-en">Processing time (English)</label><input id="service-processing-en" value={form.processingTime_en} onChange={(e) => updateService("processingTime_en", e.target.value)} /></div>
                  <div className="form-group"><label htmlFor="service-processing-ml">Processing time (Malayalam)</label><input id="service-processing-ml" value={form.processingTime_ml} onChange={(e) => updateService("processingTime_ml", e.target.value)} /></div>
                  <div className="form-group"><label htmlFor="service-validity-en">Validity (English)</label><input id="service-validity-en" value={form.validity_en} onChange={(e) => updateService("validity_en", e.target.value)} /></div>
                  <div className="form-group"><label htmlFor="service-validity-ml">Validity (Malayalam)</label><input id="service-validity-ml" value={form.validity_ml} onChange={(e) => updateService("validity_ml", e.target.value)} /></div>
                </div>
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

      {categoryModalOpen && (
        <>
          <button className="detail-backdrop" aria-label="Close category form" onClick={() => setCategoryModalOpen(false)} />
          <aside className="service-modal">
            <div className="detail-header"><div><span>{categoryEditingId ? "Edit" : "Add"} category</span><h2>{categoryEditingId ? categoryForm.name : "New category"}</h2></div><button onClick={() => setCategoryModalOpen(false)} aria-label="Close">×</button></div>
            <form className="service-form" onSubmit={saveCategory}>
              <div className="form-grid">
                <div className="form-group"><label htmlFor="category-name-en">Name (English)</label><input id="category-name-en" value={categoryForm.name} onChange={(e) => updateCategory("name", e.target.value)} required /></div>
                <div className="form-group"><label htmlFor="category-name-ml">Name (Malayalam)</label><input id="category-name-ml" value={categoryForm.name_ml} onChange={(e) => updateCategory("name_ml", e.target.value)} required /></div>
              </div>
              <button className="btn btn-primary service-save" type="submit" disabled={saving}>{saving ? "Saving…" : categoryEditingId ? "Save changes" : "Create category"}</button>
            </form>
          </aside>
        </>
      )}
    </div>
  );
}
