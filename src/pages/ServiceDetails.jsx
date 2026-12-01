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
    relatedServices: "Related Documents & Services",
    timeFrame: "Time Frame",
    validity: "Validity",
    feeItem: "Fee Item",
    amount: "Amount",
    required: "Required",
    optional: "Optional",
    additionalRequirements: "Registration requirements",
    processingTime: "Application processing time",
    expectedDelivery: "Expected completion time",
    feeInformation: "Fee information",
    freeService: "This service is free.",
    concessions: "Concessions",
    noConcession: "No concession",
    scstConcession: "SC/ST family",
    bplConcession: "BPL family",
    pagesToCharge: "Pages to scan / print",
    calculatedTotal: "Calculated total",
    totalBeforeStamp: "Known total (stamp charge not included)",
    exempt: "Exempt",
    stampAmountMissing: "Stamp charge has not been entered; confirm with the officer if it applies.",
    feesMayVary: "Confirm applicable charges and concessions with the concerned Panchayat office.",
    notProvided: "Please confirm with the concerned Panchayat office.",
    loading: "Loading service details…",
    notFound: "This service could not be found.",
    loadError: "Unable to load service details. Please try again.",
    heading: "Service Details",
    viewDetails: "View Details",
  },
  ml: {
    back: "സേവനങ്ങളിലേക്ക് മടങ്ങുക",
    apply: "വോയ്സ് അസിസ്റ്റന്റ് വഴി അപേക്ഷിക്കുക",
    purpose: "സേവനത്തിന്റെ ഉദ്ദേശ്യം",
    documents: "ആവശ്യമായ രേഖകൾ",
    fees: "ഫീസ് വിശദാംശങ്ങൾ",
    relatedServices: "ബന്ധപ്പെട്ട രേഖകളും സേവനങ്ങളും",
    timeFrame: "സമയപരിധി",
    validity: "സാധുത",
    feeItem: "ഫീസ് ഇനം",
    amount: "തുക",
    required: "നിർബന്ധം",
    optional: "ഐച്ഛികം",
    additionalRequirements: "രജിസ്ട്രേഷൻ ആവശ്യകതകൾ",
    processingTime: "അപേക്ഷാ നടപടിക്രമ സമയം",
    expectedDelivery: "പ്രതീക്ഷിക്കുന്ന പൂർത്തീകരണ സമയം",
    feeInformation: "ഫീസ് വിവരം",
    freeService: "ഈ സേവനം സൗജന്യമാണ്.",
    concessions: "ഫീസ് ഇളവുകൾ",
    noConcession: "ഇളവില്ല",
    scstConcession: "പട്ടികജാതി / പട്ടികവർഗ കുടുംബം",
    bplConcession: "ബി.പി.എൽ കുടുംബം",
    pagesToCharge: "സ്കാൻ / പ്രിന്റ് ചെയ്യേണ്ട പേജുകൾ",
    calculatedTotal: "കണക്കാക്കിയ ആകെ തുക",
    totalBeforeStamp: "സ്റ്റാമ്പ് ചാർജ് ഉൾപ്പെടുത്താതെയുള്ള അറിയാവുന്ന തുക",
    exempt: "ഒഴിവാക്കിയിരിക്കുന്നു",
    stampAmountMissing: "സ്റ്റാമ്പ് ചാർജ് നൽകിയിട്ടില്ല; ബാധകമാണെങ്കിൽ ഓഫീസറുമായി സ്ഥിരീകരിക്കുക.",
    feesMayVary: "ബാധകമായ നിരക്കുകളും ഇളവുകളും ബന്ധപ്പെട്ട പഞ്ചായത്ത് ഓഫീസുമായി സ്ഥിരീകരിക്കുക.",
    notProvided: "ദയവായി ബന്ധപ്പെട്ട പഞ്ചായത്ത് ഓഫീസുമായി സ്ഥിരീകരിക്കുക.",
    loading: "സേവന വിവരങ്ങൾ ലോഡ് ചെയ്യുന്നു…",
    notFound: "ഈ സേവനം കണ്ടെത്താനായില്ല.",
    loadError: "സേവന വിവരങ്ങൾ ലോഡ് ചെയ്യാനായില്ല. വീണ്ടും ശ്രമിക്കുക.",
    heading: "സേവന വിശദാംശങ്ങൾ",
    viewDetails: "വിശദാംശങ്ങൾ കാണുക",
  },
};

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
  briefcase: (
    <>
      <rect x="3" y="7" width="18" height="14" rx="2" />
      <path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 12h18M10 12v2h4v-2" />
    </>
  ),
  message: (
    <path d="M21 11.5a8.4 8.4 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.4 8.4 0 0 1-3.8-.9L3 21l1.9-5.7a8.4 8.4 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.4 8.4 0 0 1 3.8-.9h.5a8.5 8.5 0 0 1 8 8z" />
  ),
  users: (
    <>
      <path d="M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2M10 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z" />
      <path d="M20 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8" />
    </>
  ),
};

