import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import api from "../api/axios";
import OfficerSidebar from "../components/OfficerSidebar";

const APPLICATION_STATUSES = [
  "Pending Verification",
  "Verified",
  "Under Processing",
  "Documents Required",
  "Approved",
  "Rejected",
  "Completed",
  "Submitted",
];

const STATUS_CLASS = {
  "Pending Verification": "pending",
  Verified: "verified",
  "Under Processing": "processing",
  "Documents Required": "documents-required",
  Approved: "approved",
  Rejected: "rejected",
  Completed: "completed",
  Submitted: "submitted",
};

function humanizeKey(key) {
  return String(key)
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/[_-]+/g, " ")
    .trim()
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function formatValue(value) {
  if (value === null || value === undefined || value === "") return "—";
  if (Array.isArray(value)) return value.map(formatValue).join(", ");
  if (typeof value === "boolean") return value ? "Yes" : "No";
  if (typeof value === "object") {
    return Object.entries(value)
      .map(([key, item]) => `${humanizeKey(key)}: ${formatValue(item)}`)
      .join("; ");
  }
  return String(value);
}

function getAnswerEntries(answers) {
  if (answers instanceof Map) return [...answers.entries()];
  if (!answers || typeof answers !== "object" || Array.isArray(answers)) return [];
  return Object.entries(answers);
}

function normalizeAnswerKey(key) {
  return String(key)
    .replace(/([a-z0-9])([A-Z])/g, "$1_$2")
    .replace(/[-\s]+/g, "_")
    .toLowerCase();
}

function findAnswer(entries, pattern) {
  const found = entries.find(([key, value]) => pattern.test(normalizeAnswerKey(key)) && value !== "");
  return found ? formatValue(found[1]) : "";
}

