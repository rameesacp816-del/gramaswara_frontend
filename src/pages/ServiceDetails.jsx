import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import api from "../api/axios";
import ServiceAccordion from "../components/ServiceAccordion";
import { getServiceIcon } from "../components/ServiceCard";

const TEXT = {
  en: {
    back: "Back to Services",
    apply: "Apply Through Voice Assistant",
    purpose: "Purpose",
    documents: "Documents Needed",
    fees: "Fee Details",
    governmentFee: "Government Fee",
    serviceCharge: "Service Charge",
    akshayaServiceCharge: "Akshaya Service Charge",
    otherCharges: "Other Applicable Charges",
    totalFee: "Total Fee",
    searchDocuments: "Certificate search details",
    newRegistration: "New registration requirements",
    relatedDocuments: "Related Documents",
    relatedDocumentsServices: "Related Documents & Services",
    relatedServicesLoading: "Loading related services…",
    relatedServicesLoadError: "Unable to load related services.",
    noRelatedServices: "No related service details are available.",
    viewDetails: "View Details",
    feeItem: "Fee item",
    amount: "Amount",
    birthRegistration: "Birth Registration",
    deathRegistration: "Death Registration",
    documentsDisclaimer: "The exact documents required may depend on the applicant's circumstances and current government rules.",
    relatedDocumentsHeading: "Related documents",
    timeFrame: "Time Frame",
    validity: "Validity",
    notProvided: "Not provided",
    loading: "Loading service details…",
    notFound: "This service could not be found.",
    loadError: "Unable to load service details. Please try again.",
    heading: "Service Details",
  },
  ml: {
    back: "സേവനങ്ങളിലേക്ക് മടങ്ങുക",
    apply: "വോയ്സ് അസിസ്റ്റന്റ് വഴി അപേക്ഷിക്കുക",
    purpose: "സേവനത്തിന്റെ ഉദ്ദേശ്യം",
    documents: "ആവശ്യമായ രേഖകൾ",
    fees: "ഫീസ് വിശദാംശങ്ങൾ",
    governmentFee: "സർക്കാർ ഫീസ്",
    serviceCharge: "സേവന നിരക്ക്",
    akshayaServiceCharge: "അക്ഷയ സേവന നിരക്ക്",
    otherCharges: "മറ്റ് ബാധകമായ നിരക്കുകൾ",
    totalFee: "ആകെ ഫീസ്",
    searchDocuments: "സർട്ടിഫിക്കറ്റ് തിരയാനുള്ള വിവരങ്ങൾ",
    newRegistration: "പുതിയ രജിസ്ട്രേഷനുള്ള ആവശ്യകതകൾ",
    relatedDocuments: "ബന്ധപ്പെട്ട രേഖകൾ",
    relatedDocumentsServices: "ബന്ധപ്പെട്ട രേഖകളും സേവനങ്ങളും",
    relatedServicesLoading: "ബന്ധപ്പെട്ട സേവനങ്ങൾ ലോഡ് ചെയ്യുന്നു…",
    relatedServicesLoadError: "ബന്ധപ്പെട്ട സേവനങ്ങൾ ലോഡ് ചെയ്യാനായില്ല.",
    noRelatedServices: "ബന്ധപ്പെട്ട സേവനങ്ങളുടെ വിവരങ്ങൾ ലഭ്യമല്ല.",
    viewDetails: "വിശദാംശങ്ങൾ കാണുക",
    feeItem: "ഫീസ് ഇനം",
    amount: "തുക",
    birthRegistration: "ജനന രജിസ്ട്രേഷൻ",
    deathRegistration: "മരണ രജിസ്ട്രേഷൻ",
    documentsDisclaimer: "ആവശ്യമായ കൃത്യമായ രേഖകൾ അപേക്ഷകന്റെ സാഹചര്യവും നിലവിലെ സർക്കാർ ചട്ടങ്ങളും അനുസരിച്ച് മാറാം.",
    relatedDocumentsHeading: "ബന്ധപ്പെട്ട രേഖകൾ",
    timeFrame: "സമയപരിധി",
    validity: "സാധുത",
    notProvided: "വിവരം നൽകിയിട്ടില്ല",
    loading: "സേവന വിവരങ്ങൾ ലോഡ് ചെയ്യുന്നു…",
    notFound: "ഈ സേവനം കണ്ടെത്താനായില്ല.",
    loadError: "സേവന വിവരങ്ങൾ ലോഡ് ചെയ്യാനായില്ല. വീണ്ടും ശ്രമിക്കുക.",
    heading: "സേവന വിശദാംശങ്ങൾ",
  },
};

