import { useState } from "react";
import { Link } from "react-router-dom";
import citizenApi from "../api/citizen";
import CitizenAuthLayout from "../components/CitizenAuthLayout";

export default function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setMessage("");
    setError("");
    setLoading(true);
    try {
      const response = await citizenApi.post("/auth/citizen/forgot-password", { email });
      setMessage(response.data.message);
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Unable to send a reset link right now. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <CitizenAuthLayout>
      <div className="citizen-auth-heading">
        <span className="citizen-auth-kicker">ACCOUNT RECOVERY</span>
        <h1>Forgot password?</h1>
        <p>Enter the email address linked to your account and we’ll send you a secure reset link.</p>
      </div>
      <form className="citizen-auth-form" onSubmit={handleSubmit}>
        <div className="citizen-field">
          <label htmlFor="recovery-email">Email Address</label>
          <input id="recovery-email" name="email" type="email" value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="email" required maxLength={254} placeholder="you@example.com" />
        </div>
        {message && <p className="citizen-form-message citizen-form-message--success" role="status">{message}</p>}
        {error && <p className="citizen-form-message citizen-form-message--error" role="alert">{error}</p>}
        <button className="citizen-submit-button" type="submit" disabled={loading}>
          {loading ? "Sending..." : "Send reset link"}
          {!loading && <span aria-hidden="true">→</span>}
        </button>
      </form>
      <p className="citizen-auth-switch">
        Remember your password? <Link to="/login">Back to login</Link>
      </p>
    </CitizenAuthLayout>
  );
}