function formatDateTime(value, lang) {
  const date = value ? new Date(value) : null;
  if (!date || Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat(lang === "ml" ? "ml-IN" : "en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

function FieldList({ entries, getLabel, emptyMessage }) {
  if (!entries.length) return <p className="application-details-empty">{emptyMessage}</p>;
  return (
    <dl className="application-field-list">
      {entries.map(([key, value]) => (
        <div className="application-field-item" key={key}>
          <dt>{getLabel(key)}</dt>
          <dd>{formatValue(value)}</dd>
        </div>
      ))}
    </dl>
  );
}

function DetailsSection({ title, className = "", children }) {
  return (
    <section className={`application-details-card ${className}`.trim()}>
      <h2>{title}</h2>
      {children}
    </section>
  );
}

export default function AdminApplicationDetails({ lang }) {
  const { applicationId } = useParams();
  const navigate = useNavigate();
  const [application, setApplication] = useState(null);
  const [service, setService] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [serviceError, setServiceError] = useState("");
  const [draftStatus, setDraftStatus] = useState("");
  const [savingStatus, setSavingStatus] = useState(false);
  const [statusMessage, setStatusMessage] = useState("");
  const [statusError, setStatusError] = useState("");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const adminName = localStorage.getItem("gramaswara_admin_name") || "Officer";

  useEffect(() => {
    let active = true;

    const loadApplication = async () => {
      setLoading(true);
      setError("");
      setServiceError("");
      try {
        const response = await api.get(`/applications/${encodeURIComponent(applicationId)}`);
        if (!active) return;
        setApplication(response.data);
        setDraftStatus(response.data.status);

        if (response.data.serviceKey) {
          try {
            const serviceResponse = await api.get(`/services/${encodeURIComponent(response.data.serviceKey)}`);
            if (active) setService(serviceResponse.data);
          } catch {
            if (active) setServiceError("Service field labels could not be loaded. Submitted field keys are shown instead.");
          }
        }
      } catch (requestError) {
        if (!active) return;
        if (requestError.response?.status === 401) {
          localStorage.removeItem("gramaswara_admin_token");
          localStorage.removeItem("gramaswara_admin_name");
          navigate("/officer/login", { replace: true });
        } else {
          setError(requestError.response?.data?.message || "Application details could not be loaded.");
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    loadApplication();
    return () => {
      active = false;
    };
  }, [applicationId, navigate]);

  const answerEntries = useMemo(() => getAnswerEntries(application?.answers), [application?.answers]);
  const fieldsByKey = useMemo(
    () => new Map((service?.fields || []).map((field) => [field.key, field])),
    [service]
  );
  const getFieldLabel = (key) => {
    const field = fieldsByKey.get(key);
    if (!field) return humanizeKey(key);
    return lang === "ml" ? field.label_ml || field.label_en || humanizeKey(key) : field.label_en || field.label_ml || humanizeKey(key);
  };

  const applicantInformation = [
    ["Applicant name", findAnswer(answerEntries, /^(applicant|citizen|full)?_?name$/i)],
    ["Phone number", application?.callerPhone || findAnswer(answerEntries, /(phone|mobile|contact)_?(number)?/i)],
    ["Email address", findAnswer(answerEntries, /email/i)],
    ["Address", findAnswer(answerEntries, /(address|residence)/i)],
    ["Date of birth", findAnswer(answerEntries, /(date_?of_?birth|birth_?date|dob)/i)],
  ];
  const additionalApplicantInformation = [
    ["Preferred language", application?.language],
    ["Submission channel", application?.channel],
    ["Officer remarks", application?.remarks],
  ].filter(([, value]) => value);
  const payment = application?.payment;
  const paymentAmount = Number(payment?.amountPaise);
  const formattedPaymentAmount = Number.isFinite(paymentAmount)
    ? new Intl.NumberFormat(lang === "ml" ? "ml-IN" : "en-IN", {
        style: "currency",
        currency: payment?.currency || "INR",
      }).format(paymentAmount / 100)
    : "—";

  const saveStatus = async () => {
    if (!application || !draftStatus || savingStatus || draftStatus === application.status) return;
    setSavingStatus(true);
    setStatusError("");
    setStatusMessage("");
    try {
      const response = await api.patch(`/applications/${encodeURIComponent(application._id)}/status`, {
        status: draftStatus,
      });
      setApplication(response.data);
      setDraftStatus(response.data.status);
      setStatusMessage("Application status updated successfully.");
    } catch (requestError) {
      if (requestError.response?.status === 401) {
        localStorage.removeItem("gramaswara_admin_token");
        localStorage.removeItem("gramaswara_admin_name");
        navigate("/officer/login", { replace: true });
      } else {
        setStatusError(requestError.response?.data?.message || "Status could not be updated. Please retry.");
      }
    } finally {
      setSavingStatus(false);
    }
  };

  return (
    <div className="officer-panel">
      <OfficerSidebar
        active="applications"
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        onLogout={() => {
          localStorage.removeItem("gramaswara_admin_token");
          localStorage.removeItem("gramaswara_admin_name");
          navigate("/officer/login");
        }}
        adminName={adminName}
      />
      <main className="officer-main">
        <button className="officer-menu mobile-only" onClick={() => setSidebarOpen(true)} aria-label="Open menu">☰</button>
        <div className="officer-content officer-page-content application-details-page">
          <div className="officer-page-heading">
            <div>
              <span className="officer-breadcrumb">Officer / Applications / Details</span>
              <h1>Application Details</h1>
            </div>
            <button type="button" className="btn btn-outline application-back-button" onClick={() => navigate("/officer/applications")}>
              Back to Applications
            </button>
          </div>

          {loading && <div className="panel-state" role="status">Loading application details…</div>}
          {error && !loading && <div className="panel-state panel-error" role="alert">{error}</div>}

          {application && !loading && (
            <>
              <section className="application-details-hero">
                <div>
                  <span className="application-details-eyebrow">Application ID</span>
                  <h2>{application.applicationId}</h2>
                  <p>{application.serviceName_en || "Service"}{application.serviceName_ml ? ` · ${application.serviceName_ml}` : ""}</p>
                </div>
                <div className="application-details-hero-meta">
                  <span className={`status-pill ${STATUS_CLASS[application.status] || ""}`}>{application.status}</span>
                  <span>Submitted {formatDateTime(application.createdAt, lang)}</span>
                </div>
              </section>

              {serviceError && <div className="panel-state" role="status">{serviceError}</div>}

              <div className="application-details-grid">
                <DetailsSection title="Applicant Information">
                  <dl className="application-field-list">
                    {applicantInformation.map(([label, value]) => (
                      <div className="application-field-item" key={label}>
                        <dt>{label}</dt>
                        <dd>{value || "—"}</dd>
                      </div>
                    ))}
                    {additionalApplicantInformation.map(([label, value]) => (
                      <div className="application-field-item" key={label}>
                        <dt>{label}</dt>
                        <dd>{formatValue(value)}</dd>
                      </div>
                    ))}
                  </dl>
                </DetailsSection>

                <DetailsSection title="Application Form Details" className="application-form-details-card">
                  <FieldList
                    entries={answerEntries}
                    getLabel={getFieldLabel}
                    emptyMessage="No submitted form fields were recorded."
                  />
                </DetailsSection>

                <DetailsSection title="Uploaded Documents">
                  <p className="application-details-empty">
                    No uploaded documents are stored with this application record.
                  </p>
                </DetailsSection>

                <DetailsSection title="Payment Information">
                  <dl className="application-field-list">
                    <div className="application-field-item">
                      <dt>Payment status</dt>
                      <dd>{payment?.status === "paid" ? "Paid" : payment?.status === "not_required" ? "Not required" : "No payment record"}</dd>
                    </div>
                    <div className="application-field-item"><dt>Amount paid</dt><dd>{payment?.status === "paid" ? formattedPaymentAmount : "—"}</dd></div>
                    <div className="application-field-item"><dt>Payment date</dt><dd>{formatDateTime(payment?.paidAt, lang)}</dd></div>
                    <div className="application-field-item"><dt>Payment provider</dt><dd>{payment?.provider || "—"}</dd></div>
                    <div className="application-field-item"><dt>Payment mode</dt><dd>{payment?.mode || "—"}</dd></div>
                    <div className="application-field-item"><dt>Razorpay payment ID</dt><dd>{payment?.paymentId || "—"}</dd></div>
                    <div className="application-field-item"><dt>Order ID</dt><dd>{payment?.orderId || "—"}</dd></div>
                  </dl>
                </DetailsSection>

                <DetailsSection title="Application Status Management" className="application-status-management">
                  <div className="application-status-control">
                    <label htmlFor="application-status-select">Status</label>
                    <select
                      id="application-status-select"
                      className="panel-select"
                      value={draftStatus}
                      onChange={(event) => {
                        setDraftStatus(event.target.value);
                        setStatusMessage("");
                        setStatusError("");
                      }}
                    >
                      {APPLICATION_STATUSES.map((status) => <option key={status} value={status}>{status}</option>)}
                    </select>
                    <button
                      type="button"
                      className="btn btn-primary"
                      onClick={saveStatus}
                      disabled={savingStatus || draftStatus === application.status}
                    >
                      {savingStatus ? "Saving…" : "Save Status"}
                    </button>
                  </div>
                  {statusMessage && <p className="application-status-success" role="status">{statusMessage}</p>}
                  {statusError && <p className="application-status-error" role="alert">{statusError}</p>}
                </DetailsSection>
              </div>
            </>
          )}
        </div>
      </main>
    </div>
  );
}
