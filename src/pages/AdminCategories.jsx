import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api/axios";
import OfficerSidebar from "../components/OfficerSidebar";

const EMPTY_CATEGORY = { name: "", name_ml: "" };

export default function AdminCategories({ lang }) {
  const navigate = useNavigate();
  const [categories, setCategories] = useState([]);
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [categoryModalOpen, setCategoryModalOpen] = useState(false);
  const [categoryEditingId, setCategoryEditingId] = useState(null);
  const [categoryForm, setCategoryForm] = useState(EMPTY_CATEGORY);
  const [selectedServiceId, setSelectedServiceId] = useState("");
  const [selectedCategoryId, setSelectedCategoryId] = useState("");
  const [saving, setSaving] = useState(false);
  const adminName = localStorage.getItem("gramaswara_admin_name") || "Officer";

  const handleLogout = () => {
    localStorage.removeItem("gramaswara_admin_token");
    localStorage.removeItem("gramaswara_admin_name");
    navigate("/officer/login");
  };

  const loadData = async () => {
    setLoading(true);
    setError("");
    try {
      const [categoryResponse, serviceResponse] = await Promise.all([
        api.get("/categories"),
        api.get("/services"),
      ]);
      setCategories(categoryResponse.data);
      setServices(serviceResponse.data);
    } catch (requestError) {
      if (requestError.response?.status === 401) handleLogout();
      else setError(requestError.response?.data?.message || "Failed to load categories and services.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const categoriesWithServices = useMemo(() => categories.map((category) => ({
    ...category,
    services: services.filter((service) => service.category === category.name),
  })), [categories, services]);

  const filteredCategories = useMemo(() => {
    const term = search.trim().toLowerCase();
    return categoriesWithServices.filter((category) => {
      const matchesFilter = filter === "all" ||
        (filter === "assigned" && category.services.length > 0) ||
        (filter === "empty" && category.services.length === 0);
      const matchesSearch = !term || [
        category.name,
        category.name_ml,
        ...category.services.flatMap((service) => [service.name_en, service.name_ml]),
      ].filter(Boolean).some((value) => value.toLowerCase().includes(term));
      return matchesFilter && matchesSearch;
    });
  }, [categoriesWithServices, filter, search]);

  const openAddCategory = () => {
    setCategoryEditingId(null);
    setCategoryForm(EMPTY_CATEGORY);
    setError("");
    setSuccess("");
    setCategoryModalOpen(true);
  };

  const openEditCategory = (category) => {
    setCategoryEditingId(category._id);
    setCategoryForm({ name: category.name, name_ml: category.name_ml || "" });
    setError("");
    setSuccess("");
    setCategoryModalOpen(true);
  };

  const saveCategory = async (event) => {
    event.preventDefault();
    const payload = {
      name: categoryForm.name.trim(),
      name_ml: categoryForm.name_ml.trim(),
    };
    if (!payload.name || !payload.name_ml) {
      setError("Enter the category name in both English and Malayalam.");
      return;
    }

    setSaving(true);
    setError("");
    try {
      if (categoryEditingId) await api.patch(`/categories/${categoryEditingId}`, payload);
      else await api.post("/categories", payload);
      setCategoryModalOpen(false);
      setSuccess(categoryEditingId ? "Category updated successfully." : "Category created successfully.");
      await loadData();
    } catch (requestError) {
      if (requestError.response?.status === 401) handleLogout();
      else setError(requestError.response?.data?.message || "Failed to save category.");
    } finally {
      setSaving(false);
    }
  };

  const removeCategory = async (category) => {
    if (category.services.length > 0) {
      setError("Reassign this category's services before deleting it.");
      return;
    }
    if (!window.confirm(`Delete ${category.name}?`)) return;

    setError("");
    setSuccess("");
    try {
      await api.delete(`/categories/${category._id}`);
      setSuccess("Category deleted successfully.");
      await loadData();
    } catch (requestError) {
      if (requestError.response?.status === 401) handleLogout();
      else setError(requestError.response?.data?.message || "Failed to delete category.");
    }
  };

  const assignService = async (event) => {
    event.preventDefault();
    const service = services.find((item) => item._id === selectedServiceId);
    const category = categories.find((item) => item._id === selectedCategoryId);
    if (!service || !category) {
      setError("Select both a service and a category.");
      return;
    }
    if (service.category === category.name) {
      setError("This service is already assigned to that category.");
      return;
    }

    setSaving(true);
    setError("");
    setSuccess("");
    try {
      await api.patch(`/services/${service._id}`, { category: category.name });
      setSuccess(`${service.name_en} assigned to ${category.name}.`);
      setSelectedServiceId("");
      setSelectedCategoryId("");
      await loadData();
    } catch (requestError) {
      if (requestError.response?.status === 401) handleLogout();
      else setError(requestError.response?.data?.message || "Failed to assign service.");
    } finally {
      setSaving(false);
    }
  };

  const updateCategory = (name, value) => {
    setCategoryForm((current) => ({ ...current, [name]: value }));
  };

  return (
    <div className="officer-panel">
      <OfficerSidebar
        active="categories"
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
              <span className="officer-breadcrumb">Officer / Categories</span>
              <h1>Category Management</h1>
            </div>
            <button className="btn btn-primary service-add-button" onClick={openAddCategory}>
              ＋ Add category
            </button>
          </div>

          {error && !categoryModalOpen && <div className="panel-state panel-error" role="alert">{error}</div>}
          {success && <div className="service-save-success" role="status">{success}</div>}

          <section className="applications-panel category-assignment-panel">
            <div className="applications-toolbar">
              <div>
                <h2>Assign an existing service</h2>
                <p>Move services between categories without changing their IDs or applications.</p>
              </div>
            </div>
            <form className="category-assignment-form" onSubmit={assignService}>
              <div className="form-group">
                <label htmlFor="category-service">Service</label>
                <select
                  id="category-service"
                  value={selectedServiceId}
                  onChange={(event) => setSelectedServiceId(event.target.value)}
                  required
                >
                  <option value="">Select a service</option>
                  {services.map((service) => (
                    <option key={service._id} value={service._id}>
                      {lang === "ml" ? service.name_ml || service.name_en : service.name_en}
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label htmlFor="category-target">Category</label>
                <select
                  id="category-target"
                  value={selectedCategoryId}
                  onChange={(event) => setSelectedCategoryId(event.target.value)}
                  required
                >
                  <option value="">Select a category</option>
                  {categories.map((category) => (
                    <option key={category._id} value={category._id}>
                      {lang === "ml" ? category.name_ml || category.name : category.name}
                    </option>
                  ))}
                </select>
              </div>
              <button className="btn btn-primary" type="submit" disabled={saving || !categories.length || !services.length}>
                {saving ? "Saving…" : "Assign service"}
              </button>
            </form>
          </section>

          <section className="applications-panel category-list-panel">
            <div className="applications-toolbar">
              <div>
                <h2>Categories</h2>
                <p>{filteredCategories.length} of {categories.length} categories</p>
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
                    placeholder="Search categories or services..."
                    aria-label="Search categories or services"
                  />
                </label>
                <select className="panel-select" value={filter} onChange={(event) => setFilter(event.target.value)}>
                  <option value="all">All categories</option>
                  <option value="assigned">With services</option>
                  <option value="empty">Without services</option>
                </select>
              </div>
            </div>

            {loading ? (
              <div className="panel-state">Loading categories…</div>
            ) : error && categories.length === 0 ? (
              <div className="panel-state panel-error" role="alert">{error}</div>
            ) : filteredCategories.length === 0 ? (
              <div className="panel-state">
                <strong>{categories.length ? "No matching categories" : "No categories available"}</strong>
                <span>{categories.length ? "Try another search or filter." : "Add a category to get started."}</span>
              </div>
            ) : (
              <div className="category-management-grid">
                {filteredCategories.map((category) => (
                  <article className="category-management-card" key={category._id}>
                    <div className="category-management-card-head">
                      <div>
                        <h3>{category.name}</h3>
                        <p>{category.name_ml || "Malayalam name not set"}</p>
                      </div>
                      <span className="category-service-count">
                        {category.services.length} {category.services.length === 1 ? "service" : "services"}
                      </span>
                    </div>
                    <div className="category-assigned-services">
                      <strong>Assigned services</strong>
                      {category.services.length ? (
                        <ul>
                          {category.services.map((service) => (
                            <li key={service._id}>
                              {lang === "ml" ? service.name_ml || service.name_en : service.name_en}
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p>No services assigned yet.</p>
                      )}
                    </div>
                    <div className="category-management-actions">
                      <button type="button" onClick={() => openEditCategory(category)}>Edit</button>
                      <button
                        type="button"
                        className="danger-action"
                        disabled={category.services.length > 0}
                        title={category.services.length ? "Reassign services before deleting this category" : "Delete category"}
                        onClick={() => removeCategory(category)}
                      >
                        Delete
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        </div>
      </main>

      {categoryModalOpen && (
        <>
          <button className="detail-backdrop" aria-label="Close category form" onClick={() => setCategoryModalOpen(false)} />
          <aside className="service-modal">
            <div className="detail-header">
              <div>
                <span>{categoryEditingId ? "Edit category" : "Add category"}</span>
                <h2>{categoryEditingId ? categoryForm.name : "New category"}</h2>
              </div>
              <button onClick={() => setCategoryModalOpen(false)} aria-label="Close">×</button>
            </div>
            <form className="service-form" onSubmit={saveCategory}>
              {error && <div className="panel-state panel-error" role="alert">{error}</div>}
              <div className="form-grid">
                <div className="form-group">
                  <label htmlFor="category-name-en">Name (English)</label>
                  <input id="category-name-en" value={categoryForm.name} onChange={(event) => updateCategory("name", event.target.value)} required />
                </div>
                <div className="form-group">
                  <label htmlFor="category-name-ml">Name (Malayalam)</label>
                  <input id="category-name-ml" value={categoryForm.name_ml} onChange={(event) => updateCategory("name_ml", event.target.value)} required />
                </div>
              </div>
              <button className="btn btn-primary service-save" type="submit" disabled={saving}>
                {saving ? "Saving…" : categoryEditingId ? "Save changes" : "Create category"}
              </button>
            </form>
          </aside>
        </>
      )}
    </div>
  );
}
