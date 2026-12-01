import { useEffect, useState } from "react";
import api from "../api/axios";
import ServiceCard from "../components/ServiceCard";
import strings from "../i18n/strings";

export default function Services({ lang }) {
  const t = strings[lang];
  const [services, setServices] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [categoryError, setCategoryError] = useState(false);

  useEffect(() => {
    let active = true;
    api
      .get("/services")
      .then((res) => {
        if (active) setServices(res.data);
      })
      .catch(() => {
        if (active) setError(true);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    api.get("/categories").then((res) => {
      if (active) setCategories(res.data);
    }).catch(() => {
      if (active) setCategoryError(true);
    });
    return () => {
      active = false;
    };
  }, []);

  return (
    <section className={`section container services-page ${lang === "ml" ? "ml-text" : ""}`}>
      <h2 className={`section-title ${lang === "ml" ? "ml-text" : ""}`}>{t.navServices}</h2>
      <p className="section-subtitle">
        {lang === "en"
          ? "Select a service to view its details, documents, fees, and processing time."
          : "സേവനത്തിന്റെ വിശദാംശങ്ങൾ, രേഖകൾ, ഫീസ്, സമയപരിധി എന്നിവ കാണാൻ തിരഞ്ഞെടുക്കുക."}
      </p>

      {loading && <p role="status">{t.servicesLoading}</p>}
      {error && <p role="alert" style={{ color: "var(--color-danger)" }}>{t.servicesLoadError}</p>}
      {categoryError && <p role="status">{t.categoriesLoadError}</p>}

      <div className="service-cards-grid">
        {services.map((s) => (
          <ServiceCard key={s.key} service={s} categories={categories} lang={lang} />
        ))}
      </div>
    </section>
  );
}
