import { Link } from "react-router-dom";
import strings from "../i18n/strings";

const SERVICE_ICONS = {
  residence_certificate: "🏠",
  income_certificate: "💰",
  birth_certificate: "👶",
  death_certificate: "🕊️",
  complaint_registration: "📢",
  welfare_scheme_enquiry: "🤝",
};

export function getServiceIcon(service) {
  return SERVICE_ICONS[service.key] || "📄";
}

export default function ServiceCard({ service, categories = [], lang }) {
  const t = strings[lang];
  const name = lang === "ml" ? service.name_ml : service.name_en;
  const description = lang === "ml" ? service.description_ml : service.description_en;
  const category = categories.find((item) => item.name === service.category);
  const categoryName = lang === "ml"
    ? category?.name_ml || service.category
    : category?.name || service.category;

  return (
    <article className="card service-card">
      <span className="badge">{categoryName}</span>
      <h3 className={lang === "ml" ? "ml-text" : ""}>
        {name}
      </h3>
      <p className={lang === "ml" ? "ml-text" : ""}>{description}</p>
      <Link
        className="service-card-details"
        to={`/services/${encodeURIComponent(service._id || service.key)}`}
      >
        {t.viewDetails} <span aria-hidden="true">→</span>
      </Link>
    </article>
  );
}
