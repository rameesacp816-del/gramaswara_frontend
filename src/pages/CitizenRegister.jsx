import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import citizenApi from "../api/citizen";
import CitizenAuthLayout from "../components/CitizenAuthLayout";
import PasswordInput from "../components/PasswordInput";

export default function CitizenRegister() {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    name: "",
    email: "",
    mobileNumber: "",
    password: "",
    confirmPassword: "",
    agreeToTerms: false,
  });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const update = (key) => (event) =>
    setForm((current) => ({ ...current, [key]: event.target.value }));

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    if (form.password !== form.confirmPassword) {
      setError("Your passwords do not match.");
      return;
    }
    if (!form.agreeToTerms) {
      setError("Please agree to the Terms and Conditions to continue.");
      return;
    }

    setLoading(true);
    try {
      await citizenApi.post("/auth/citizen/register", {
        name: form.name,
        email: form.email,
        mobileNumber: form.mobileNumber,
        password: form.password,
      });
      navigate("/dashboard", { replace: true });
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Unable to create your account right now. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <CitizenAuthLayout>
      <div className="citizen-auth-heading citizen-auth-heading--compact">
        <span className="citizen-auth-kicker">JOIN YOUR COMMUNITY</span>
        <h1>Create your account</h1>
        <p>One account for simpler access to Panchayat services.</p>
      </div>
      <form className="citizen-auth-form citizen-auth-form--register" onSubmit={handleSubmit}>
        <div className="citizen-field">
          <label htmlFor="register-name">Full Name</label>
          <input id="register-name" name="name" value={form.name} onChange={update("name")} autoComplete="name" required minLength={2} maxLength={100} placeholder="Enter your full name" />
        </div>
        <div className="citizen-field">
          <label htmlFor="register-email">Email Address</label>
          <input id="register-email" name="email" type="email" value={form.email} onChange={update("email")} autoComplete="email" required maxLength={254} placeholder="you@example.com" />
        </div>
        <div className="citizen-field">
          <label htmlFor="register-mobile">Mobile Number</label>
          <input id="register-mobile" name="mobileNumber" type="tel" value={form.mobileNumber} onChange={update("mobileNumber")} autoComplete="tel" required maxLength={20} placeholder="+91 98765 43210" />
        </div>
        <PasswordInput id="register-password" label="Password" value={form.password} onChange={update("password")} autoComplete="new-password" minLength={8} />
        <PasswordInput id="register-confirm-password" label="Confirm Password" value={form.confirmPassword} onChange={update("confirmPassword")} autoComplete="new-password" minLength={8} />
        <label className="citizen-checkbox citizen-terms-checkbox">
          <input type="checkbox" checked={form.agreeToTerms} onChange={(event) => setForm((current) => ({ ...current, agreeToTerms: event.target.checked }))} />
          <span>I agree to the Terms and Conditions</span>
        </label>
        {error && <p className="citizen-form-message citizen-form-message--error" role="alert">{error}</p>}
        <button className="citizen-submit-button" type="submit" disabled={loading}>
          {loading ? "Creating account..." : "Create Account"}
          {!loading && <span aria-hidden="true">→</span>}
        </button>
      </form>
      <p className="citizen-auth-switch">
        Already have an account? <Link to="/login">Login</Link>
      </p>
    </CitizenAuthLayout>
  );
}
