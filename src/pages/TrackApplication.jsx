import { useState } from "react";
import api from "../api/axios";
import strings from "../i18n/strings";

const STATUS_CLASS = {
  "Pending Verification": "pending",
  Verified: "verified",
  Submitted: "submitted",
  "Under Processing": "processing",
  "Documents Required": "documents-required",
  Approved: "approved",
  Rejected: "rejected",
  Completed: "completed",
};

export default function TrackApplication({ lang }) {
  const t = strings[lang];
  const statusLabels = {
    "Pending Verification": lang === "ml" ? "പരിശോധന കാത്തിരിക്കുന്നു" : "Pending Verification",
    Verified: lang === "ml" ? "പരിശോധിച്ചു" : "Verified",
    Submitted: lang === "ml" ? "സമർപ്പിച്ചു" : "Submitted",
    "Under Processing": lang === "ml" ? "നടപടിയിലാണ്" : "Under Processing",
    "Documents Required": lang === "ml" ? "രേഖകൾ ആവശ്യമാണ്" : "Documents Required",
    Approved: lang === "ml" ? "അംഗീകരിച്ചു" : "Approved",
    Rejected: lang === "ml" ? "നിരസിച്ചു" : "Rejected",
    Completed: lang === "ml" ? "പൂർത്തിയായി" : "Completed",
  };
  const [applicationId, setApplicationId] = useState("");
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSearch = async (e) => {
    e.preventDefault();
    if (!applicationId.trim()) return;
    setLoading(true);
    setError("");
    setResult(null);
    try {
      const res = await api.get(`/applications/track/${applicationId.trim()}`);
      setResult(res.data);
    } catch (err) {
      setError(
        err.response?.status === 404
          ? t.trackNotFound
          : t.trackError
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className={`section container ${lang === "ml" ? "ml-text" : ""}`}>
      <div className="panel">
        <h2 className={lang === "ml" ? "ml-text" : ""} style={{ marginTop: 0 }}>
          {t.trackTitle}
        </h2>
        <form onSubmit={handleSearch}>
          <div className="form-group">
            <input
              type="text"
              placeholder={t.trackPlaceholder}
              aria-label={t.trackPlaceholder}
              value={applicationId}
              onChange={(e) => setApplicationId(e.target.value)}
            />
          </div>
          <button type="submit" className="btn btn-primary" disabled={loading} style={{ width: "100%" }}>
            {loading ? (lang === "ml" ? "പരിശോധിക്കുന്നു…" : "Checking…") : t.trackButton}
          </button>
        </form>

        {error && <p style={{ color: "var(--color-danger)", marginTop: 16 }}>{error}</p>}

        {result && (
          <div style={{ marginTop: 24, borderTop: "1px solid var(--color-border)", paddingTop: 20 }}>
            <p style={{ margin: "0 0 6px", fontSize: "0.85rem", color: "var(--color-ink-soft)" }}>
              {result.applicationId}
            </p>
            <h3 style={{ margin: "0 0 10px" }} className={lang === "ml" ? "ml-text" : ""}>
              {lang === "ml" ? result.serviceName_ml : result.serviceName_en}
            </h3>
            <span className={`status-pill ${STATUS_CLASS[result.status] || ""}`}>{statusLabels[result.status] || result.status}</span>
            {result.payment && (
              <p style={{ marginTop: 14, fontSize: "0.88rem" }}>
                <strong>{t.payment}:</strong>{" "}
                {result.payment.status === "paid"
                  ? `${t.paid} · ₹${(result.payment.amountPaise / 100).toFixed(2)}`
                  : t.notRequired}
              </p>
            )}
            {result.remarks && (
              <p style={{ marginTop: 14, fontSize: "0.9rem", color: "var(--color-ink-soft)" }}>
                {result.remarks}
              </p>
            )}
            <p style={{ marginTop: 14, fontSize: "0.8rem", color: "var(--color-ink-soft)" }}>
              {t.submitted}: {new Date(result.createdAt).toLocaleString(lang === "ml" ? "ml-IN" : "en-IN")}
            </p>
          </div>
        )}
      </div>
    </section>
  );
}
