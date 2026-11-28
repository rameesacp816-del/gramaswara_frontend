import { useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api/axios";
import strings from "../i18n/strings";

export default function AdminLogin({ lang }) {
  const t = strings[lang];
  const navigate = useNavigate();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const res = await api.post("/auth/login", { username, password });
      localStorage.setItem("gramaswara_admin_token", res.data.token);
      localStorage.setItem("gramaswara_admin_name", res.data.admin.name);
      navigate("/officer/dashboard");
    } catch (err) {
      setError(err.response?.data?.message || "Login failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="officer-login-shell">
      <div className="officer-login-brand">
        <span>🌾</span>
        <strong>Gramaswara</strong>
        <small>Officer Services Portal</small>
      </div>
      <div className="officer-login-card">
        <div className="officer-login-heading">
          <span className="login-lock">⌑</span>
          <h1>{t.adminLoginTitle}</h1>
          <p>Sign in to manage citizen applications</p>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>{t.username}</label>
            <input
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Enter username"
              autoComplete="username"
              required
            />
          </div>
          <div className="form-group">
            <label>{t.password}</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter password"
              autoComplete="current-password"
              required
            />
          </div>
          {error && <p className="officer-login-error">{error}</p>}
          <button
            type="submit"
            className="btn btn-primary officer-login-button"
            disabled={loading}
          >
            {loading ? "Signing in…" : t.login}
          </button>
        </form>
      </div>
    </section>
  );
}
