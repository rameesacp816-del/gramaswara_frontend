import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import api from "../api/axios";
import ServiceAccordion from "../components/ServiceAccordion";

const TEXT = {
  en: {
    back: "Back to Services",
    apply: "Apply Through Voice Assistant",
    purpose: "Purpose",
    documents: "Documents Needed",
    fees: "Fee Details",
    freeService: "This service is free.",
    governmentFee: "Government Fee",
    governmentServiceCharge: "Government Service Charge",
    akshayaServiceCharge: "Akshaya Service Charge",
    otherCharges: "Other Applicable Charges",
    stampCharge: "Stamp Charge",
    scanningCharge: "Scanning / Printing Charge",
    totalFee: "Total Fee",
    baseTotal: "Base Total (before scanning / printing)",
    concessions: "Concessions",
    noConcession: "No concession",
    scstConcession: "SC/ST family",
    bplConcession: "BPL family",
    pagesToCharge: "Pages to scan / print",
    calculatedTotal: "Calculated total",
    totalBeforeStamp: "Known total (stamp charge not included)",
    exempt: "Exempt",
    stampAmountMissing: "Stamp charge has not been entered; confirm with the officer if it applies.",
    feesMayVary: "These are initial listed amounts, not a guaranteed fee for every applicant. Confirm applicable charges and concessions with Akshaya.",
    expectedDelivery: "Expected delivery time",
    searchDocuments: "Certificate search details",
    newRegistration: "New registration requirements",
    relatedDocuments: "Related Documents",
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
    freeService: "ഈ സേവനം സൗജന്യമാണ്.",
    governmentFee: "സർക്കാർ ഫീസ്",
    governmentServiceCharge: "സർക്കാർ സേവന നിരക്ക്",
    akshayaServiceCharge: "അക്ഷയ സേവന നിരക്ക്",
    otherCharges: "മറ്റ് ബാധകമായ നിരക്കുകൾ",
    stampCharge: "സ്റ്റാമ്പ് ചാർജ്",
    scanningCharge: "സ്കാനിംഗ് / പ്രിന്റിംഗ് നിരക്ക്",
    totalFee: "ആകെ ഫീസ്",
    baseTotal: "അടിസ്ഥാന ആകെ തുക (സ്കാനിംഗ് / പ്രിന്റിംഗിന് മുമ്പ്)",
    concessions: "ഫീസ് ഇളവുകൾ",
    noConcession: "ഇളവില്ല",
    scstConcession: "പട്ടികജാതി / പട്ടികവർഗ കുടുംബം",
    bplConcession: "ബി.പി.എൽ കുടുംബം",
    pagesToCharge: "സ്കാൻ / പ്രിന്റ് ചെയ്യേണ്ട പേജുകൾ",
    calculatedTotal: "കണക്കാക്കിയ ആകെ തുക",
    totalBeforeStamp: "സ്റ്റാമ്പ് ചാർജ് ഉൾപ്പെടുത്താതെയുള്ള അറിയാവുന്ന തുക",
    exempt: "ഒഴിവാക്കിയിരിക്കുന്നു",
    stampAmountMissing: "സ്റ്റാമ്പ് ചാർജ് നൽകിയിട്ടില്ല; ബാധകമാണെങ്കിൽ ഓഫീസറുമായി സ്ഥിരീകരിക്കുക.",
    feesMayVary: "ഇവ പ്രാരംഭമായി നൽകിയ തുകകളാണ്; എല്ലാ അപേക്ഷകർക്കും ഇതേ നിരക്കായിരിക്കണമെന്നില്ല. ബാധകമായ നിരക്കുകളും ഇളവുകളും അക്ഷയയുമായി സ്ഥിരീകരിക്കുക.",
    expectedDelivery: "പ്രതീക്ഷിക്കുന്ന ലഭ്യത സമയം",
    searchDocuments: "സർട്ടിഫിക്കറ്റ് തിരയാനുള്ള വിവരങ്ങൾ",
    newRegistration: "പുതിയ രജിസ്ട്രേഷനുള്ള ആവശ്യകതകൾ",
    relatedDocuments: "ബന്ധപ്പെട്ട രേഖകൾ",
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
const CIVIL_REGISTRATION_URL = "https://lsgd.kerala.gov.in/en/civil-registrations/birth-and-death-registration/";
const SERVICE_ICON_TYPES = {
  residence_certificate: "home",
  income_certificate: "briefcase",
  complaint_registration: "message",
  welfare_scheme_enquiry: "users",
};
const SERVICE_LINE_ICONS = {
  "file-text": (
    <>
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
      <path d="M14 2v6h6M8 13h8M8 17h8" />
    </>
  ),
  home: (
    <>
      <path d="m3 10 9-7 9 7" />
      <path d="M5 9v12h14V9M9 21v-7h6v7" />
    </>
  ),
  "id-card": (
    <>
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <circle cx="9" cy="11" r="2" />
      <path d="M6 16c.8-1.3 1.8-2 3-2s2.2.7 3 2M14 10h4M14 14h4" />
    </>
  ),
  briefcase: (
    <>
      <rect x="3" y="7" width="18" height="14" rx="2" />
      <path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 12h18M10 12v2h4v-2" />
    </>
  ),
  message: (
    <>
      <path d="M21 11.5a8.4 8.4 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.4 8.4 0 0 1-3.8-.9L3 21l1.9-5.7a8.4 8.4 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.4 8.4 0 0 1 3.8-.9h.5a8.5 8.5 0 0 1 8 8z" />
    </>
  ),
  users: (
    <>
      <path d="M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2M10 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z" />
      <path d="M20 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8" />
    </>
  ),
  "external-link": (
    <>
      <path d="M14 3h7v7M10 14 21 3" />
      <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
    </>
  ),
  "check-circle": (
    <>
      <circle cx="12" cy="12" r="10" />
      <path d="m8 12 2.5 2.5L16 9" />
    </>
  ),
};

function ServiceLineIcon({ name = "file-text", className = "service-line-icon" }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {SERVICE_LINE_ICONS[name] || SERVICE_LINE_ICONS["file-text"]}
    </svg>
  );
}

function getServiceIconType(service) {
  return SERVICE_ICON_TYPES[service.key] || "file-text";
}

function getDocumentIconType(name) {
  const label = String(name || "").toLowerCase();
  if (/(aadhaar|aadhar|voter|identity|ഐഡി|ആധാർ)/.test(label)) return "id-card";
  if (/(residence|ration|address|home|വാസ|റേഷൻ)/.test(label)) return "home";
  return "file-text";
}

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

function ResidenceFeeDetails({ service, lang, copy }) {
  const [pageCount, setPageCount] = useState("0");
  const [concession, setConcession] = useState("none");
  const hasAmount = (value) =>
    value !== null && value !== undefined && value !== "" && Number.isFinite(Number(value));
  const waivesGovernmentCharge = concession === "scst" || concession === "bpl";
  const waivesStampCharge = concession === "scst";
  const hasStampCharge = hasAmount(service.stampCharge);
  const hasPerPageCharge = hasAmount(service.scanningPrintingChargePerPage);
  const hasAkshayaCharge = hasAmount(service.serviceCharge);
  const hasGovernmentCharge = hasAmount(service.governmentFee);
  const canCalculateKnown =
    hasAkshayaCharge &&
    (waivesGovernmentCharge || hasGovernmentCharge) &&
    hasPerPageCharge;
  const pages = Math.max(0, Number(pageCount) || 0);
  const total = canCalculateKnown
    ? Number(service.serviceCharge) +
      (waivesGovernmentCharge ? 0 : Number(service.governmentFee)) +
      (hasAmount(service.otherCharges) ? Number(service.otherCharges) : 0) +
      (waivesStampCharge || !hasStampCharge ? 0 : Number(service.stampCharge)) +
      Number(service.scanningPrintingChargePerPage) * pages
    : null;

  if (service.isFreeService) {
    return (
      <div className={`residence-fee-details${lang === "ml" ? " ml-text" : ""}`}>
        <p className="service-free-note">{copy.freeService}</p>
        {service.feeInformation_en || service.feeInformation_ml ? (
          <p className="service-fee-note">{localized(service.feeInformation_en, service.feeInformation_ml, lang)}</p>
        ) : null}
      </div>
    );
  }

  return (
    <div className={`residence-fee-details${lang === "ml" ? " ml-text" : ""}`}>
      <dl className="service-fee-list">
        <div>
          <dt>{copy.akshayaServiceCharge}</dt>
          <dd><Currency value={service.serviceCharge} lang={lang} fallback={copy.notProvided} /></dd>
        </div>
        <div>
          <dt>{copy.governmentServiceCharge}</dt>
          <dd>{waivesGovernmentCharge ? copy.exempt : <Currency value={service.governmentFee} lang={lang} fallback={copy.notProvided} />}</dd>
        </div>
        {hasAmount(service.otherCharges) && (
          <div>
            <dt>{copy.otherCharges}</dt>
            <dd><Currency value={service.otherCharges} lang={lang} fallback={copy.notProvided} /></dd>
          </div>
        )}
        <div>
          <dt>{copy.stampCharge}</dt>
          <dd>{waivesStampCharge ? copy.exempt : <Currency value={service.stampCharge} lang={lang} fallback={copy.notProvided} />}</dd>
        </div>
        <div>
          <dt>{copy.scanningCharge}</dt>
          <dd>
            {hasPerPageCharge
              ? <><Currency value={service.scanningPrintingChargePerPage} lang={lang} fallback={copy.notProvided} /> / {lang === "ml" ? "പേജ്" : "page"}</>
              : copy.notProvided}
          </dd>
        </div>
        <div className="service-fee-total">
          <dt>{copy.baseTotal}</dt>
          <dd><Currency value={service.feeTotal} lang={lang} fallback={copy.notProvided} /></dd>
        </div>
      </dl>

      <div className="residence-fee-calculator">
        <label>
          <span>{copy.concessions}</span>
          <select value={concession} onChange={(event) => setConcession(event.target.value)}>
            <option value="none">{copy.noConcession}</option>
            <option value="scst">{copy.scstConcession}</option>
            <option value="bpl">{copy.bplConcession}</option>
          </select>
        </label>
        <label>
          <span>{copy.pagesToCharge}</span>
          <input
            type="number"
            min="0"
            step="1"
            value={pageCount}
            onChange={(event) => setPageCount(event.target.value)}
          />
        </label>
        <p className="residence-calculated-total">
          <strong>{!waivesStampCharge && !hasStampCharge ? copy.totalBeforeStamp : copy.calculatedTotal}</strong>
          <span><Currency value={total} lang={lang} fallback={copy.notProvided} /></span>
        </p>
        {!waivesStampCharge && !hasStampCharge && (
          <p className="residence-fee-caveat">{copy.stampAmountMissing}</p>
        )}
      </div>
      {service.concessions_en || service.concessions_ml ? (
        <div className="residence-concessions">
          <h3>{copy.concessions}</h3>
          <p>{localized(service.concessions_en, service.concessions_ml, lang)}</p>
        </div>
      ) : null}
      {service.feeInformation_en || service.feeInformation_ml ? (
        <p className="service-fee-note">{localized(service.feeInformation_en, service.feeInformation_ml, lang)}</p>
      ) : null}
      <p className="residence-fee-caveat">{copy.feesMayVary}</p>
    </div>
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
  const documentDetails = (service.requiredDocumentsDetailed || [])
    .map((item) => {
      const documentName = localized(item.name_en, item.name_ml, lang);
      const description = localized(item.description_en, item.description_ml, lang);
      return description ? `${documentName} — ${description}` : documentName;
    })
    .filter(Boolean);
  const documents = documentDetails.length
    ? documentDetails
    : localizedItems(service.requiredDocuments_en, service.requiredDocuments_ml, lang);
  const registrationRequirements = localizedItems(
    service.registrationRequirements_en,
    service.registrationRequirements_ml,
    lang
  );
  const relatedDocuments = localizedItems(service.relatedDocuments_en, service.relatedDocuments_ml, lang);
  const relatedDocumentDetails = (service.relatedDocumentsDetailed || [])
    .map((item) => ({
      name: localized(item.name_en, item.name_ml, lang),
      description: localized(item.description_en, item.description_ml, lang),
      url: item.url || (["birth_certificate", "death_certificate"].includes(service.key)
        ? CIVIL_REGISTRATION_URL
        : ""),
    }))
    .filter((item) => item.name);
  const documentsDisclaimer = localized(
    service.documentsDisclaimer_en,
    service.documentsDisclaimer_ml,
    lang
  );
  const processingTime = localizedItems(service.processingTime_en, service.processingTime_ml, lang);
  const expectedDelivery = localized(service.expectedDelivery_en, service.expectedDelivery_ml, lang);
  const validity = localized(service.validity_en, service.validity_ml, lang);
  const serviceChargeLabel = copy.akshayaServiceCharge;
  const isResidenceCertificate = service.key === "residence_certificate";
  const isIncomeCertificate = service.key === "income_certificate";
  const isBirthCertificate = service.key === "birth_certificate";
  const isDeathCertificate = service.key === "death_certificate";
  const isCivilRegistration = isBirthCertificate || isDeathCertificate;
  const isGuidanceService = ["complaint_registration", "welfare_scheme_enquiry"].includes(service.key);
  const purposeIntro = isIncomeCertificate ? purpose[0] : "";
  const purposeItems = isIncomeCertificate ? purpose.slice(1) : purpose;
  const feeInformation = localized(service.feeInformation_en, service.feeInformation_ml, lang);
  return (
    <main className={`service-detail-page${isResidenceCertificate ? " service-detail-page--residence" : ""}${isIncomeCertificate ? " service-detail-page--income" : ""}${isCivilRegistration ? " service-detail-page--civil" : ""}${isGuidanceService ? " service-detail-page--guidance" : ""}`}>
      <div className="container service-detail-container">
        <p className="service-detail-eyebrow">{copy.heading}</p>
        <header className="service-detail-hero">
          <div className="service-detail-icon">
            <ServiceLineIcon name={getServiceIconType(service)} />
          </div>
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
            {isResidenceCertificate && purpose.length
              ? <div className={`residence-purpose-content${lang === "ml" ? " ml-text" : ""}`}>
                  <p>{purpose[0]}</p>
                  {purpose.length > 1 && (
                    <div>
                      <h3>{purpose[1]}</h3>
                      {purpose.length > 2 && <ul>{purpose.slice(2).map((item, index) => <li key={`${item}-${index}`}>{item}</li>)}</ul>}
                    </div>
                  )}
                </div>
              : isCivilRegistration && purpose.length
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
            {isResidenceCertificate ? (
              <div className="residence-document-list">
                {documents.length
                  ? documents.map((document, index) => {
                    const [documentName, ...descriptionParts] = document.split(" — ");
                    return (
                      <article className="residence-document-card" key={`${documentName}-${index}`}>
                        <span aria-hidden="true">
                          <ServiceLineIcon name={getDocumentIconType(documentName)} />
                        </span>
                        <div>
                          <h3 className={lang === "ml" ? "ml-text" : ""}>{documentName}</h3>
                          {descriptionParts.length > 0 && <p className={lang === "ml" ? "ml-text" : ""}>{descriptionParts.join(" — ")}</p>}
                        </div>
                      </article>
                    );
                  })
                  : <p>{copy.notProvided}</p>}
              </div>
            ) : isCivilRegistration ? (
              <div className="civil-documents-grid">
                {documents.map((document, index) => {
                  const [documentName, ...descriptionParts] = document.split(" — ");
                  return (
                    <article className="civil-document-card" key={`${documentName}-${index}`}>
                      <span className="civil-document-icon" aria-hidden="true">
                        <ServiceLineIcon name={getDocumentIconType(documentName)} />
                      </span>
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
                        <ServiceLineIcon name={getDocumentIconType(documentName)} />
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
            {isResidenceCertificate ? (
              <ResidenceFeeDetails service={service} lang={lang} copy={copy} />
            ) : (
              <>
                {service.isFreeService ? (
                  <p className={`service-free-note${lang === "ml" ? " ml-text" : ""}`}>{copy.freeService}</p>
                ) : (
                  <dl className="service-fee-list">
                    <div><dt>{copy.governmentFee}</dt><dd><Currency value={service.governmentFee} lang={lang} fallback={copy.notProvided} /></dd></div>
                    <div><dt>{serviceChargeLabel}</dt><dd><Currency value={service.serviceCharge} lang={lang} fallback={copy.notProvided} /></dd></div>
                    <div><dt>{copy.otherCharges}</dt><dd><Currency value={service.otherCharges} lang={lang} fallback={copy.notProvided} /></dd></div>
                    <div className="service-fee-total">
                      <dt>{copy.totalFee}</dt>
                      <dd><Currency value={service.feeTotal} lang={lang} fallback={copy.notProvided} /></dd>
                    </div>
                  </dl>
                )}
                {feeInformation && <p className={`service-fee-note${lang === "ml" ? " ml-text" : ""}`}>{feeInformation}</p>}
              </>
            )}
          </ServiceAccordion>
          <ServiceAccordion title={copy.relatedDocuments}>
            {relatedDocumentDetails.length ? (
              <div className="service-related-document-list">
                {relatedDocumentDetails.map((document, index) => (
                  <article className="service-related-document" key={`${document.name}-${index}`}>
                    <h3 className={lang === "ml" ? "ml-text" : ""}>{document.name}</h3>
                    {document.description && <p className={lang === "ml" ? "ml-text" : ""}>{document.description}</p>}
                    {document.url && (
                      <a href={document.url} target="_blank" rel="noopener noreferrer">
                        {copy.viewDetails} <ServiceLineIcon name="external-link" />
                      </a>
                    )}
                  </article>
                ))}
              </div>
            ) : isCivilRegistration ? (
              relatedDocuments.length ? (
                <div className="civil-related-grid">
                  {relatedDocuments.map((item, index) => {
                    const separatorIndex = item.indexOf(" — ");
                    const title = separatorIndex >= 0 ? item.slice(0, separatorIndex) : item;
                    const description = separatorIndex >= 0 ? item.slice(separatorIndex + 3) : "";
                    return (
                      <article className="civil-related-card" key={`${title}-${index}`}>
                        <span className="civil-related-icon" aria-hidden="true">
                          <ServiceLineIcon name={getDocumentIconType(title)} />
                        </span>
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
                        <span className="income-related-icon" aria-hidden="true">
                          <ServiceLineIcon name={getServiceIconType(relatedService)} />
                        </span>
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
            {processingTime.length || expectedDelivery ? (
              <div className={`service-time-content${lang === "ml" ? " ml-text" : ""}`}>
                {processingTime.length > 0 && (
                  <div>
                    <h3>{copy.timeFrame}</h3>
                    <ul>{processingTime.map((item, index) => <li key={`${item}-${index}`}>{item}</li>)}</ul>
                  </div>
                )}
                {expectedDelivery && (
                  <div className="service-delivery-time">
                    <h3>{copy.expectedDelivery}</h3>
                    <p>{expectedDelivery}</p>
                  </div>
                )}
              </div>
            ) : <p>{copy.notProvided}</p>}
          </ServiceAccordion>
          <ServiceAccordion title={copy.validity}>
            {isGuidanceService
              ? <div className="guidance-description-box"><p className={lang === "ml" ? "ml-text" : ""}>{validity || copy.notProvided}</p></div>
              : isCivilRegistration
              ? <div className="civil-description-box civil-info-box"><span aria-hidden="true"><ServiceLineIcon name="check-circle" /></span><p className={lang === "ml" ? "ml-text" : ""}>{validity || copy.notProvided}</p></div>
              : isIncomeCertificate
              ? <div className="income-description-box"><span aria-hidden="true"><ServiceLineIcon name="check-circle" /></span><p className={lang === "ml" ? "ml-text" : ""}>{validity || copy.notProvided}</p></div>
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