function ServiceLineIcon({ name = "file-text" }) {
  return (
    <svg
      className="service-line-icon"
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

function localized(en, ml, lang) {
  return lang === "ml" ? ml || en : en || ml;
}

function getServiceDocuments(service) {
  if (service.requiredDocumentsDetailed?.length) return service.requiredDocumentsDetailed;
  const english = service.requiredDocuments_en || [];
  const malayalam = service.requiredDocuments_ml || [];
  return Array.from({ length: Math.max(english.length, malayalam.length) }, (_, index) => {
    const parse = (value) => {
      const [name, ...description] = String(value || "").split(" — ");
      return { name, description: description.join(" — ") };
    };
    const en = parse(english[index]);
    const ml = parse(malayalam[index]);
    return {
      name_en: en.name || ml.name,
      name_ml: ml.name || en.name,
      description_en: en.description,
      description_ml: ml.description,
      required: !/\b(where applicable|if applicable|if available|if required|where required)\b/i.test(en.name),
    };
  });
}

function getRelatedDocuments(service) {
  if (service.relatedDocumentsDetailed?.length) return service.relatedDocumentsDetailed;
  const english = service.relatedDocuments_en || [];
  const malayalam = service.relatedDocuments_ml || [];
  return Array.from({ length: Math.max(english.length, malayalam.length) }, (_, index) => {
    const parse = (value) => {
      const [name, ...description] = String(value || "").split(" — ");
      return { name, description: description.join(" — ") };
    };
    const en = parse(english[index]);
    const ml = parse(malayalam[index]);
    return {
      name_en: en.name || ml.name,
      name_ml: ml.name || en.name,
      description_en: en.description,
      description_ml: ml.description,
      url: "",
      serviceKey: "",
      to: "",
    };
  });
}

function getServiceFees(service) {
  if (service.feeDetails?.length) return service.feeDetails;
  const feeRows = [
    ["Government fee", "സർക്കാർ ഫീസ്", service.governmentFee],
    ["Akshaya service charge", "അക്ഷയ സേവന നിരക്ക്", service.serviceCharge],
    ["Additional charges", "അധിക നിരക്കുകൾ", service.otherCharges],
    ["Stamp charge", "സ്റ്റാമ്പ് നിരക്ക്", service.stampCharge],
    ["Scanning / printing charge per page", "ഓരോ പേജിനുമുള്ള സ്കാനിംഗ് / പ്രിന്റിംഗ് നിരക്ക്", service.scanningPrintingChargePerPage],
    ["Total fee", "ആകെ ഫീസ്", service.feeTotal],
  ].filter(([, , amount]) => amount !== null && amount !== undefined && amount !== "");
  if (feeRows.length) {
    return feeRows.map(([item_en, item_ml, amount]) => ({
      item_en,
      item_ml,
      amount_en: Number(amount),
      amount_ml: Number(amount),
    }));
  }
  return [{
    item_en: "Fee details",
    item_ml: "ഫീസ് വിശദാംശങ്ങൾ",
    amount_en: "",
    amount_ml: "",
  }];
}

function Currency({ value, lang, fallback }) {
  if (value === null || value === undefined || value === "" || !Number.isFinite(Number(value))) {
    return <span>{fallback}</span>;
  }
  return (
    <span>
      {new Intl.NumberFormat(lang === "ml" ? "ml-IN" : "en-IN", {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 2,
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
      </div>
    );
  }

  return (
    <div className={`residence-fee-details${lang === "ml" ? " ml-text" : ""}`}>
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
      <p className="residence-fee-caveat">{copy.feesMayVary}</p>
    </div>
  );
}

export default function ServiceDetails({ lang }) {
  const { serviceId } = useParams();
  const copy = TEXT[lang] || TEXT.en;
  const [service, setService] = useState(null);
  const [categories, setCategories] = useState([]);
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

  if (loading) {
    return <main className={`service-detail-page ${lang === "ml" ? "ml-text" : ""}`}><div className="container service-detail-state">{copy.loading}</div></main>;
  }

  if (error || !service) {
    return (
      <main className={`service-detail-page ${lang === "ml" ? "ml-text" : ""}`}>
        <div className="container service-detail-state" role="alert">{error || copy.notFound}</div>
      </main>
    );
  }

  const documents = getServiceDocuments(service);
  const relatedDocuments = getRelatedDocuments(service);
  const fees = getServiceFees(service);
  const category = categories.find((item) => item.name === service.category);
  const categoryName = lang === "ml"
    ? category?.name_ml || category?.name || service.category
    : category?.name || service.category;
  const name = localized(service.name_en, service.name_ml, lang);
  const description = localized(service.description_en, service.description_ml, lang);
  const purpose = localized(service.purpose_en, service.purpose_ml, lang);
  const processingTime = localized(service.processingTime_en, service.processingTime_ml, lang);
  const expectedDelivery = localized(service.expectedDelivery_en, service.expectedDelivery_ml, lang);
  const validity = localized(service.validity_en, service.validity_ml, lang);
  const documentsDisclaimer = localized(service.documentsDisclaimer_en, service.documentsDisclaimer_ml, lang);
  const feeInformation = localized(service.feeInformation_en, service.feeInformation_ml, lang);
  const preferredRequirements = lang === "ml"
    ? service.registrationRequirements_ml
    : service.registrationRequirements_en;
  const fallbackRequirements = lang === "ml"
    ? service.registrationRequirements_en
    : service.registrationRequirements_ml;
  const registrationRequirements = preferredRequirements?.length
    ? preferredRequirements
    : fallbackRequirements || [];
  const icon = SERVICE_ICON_TYPES[service.key] || "file-text";

  return (
    <main className={`service-detail-page ${lang === "ml" ? "ml-text" : ""}`}>
      <div className="container service-detail-container">
        <p className="service-detail-eyebrow">{copy.heading}</p>
        <header className="service-detail-hero">
          <div className="service-detail-icon">
            <ServiceLineIcon name={icon} />
          </div>
          <div>
            <span className="service-detail-category">{categoryName}</span>
            <h1 className={lang === "ml" ? "ml-text" : ""}>{name}</h1>
            <p className={lang === "ml" ? "ml-text" : ""}>{description}</p>
          </div>
        </header>

        <div className="service-detail-accordions">
          <ServiceAccordion title={copy.purpose}>
            <p className={`service-detail-copy${lang === "ml" ? " ml-text" : ""}`}>
              {purpose || copy.notProvided}
            </p>
          </ServiceAccordion>

          <ServiceAccordion title={copy.documents}>
            <div className="service-detail-info-grid">
              {documents.map((document, index) => (
                <article className={`service-detail-info-card${lang === "ml" ? " ml-text" : ""}`} key={`${document.name_en}-${index}`}>
                  <div className="service-detail-document-heading">
                    <h3>{localized(document.name_en, document.name_ml, lang)}</h3>
                    <span>{document.required === false ? copy.optional : copy.required}</span>
                  </div>
                  {(document.description_en || document.description_ml) && (
                    <p className="service-detail-copy">{localized(document.description_en, document.description_ml, lang)}</p>
                  )}
                </article>
              ))}
              {!documents.length && <p>{copy.notProvided}</p>}
            </div>
            {documentsDisclaimer && <p className={`service-detail-copy${lang === "ml" ? " ml-text" : ""}`}>{documentsDisclaimer}</p>}
            {registrationRequirements.length > 0 && (
              <div className={lang === "ml" ? "ml-text" : ""}>
                <h3>{copy.additionalRequirements}</h3>
                <ul className="service-detail-requirements">
                  {registrationRequirements.map((requirement, index) => <li key={`${requirement}-${index}`}>{requirement}</li>)}
                </ul>
              </div>
            )}
          </ServiceAccordion>

          <ServiceAccordion title={copy.fees}>
            {service.isFreeService && <p className="service-free-note">{copy.freeService}</p>}
            <div className="service-detail-fee-table-wrap">
              <table className="service-detail-fee-table">
                <thead>
                  <tr>
                    <th scope="col">{copy.feeItem}</th>
                    <th scope="col">{copy.amount}</th>
                  </tr>
                </thead>
                <tbody>
                  {fees.map((fee, index) => {
                    const item = localized(fee.item_en, fee.item_ml, lang);
                    const feeAmount = lang === "ml" ? fee.amount_ml ?? fee.amount_en : fee.amount_en ?? fee.amount_ml;
                    return (
                    <tr key={`${item}-${index}`}>
                      <td className={lang === "ml" ? "ml-text" : ""}>{item}</td>
                      <td className={lang === "ml" ? "ml-text" : ""}>{typeof feeAmount === "number"
                        ? <Currency value={feeAmount} lang={lang} fallback={copy.notProvided} />
                        : feeAmount || copy.notProvided}</td>
                    </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            {feeInformation && <p className={`service-detail-copy service-fee-note${lang === "ml" ? " ml-text" : ""}`}>{feeInformation}</p>}
            {service.key === "residence_certificate" && (
              <ResidenceFeeDetails service={service} lang={lang} copy={copy} />
            )}
          </ServiceAccordion>

          <ServiceAccordion title={copy.relatedServices}>
            <div className="service-detail-info-grid service-detail-related-grid">
              {relatedDocuments.map((related, index) => {
                const targetPath = related.to ||
                  (related.serviceKey ? `/services/${encodeURIComponent(related.serviceKey)}` : "/services");

                return (
                  <article className={`service-detail-info-card service-detail-related-card${lang === "ml" ? " ml-text" : ""}`} key={`${related.name_en}-${index}`}>
                    <h3>{localized(related.name_en, related.name_ml, lang)}</h3>
                    {(related.description_en || related.description_ml) && (
                      <p className="service-detail-copy">{localized(related.description_en, related.description_ml, lang)}</p>
                    )}
                    {related.url ? (
                      <a href={related.url} target="_blank" rel="noopener noreferrer">{copy.viewDetails}</a>
                    ) : (
                      <Link to={targetPath}>{copy.viewDetails}</Link>
                    )}
                  </article>
                );
              })}
            </div>
            {!relatedDocuments.length && <p>{copy.notProvided}</p>}
          </ServiceAccordion>

          <ServiceAccordion title={copy.timeFrame}>
            <p className={`service-detail-copy${lang === "ml" ? " ml-text" : ""}`}>{processingTime || copy.notProvided}</p>
            {expectedDelivery && <p className={`service-detail-copy${lang === "ml" ? " ml-text" : ""}`}><strong>{copy.expectedDelivery}: </strong>{expectedDelivery}</p>}
          </ServiceAccordion>

          <ServiceAccordion title={copy.validity}>
            <p className={`service-detail-copy${lang === "ml" ? " ml-text" : ""}`}>{validity || copy.notProvided}</p>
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