const INCOME_RELATED_SERVICE_KEYS = [
  "residence_certificate",
  "welfare_scheme_enquiry",
  "birth_certificate",
];
const INCOME_DOCUMENT_ICONS = ["💵", "🧾", "🪪", "🏡", "💼"];
const CIVIL_REGISTRATION_URL = "https://lsgd.kerala.gov.in/en/civil-registrations/birth-and-death-registration/";
const BIRTH_DOCUMENT_ICONS = ["📄", "🪪", "🏠", "💍", "📝"];
const DEATH_DOCUMENT_ICONS = ["🩺", "⚱️", "🪪", "🪪", "📝"];
const BIRTH_RELATED_ICONS = ["✏️", "👶", "⬇️", "⏳", "📄"];
const DEATH_RELATED_ICONS = ["✏️", "⬇️", "⏳", "📄"];

function localized(en, ml, lang) {
  return lang === "ml" ? ml || en : en || ml;
}

function listItems(value) {
  if (Array.isArray(value)) return value.filter(Boolean);
  if (typeof value === "string") return value.split(/\r?\n/).map((item) => item.trim()).filter(Boolean);
  return [];
}

function localizedItems(en, ml, lang) {
  const localizedValue = listItems(lang === "ml" ? ml : en);
  return localizedValue.length ? localizedValue : listItems(lang === "ml" ? en : ml);
}

function Currency({ value, lang, fallback, maximumFractionDigits = 2 }) {
  if (value === null || value === undefined || value === "" || !Number.isFinite(Number(value))) {
    return <span>{fallback}</span>;
  }
  return (
    <span>
      {new Intl.NumberFormat(lang === "ml" ? "ml-IN" : "en-IN", {
        style: "currency",
        currency: "INR",
        maximumFractionDigits,
      }).format(Number(value))}
    </span>
  );
}

