import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import citizenApi from "../api/citizen";
import CitizenAuthLayout from "../components/CitizenAuthLayout";
import PasswordInput from "../components/PasswordInput";

export default function ResetPassword() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token") || "";
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setMessage("");
    setError("");
    if (password !== confirmPassword) {
      setError("Your passwords do not match.");
      return;
    }

    setLoading(true);
    try {
      const response = await citizenApi.post("/auth/citizen/reset-password", { token, password });
      setMessage(response.data.message);
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Unable to reset your password. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <CitizenAuthLayout>
      <div className="citizen-auth-heading">
        <span className="citizen-auth-kicker">SECURE YOUR ACCOUNT</span>
        <h1>Set a new password</h1>
        <p>Choose a new password to get back to your Gramaswara account.</p>
      </div>
      {!token ? (
        <p className="citizen-form-message citizen-form-message--error" role="alert">
          This reset link is missing or invalid. Request a new link to continue.
        </p>
      ) : message ? (
        <p className="citizen-form-message citizen-form-message--success" role="status">
          {message} <Link to="/login">Go to login</Link>
        </p>
      ) : (
        <form className="citizen-auth-form" onSubmit={handleSubmit}>
          <PasswordInput id="new-password" label="New Password" value={password} onChange={(event) => setPassword(event.target.value)} autoComplete="new-password" minLength={8} />
          <PasswordInput id="confirm-new-password" label="Confirm New Password" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} autoComplete="new-password" minLength={8} />
          {error && <p className="citizen-form-message citizen-form-message--error" role="alert">{error}</p>}
          <button className="citizen-submit-button" type="submit" disabled={loading}>
            {loading ? "Updating password..." : "Update Password"}
            {!loading && <span aria-hidden="true">→</span>}
          </button>
        </form>
      )}
      {!token && <p className="citizen-auth-switch"><Link to="/forgot-password">Request a new reset link</Link></p>}
    </CitizenAuthLayout>
  );
}
