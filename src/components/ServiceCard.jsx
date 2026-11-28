import { Link } from "react-router-dom";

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

export default function ServiceCard({ service, lang }) {
  const name = lang === "ml" ? service.name_ml : service.name_en;
  const description = lang === "ml" ? service.description_ml : service.description_en;

  return (
    <article className="card service-card">
      <span className="badge">{service.category}</span>
      <h3 className={lang === "ml" ? "ml-text" : ""}>
        {name}
      </h3>
      <p className={lang === "ml" ? "ml-text" : ""}>{description}</p>
      <Link
        className="service-card-details"
        to={`/services/${encodeURIComponent(service._id || service.key)}`}
      >
        View Details <span aria-hidden="true">→</span>
      </Link>
    </article>
  );
}
