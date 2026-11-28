import { Link } from "react-router-dom";

export default function NotFound() {
  return (
    <section className="section container" style={{ textAlign: "center" }}>
      <h2>Page not found</h2>
      <p style={{ color: "var(--color-ink-soft)" }}>The page you're looking for doesn't exist.</p>
      <Link to="/" className="btn btn-primary">
        Go Home
      </Link>
    </section>
  );
}
