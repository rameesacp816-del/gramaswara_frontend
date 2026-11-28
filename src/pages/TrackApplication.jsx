import { useState } from "react";
import api from "../api/axios";
import strings from "../i18n/strings";

const STATUS_CLASS = {
  "Pending Verification": "pending",
  Verified: "verified",
  Submitted: "submitted",
  Rejected: "rejected",
};

export default function TrackApplication({ lang }) {
  const t = strings[lang];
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
          ? "No application found with that ID. Please check and try again."
          : "Something went wrong. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="section container">
      <div className="panel">
        <h2 className={lang === "ml" ? "ml-text" : ""} style={{ marginTop: 0 }}>
          {t.trackTitle}
        </h2>
        <form onSubmit={handleSearch}>
          <div className="form-group">
            <input
              type="text"
              placeholder={t.trackPlaceholder}
              value={applicationId}
              onChange={(e) => setApplicationId(e.target.value)}
            />
          </div>
          <button type="submit" className="btn btn-primary" disabled={loading} style={{ width: "100%" }}>
            {loading ? "..." : t.trackButton}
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
            <span className={`status-pill ${STATUS_CLASS[result.status]}`}>{result.status}</span>
            {result.payment && (
              <p style={{ marginTop: 14, fontSize: "0.88rem" }}>
                <strong>{lang === "ml" ? "പേയ്മെന്റ്:" : "Payment:"}</strong>{" "}
                {result.payment.status === "paid"
                  ? `${lang === "ml" ? "അടച്ചു" : "Paid"} · ₹${(result.payment.amountPaise / 100).toFixed(2)}`
                  : lang === "ml" ? "ആവശ്യമില്ല" : "Not required"}
              </p>
            )}
            {result.remarks && (
              <p style={{ marginTop: 14, fontSize: "0.9rem", color: "var(--color-ink-soft)" }}>
                {result.remarks}
              </p>
            )}
            <p style={{ marginTop: 14, fontSize: "0.8rem", color: "var(--color-ink-soft)" }}>
              Submitted: {new Date(result.createdAt).toLocaleString()}
            </p>
          </div>
        )}
      </div>
    </section>
  );
}
