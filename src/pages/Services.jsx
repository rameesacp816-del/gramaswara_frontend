import { useEffect, useState } from "react";
import api from "../api/axios";
import ServiceCard from "../components/ServiceCard";
import strings from "../i18n/strings";

export default function Services({ lang }) {
  const t = strings[lang];
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    api
      .get("/services")
      .then((res) => setServices(res.data))
      .catch(() => setError("Could not load services. Is the backend server running?"))
      .finally(() => setLoading(false));
  }, []);

  return (
    <section className="section container services-page">
      <h2 className={`section-title ${lang === "ml" ? "ml-text" : ""}`}>{t.navServices}</h2>
      <p className="section-subtitle">
        {lang === "en"
          ? "Select a service to view its details, documents, fees, and processing time."
          : "സേവനത്തിന്റെ വിശദാംശങ്ങൾ, രേഖകൾ, ഫീസ്, സമയപരിധി എന്നിവ കാണാൻ തിരഞ്ഞെടുക്കുക."}
      </p>

      {loading && <p>Loading...</p>}
      {error && <p style={{ color: "var(--color-danger)" }}>{error}</p>}

      <div className="service-cards-grid">
        {services.map((s) => (
          <ServiceCard key={s.key} service={s} lang={lang} />
        ))}
      </div>
    </section>
  );
}