export default function ServiceDetails({ lang }) {
  const { serviceId } = useParams();
  const copy = TEXT[lang] || TEXT.en;
  const [service, setService] = useState(null);
  const [categories, setCategories] = useState([]);
  const [relatedServices, setRelatedServices] = useState([]);
  const [relatedServicesLoading, setRelatedServicesLoading] = useState(false);
  const [relatedServicesError, setRelatedServicesError] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    const loadService = async () => {
      setLoading(true);
      setError("");
      try {
        const [serviceResponse, categoryResponse] = await Promise.all([
          api.get(`/services/${encodeURIComponent(serviceId)}`),
          api.get("/categories"),
        ]);
        if (active) {
          setService(serviceResponse.data);
          setCategories(categoryResponse.data);
        }
      } catch (requestError) {
        if (active) {
          setError(requestError.response?.status === 404 ? copy.notFound : copy.loadError);
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    loadService();
    return () => {
      active = false;
    };
  }, [serviceId, copy]);

  useEffect(() => {
    if (service?.key !== "income_certificate") {
      setRelatedServices([]);
      setRelatedServicesLoading(false);
      setRelatedServicesError("");
      return undefined;
    }

    let active = true;
    setRelatedServicesLoading(true);
    setRelatedServicesError("");
    api.get("/services")
      .then((response) => {
        if (active) {
          setRelatedServices(
            response.data.filter((item) => INCOME_RELATED_SERVICE_KEYS.includes(item.key))
          );
          setRelatedServicesLoading(false);
        }
      })
      .catch(() => {
        if (active) {
          setRelatedServicesError(copy.relatedServicesLoadError);
          setRelatedServicesLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [service?.key, copy.relatedServicesLoadError]);

  if (loading) {
    return <main className="service-detail-page"><div className="container service-detail-state">{copy.loading}</div></main>;
  }

  if (error || !service) {
    return (
      <main className="service-detail-page">
        <div className="container service-detail-state" role="alert">{error || copy.notFound}</div>
      </main>
    );
  }

  const category = categories.find((item) => item.name === service.category);
  const categoryName = lang === "ml"
    ? category?.name_ml || category?.name || service.category
    : category?.name || service.category;
  const name = localized(service.name_en, service.name_ml, lang);
  const purpose = localizedItems(service.purpose_en, service.purpose_ml, lang);
  const documents = localizedItems(service.requiredDocuments_en, service.requiredDocuments_ml, lang);
  const registrationRequirements = localizedItems(
    service.registrationRequirements_en,
    service.registrationRequirements_ml,
    lang
  );
  const relatedDocuments = localizedItems(service.relatedDocuments_en, service.relatedDocuments_ml, lang);
  const documentsDisclaimer = localized(
    service.documentsDisclaimer_en,
    service.documentsDisclaimer_ml,
    lang
  );
  const processingTime = localizedItems(service.processingTime_en, service.processingTime_ml, lang);
  const validity = localized(service.validity_en, service.validity_ml, lang);
  const serviceChargeLabel = ["birth_certificate", "death_certificate"].includes(service.key)
    ? copy.akshayaServiceCharge
    : copy.serviceCharge;
  const isIncomeCertificate = service.key === "income_certificate";
  const isBirthCertificate = service.key === "birth_certificate";
  const isDeathCertificate = service.key === "death_certificate";
  const isCivilRegistration = isBirthCertificate || isDeathCertificate;
  const isGuidanceService = ["complaint_registration", "welfare_scheme_enquiry"].includes(service.key);
  const purposeIntro = isIncomeCertificate ? purpose[0] : "";
  const purposeItems = isIncomeCertificate ? purpose.slice(1) : purpose;
  const feeInformation = localized(service.feeInformation_en, service.feeInformation_ml, lang);
  const feeValues = [service.governmentFee, service.serviceCharge, service.otherCharges];
  const hasAllFees = feeValues.every((value) =>
    value !== null && value !== undefined && value !== "" && Number.isFinite(Number(value))
  );

  return (
    <main className={`service-detail-page${isIncomeCertificate ? " service-detail-page--income" : ""}${isCivilRegistration ? " service-detail-page--civil" : ""}${isGuidanceService ? " service-detail-page--guidance" : ""}`}>
      <div className="container service-detail-container">
        <p className="service-detail-eyebrow">{copy.heading}</p>
        <header className="service-detail-hero">
          {!isGuidanceService && <div className="service-detail-icon" aria-hidden="true">{getServiceIcon(service)}</div>}
          <div>
            <span className="service-detail-category">{categoryName}</span>
            <h1 className={lang === "ml" ? "ml-text" : ""}>{name}</h1>
            <p className={lang === "ml" ? "ml-text" : ""}>
              {localized(service.description_en, service.description_ml, lang) || copy.notProvided}
            </p>
          </div>
        </header>

        <div className="service-detail-accordions">
          <ServiceAccordion title={copy.purpose}>
            {isCivilRegistration && purpose.length
              ? <div className="civil-description-box">{purpose.map((item, index) => <p className={lang === "ml" ? "ml-text" : ""} key={`${item}-${index}`}>{item}</p>)}</div>
              : isGuidanceService && purpose.length
              ? <div className="guidance-description-box">
                  <p className={lang === "ml" ? "ml-text" : ""}>{purpose[0]}</p>
                  {purpose.length > 1 && <ul className={lang === "ml" ? "ml-text" : ""}>{purpose.slice(1).map((item, index) => <li key={`${item}-${index}`}>{item}</li>)}</ul>}
                </div>
              : isIncomeCertificate && purpose.length
              ? <div className="income-purpose-content"><p className={lang === "ml" ? "ml-text" : ""}>{purposeIntro}</p><ul className={lang === "ml" ? "ml-text" : ""}>{purposeItems.map((item, index) => <li key={`${item}-${index}`}>{item}</li>)}</ul></div>
              : purpose.length
              ? <ul className={lang === "ml" ? "ml-text" : ""}>{purpose.map((item, index) => <li key={`${item}-${index}`}>{item}</li>)}</ul>
              : <p>{copy.notProvided}</p>}
          </ServiceAccordion>
          <ServiceAccordion title={copy.documents}>
            {isCivilRegistration ? (
              <div className="civil-documents-grid">
                {documents.map((document, index) => {
                  const [documentName, ...descriptionParts] = document.split(" — ");
                  const icons = isBirthCertificate ? BIRTH_DOCUMENT_ICONS : DEATH_DOCUMENT_ICONS;
                  return (
                    <article className="civil-document-card" key={`${documentName}-${index}`}>
                      <span className="civil-document-icon" aria-hidden="true">{icons[index] || "📄"}</span>
                      <div>
                        <h3 className={lang === "ml" ? "ml-text" : ""}>{documentName}</h3>
                        {descriptionParts.length > 0 && (
                          <p className={lang === "ml" ? "ml-text" : ""}>{descriptionParts.join(" — ")}</p>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            ) : isGuidanceService ? (
              <div className="guidance-document-list">
                <ul className={`guidance-text-list${lang === "ml" ? " ml-text" : ""}`}>
                  {documents.map((document, index) => {
                    const [documentName, ...descriptionParts] = document.split(" — ");
                    return <li key={`${documentName}-${index}`}><strong>{documentName}</strong>{descriptionParts.length > 0 ? ` — ${descriptionParts.join(" — ")}` : ""}</li>;
                  })}
                </ul>
                {documentsDisclaimer && <p className={`guidance-documents-disclaimer${lang === "ml" ? " ml-text" : ""}`}>{documentsDisclaimer}</p>}
              </div>
            ) : isIncomeCertificate ? (
              <div className="income-documents-grid">
                {documents.map((document, index) => {
                  const [documentName, ...descriptionParts] = document.split(" — ");
                  return (
                    <article className="income-document-card" key={`${documentName}-${index}`}>
                      <span className="income-document-icon" aria-hidden="true">
                        {INCOME_DOCUMENT_ICONS[index] || "📄"}
                      </span>
                      <div>
                        <h3 className={lang === "ml" ? "ml-text" : ""}>{documentName}</h3>
                        {descriptionParts.length > 0 && (
                          <p className={lang === "ml" ? "ml-text" : ""}>
                            {descriptionParts.join(" — ")}
                          </p>
                        )}
                      </div>
                    </article>
                  );
                })}
                <p className={`income-documents-disclaimer${lang === "ml" ? " ml-text" : ""}`}>
                  {documentsDisclaimer || copy.documentsDisclaimer}
                </p>
              </div>
            ) : (
              <div className={lang === "ml" ? "ml-text" : ""}>
                <h3>{copy.searchDocuments}</h3>
                {documents.length
                  ? <ul>{documents.map((document, index) => <li key={`${document}-${index}`}>{document}</li>)}</ul>
                  : <p>{copy.notProvided}</p>}
                <h3>{copy.newRegistration}</h3>
                {registrationRequirements.length
                  ? <ul>{registrationRequirements.map((item, index) => <li key={`${item}-${index}`}>{item}</li>)}</ul>
                  : <p>{copy.notProvided}</p>}
              </div>
            )}
          </ServiceAccordion>
          <ServiceAccordion title={copy.fees}>
            {isGuidanceService ? (
              <div className="guidance-description-box">
                <p className={lang === "ml" ? "ml-text" : ""}>{feeInformation || copy.notProvided}</p>
              </div>
            ) : isCivilRegistration ? (
              <div className="civil-fee-table-wrap">
                <table className="civil-fee-table">
                  <thead><tr><th scope="col">{copy.feeItem}</th><th scope="col">{copy.amount}</th></tr></thead>
                  <tbody>
                    <tr>
                      <th scope="row">{isBirthCertificate ? copy.birthRegistration : copy.deathRegistration}</th>
                      <td><Currency value={service.governmentFee} lang={lang} fallback={copy.notProvided} maximumFractionDigits={Number.isInteger(Number(service.governmentFee)) ? 0 : 2} /></td>
                    </tr>
                    <tr>
                      <th scope="row">{serviceChargeLabel}</th>
                      <td><Currency value={service.serviceCharge} lang={lang} fallback={copy.notProvided} maximumFractionDigits={Number.isInteger(Number(service.serviceCharge)) ? 0 : 2} /></td>
                    </tr>
                    {service.otherCharges !== null && service.otherCharges !== undefined && service.otherCharges !== "" && (
                      <tr>
                        <th scope="row">{copy.otherCharges}</th>
                        <td><Currency value={service.otherCharges} lang={lang} fallback={copy.notProvided} /></td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            ) : (
              <dl className="service-fee-list">
                <div><dt>{copy.governmentFee}</dt><dd><Currency value={service.governmentFee} lang={lang} fallback={copy.notProvided} /></dd></div>
                <div><dt>{serviceChargeLabel}</dt><dd><Currency value={service.serviceCharge} lang={lang} fallback={copy.notProvided} /></dd></div>
                <div><dt>{copy.otherCharges}</dt><dd><Currency value={service.otherCharges} lang={lang} fallback={copy.notProvided} /></dd></div>
                <div className="service-fee-total">
                  <dt>{copy.totalFee}</dt>
                  <dd><Currency value={hasAllFees ? feeValues.reduce((total, value) => total + Number(value), 0) : null} lang={lang} fallback={copy.notProvided} /></dd>
                </div>
              </dl>
            )}
          </ServiceAccordion>
          <ServiceAccordion title={isIncomeCertificate || isCivilRegistration ? copy.relatedDocumentsServices : copy.relatedDocuments}>
            {isCivilRegistration ? (
              relatedDocuments.length ? (
                <div className="civil-related-grid">
                  {relatedDocuments.map((item, index) => {
                    const separatorIndex = item.indexOf(" — ");
                    const title = separatorIndex >= 0 ? item.slice(0, separatorIndex) : item;
                    const description = separatorIndex >= 0 ? item.slice(separatorIndex + 3) : "";
                    const icons = isBirthCertificate ? BIRTH_RELATED_ICONS : DEATH_RELATED_ICONS;
                    return (
                      <article className="civil-related-card" key={`${title}-${index}`}>
                        <span className="civil-related-icon" aria-hidden="true">{icons[index] || "📄"}</span>
                        <h3 className={lang === "ml" ? "ml-text" : ""}>{title}</h3>
                        {description && <p className={lang === "ml" ? "ml-text" : ""}>{description}</p>}
                        <a href={CIVIL_REGISTRATION_URL} target="_blank" rel="noopener noreferrer">{copy.viewDetails}</a>
                      </article>
                    );
                  })}
                </div>
              ) : <p>{copy.notProvided}</p>
            ) : isGuidanceService ? (
              relatedDocuments.length ? (
                <ul className={`guidance-text-list${lang === "ml" ? " ml-text" : ""}`}>
                  {relatedDocuments.map((item, index) => {
                    const separatorIndex = item.indexOf(" — ");
                    const title = separatorIndex >= 0 ? item.slice(0, separatorIndex) : item;
                    const description = separatorIndex >= 0 ? item.slice(separatorIndex + 3) : "";
                    return <li key={`${title}-${index}`}><strong>{title}</strong>{description ? ` — ${description}` : ""}</li>;
                  })}
                </ul>
              ) : <p>{copy.notProvided}</p>
            ) : isIncomeCertificate ? (
              <div className="income-related-services">
                {relatedDocuments.length > 0 && (
                  <div className="income-related-documents">
                    <h3>{copy.relatedDocumentsHeading}</h3>
                    <ul>{relatedDocuments.map((document, index) => <li key={`${document}-${index}`}>{document}</li>)}</ul>
                  </div>
                )}
                {relatedServicesError && <p className="panel-error" role="alert">{relatedServicesError}</p>}
                {relatedServicesLoading && <p>{copy.relatedServicesLoading}</p>}
                {!relatedServicesError && !relatedServicesLoading && relatedServices.length === 0 && (
                  <p>{copy.noRelatedServices}</p>
                )}
                {!relatedServicesError && !relatedServicesLoading && relatedServices.length > 0 && (
                  <div className="income-related-grid">
                    {relatedServices.map((relatedService) => (
                      <article className="income-related-card" key={relatedService._id || relatedService.key}>
                        <span className="income-related-icon" aria-hidden="true">{getServiceIcon(relatedService)}</span>
                        <h3 className={lang === "ml" ? "ml-text" : ""}>
                          {localized(relatedService.name_en, relatedService.name_ml, lang)}
                        </h3>
                        <p className={lang === "ml" ? "ml-text" : ""}>
                          {localized(relatedService.description_en, relatedService.description_ml, lang)}
                        </p>
                        <Link to={`/services/${encodeURIComponent(relatedService._id || relatedService.key)}`}>
                          {copy.viewDetails}
                        </Link>
                      </article>
                    ))}
                  </div>
                )}
              </div>
            ) : relatedDocuments.length
              ? <ul>{relatedDocuments.map((document, index) => <li key={`${document}-${index}`}>{document}</li>)}</ul>
              : <p>{copy.notProvided}</p>}
          </ServiceAccordion>
          <ServiceAccordion title={copy.timeFrame}>
            {processingTime.length
              ? isGuidanceService
                ? <div className="guidance-description-box"><p className={lang === "ml" ? "ml-text" : ""}>{processingTime.join("\n")}</p></div>
                : isCivilRegistration
                ? <div className="civil-description-box civil-info-box"><span aria-hidden="true">📅</span><p className={lang === "ml" ? "ml-text" : ""}>{processingTime.join("\n")}</p></div>
                : isIncomeCertificate
                ? <div className="income-description-box"><span aria-hidden="true">📅</span><p className={lang === "ml" ? "ml-text" : ""}>{processingTime.join("\n")}</p></div>
                : <ul className={lang === "ml" ? "ml-text" : ""}>{processingTime.map((item, index) => <li key={`${item}-${index}`}>{item}</li>)}</ul>
              : <p>{copy.notProvided}</p>}
          </ServiceAccordion>
          <ServiceAccordion title={copy.validity}>
            {isGuidanceService
              ? <div className="guidance-description-box"><p className={lang === "ml" ? "ml-text" : ""}>{validity || copy.notProvided}</p></div>
              : isCivilRegistration
              ? <div className="civil-description-box civil-info-box"><span aria-hidden="true">✅</span><p className={lang === "ml" ? "ml-text" : ""}>{validity || copy.notProvided}</p></div>
              : isIncomeCertificate
              ? <div className="income-description-box"><span aria-hidden="true">✅</span><p className={lang === "ml" ? "ml-text" : ""}>{validity || copy.notProvided}</p></div>
              : <p className={lang === "ml" ? "ml-text" : ""}>{validity || copy.notProvided}</p>}
          </ServiceAccordion>
        </div>

        <div className="service-detail-actions">
          <Link className="btn btn-primary" to={`/assistant?service=${encodeURIComponent(service.key)}`}>
            {copy.apply}
          </Link>
          <Link className="btn btn-outline" to="/services">{copy.back}</Link>
        </div>
      </div>
    </main>
  );
}
