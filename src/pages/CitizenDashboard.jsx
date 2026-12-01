import { useEffect, useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import citizenApi from "../api/citizen";

export default function CitizenDashboard({ onAuthChange }) {
  const navigate = useNavigate();
  const location = useLocation();
  const [citizen, setCitizen] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [signingOut, setSigningOut] = useState(false);
  const [unauthorized, setUnauthorized] = useState(false);

  const loadProfile = async () => {
    setLoading(true);
    setError("");
    try {
      const response = await citizenApi.get("/auth/citizen/me");
      setCitizen(response.data.citizen);
      onAuthChange?.(response.data.citizen);
      setUnauthorized(false);
    } catch (requestError) {
      if (requestError.response?.status === 401) {
        setCitizen(null);
        onAuthChange?.(null);
        setUnauthorized(true);
      } else {
        setError("We couldn’t load your profile. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProfile();
  }, []);

  const handleLogout = async () => {
    setSigningOut(true);
    setError("");
    try {
      await citizenApi.post("/auth/citizen/logout");
      setCitizen(null);
      onAuthChange?.(null);
      navigate("/login", { replace: true });
    } catch {
      setError("We couldn’t sign you out. Please check your connection and try again.");
      setSigningOut(false);
    }
  };

  if (loading) {
    return <main className="citizen-dashboard-state" role="status">Loading your account...</main>;
  }
  if (unauthorized) {
    return <Navigate to="/login" replace />;
  }
  if (!citizen) {
    return (
      <main className="citizen-dashboard-state">
        <p className="citizen-form-message citizen-form-message--error" role="alert">{error}</p>
        <button type="button" className="citizen-submit-button citizen-dashboard-retry" onClick={loadProfile}>Try again</button>
      </main>
    );
  }

  return (
    <main className="citizen-dashboard">
      <section className="citizen-dashboard-banner">
        <div>
          <span className="citizen-auth-kicker">CITIZEN DASHBOARD</span>
          <h1>Welcome, {citizen.name}</h1>
          <p>Your Panchayat services, all in one place.</p>
        </div>
        <button type="button" className="citizen-dashboard-logout" onClick={handleLogout} disabled={signingOut}>
          {signingOut ? "Signing out..." : "Log out"}
        </button>
      </section>

      {error && (
        <div className="citizen-dashboard-error" role="alert">
          {error}
          {!citizen && <button type="button" onClick={loadProfile}>Try again</button>}
        </div>
      )}

      {location.state?.registrationSuccess && (
        <p className="citizen-form-message citizen-form-message--success" role="status">
          {location.state.registrationSuccess}
        </p>
      )}

      <section className="citizen-profile-card" aria-labelledby="citizen-profile-title">
        <div className="citizen-profile-avatar" aria-hidden="true">
          {citizen.name.trim().charAt(0).toUpperCase()}
        </div>
        <div>
          <span className="citizen-auth-kicker">YOUR PROFILE</span>
          <h2 id="citizen-profile-title">{citizen.name}</h2>
          <p>{citizen.email}</p>
          <p>{citizen.mobileNumber}</p>
        </div>
      </section>

      <section className="citizen-dashboard-services">
        <div>
          <span className="citizen-auth-kicker">GET STARTED</span>
          <h2>How can we help today?</h2>
          <p>Explore services or speak with the Gramaswara assistant.</p>
        </div>
        <div className="citizen-dashboard-actions">
          <Link to="/services" className="citizen-dashboard-card">
            <span className="citizen-dashboard-icon" aria-hidden="true">⌂</span>
            <strong>Browse services</strong>
            <span>Explore Panchayat services and requirements.</span>
            <b aria-hidden="true">→</b>
          </Link>
          <Link to="/assistant" className="citizen-dashboard-card">
            <span className="citizen-dashboard-icon" aria-hidden="true">◖</span>
            <strong>Talk to Assistant</strong>
            <span>Get guided help with voice-first support.</span>
            <b aria-hidden="true">→</b>
          </Link>
          <Link to="/track" className="citizen-dashboard-card">
            <span className="citizen-dashboard-icon" aria-hidden="true">◎</span>
            <strong>Track application</strong>
            <span>Check the status of an application.</span>
            <b aria-hidden="true">→</b>
          </Link>
        </div>
      </section>
    </main>
  );
}
