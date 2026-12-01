import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import citizenApi from "../api/citizen";
import CitizenAuthLayout from "../components/CitizenAuthLayout";
import PasswordInput from "../components/PasswordInput";

export default function CitizenLogin({ onLogin }) {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    setLoading(true);
    try {
      const response = await citizenApi.post("/auth/citizen/login", { email, password, rememberMe });
      onLogin(response.data.citizen);
      navigate("/", { replace: true });
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Unable to sign in right now. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <CitizenAuthLayout>
      <div className="citizen-auth-heading">
        <span className="citizen-auth-kicker">CITIZEN PORTAL</span>
        <h1>Welcome Back!</h1>
        <p>Login to access Panchayat services easily.</p>
      </div>
      <form className="citizen-auth-form" onSubmit={handleSubmit}>
        <div className="citizen-field">
          <label htmlFor="login-email">Email Address</label>
          <input
            id="login-email"
            name="email"
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            autoComplete="email"
            required
            maxLength={254}
            placeholder="you@example.com"
          />
        </div>
        <PasswordInput
          id="login-password"
          label="Password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          autoComplete="current-password"
        />
        <div className="citizen-form-options">
          <label className="citizen-checkbox">
            <input
              type="checkbox"
              checked={rememberMe}
              onChange={(event) => setRememberMe(event.target.checked)}
            />
            <span>Remember me</span>
          </label>
          <Link to="/forgot-password">Forgot password?</Link>
        </div>
        {error && <p className="citizen-form-message citizen-form-message--error" role="alert">{error}</p>}
        <button className="citizen-submit-button" type="submit" disabled={loading}>
          {loading ? "Signing in..." : "Login"}
          {!loading && <span aria-hidden="true">→</span>}
        </button>
      </form>
      <p className="citizen-auth-switch">
        Don’t have an account? <Link to="/register">Sign Up</Link>
      </p>
    </CitizenAuthLayout>
  );
}
