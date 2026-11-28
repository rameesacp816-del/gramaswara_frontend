import { Navigate } from "react-router-dom";

export default function ProtectedRoute({ children }) {
  const token = localStorage.getItem("gramaswara_admin_token");
  if (!token) {
    return <Navigate to="/officer/login" replace />;
  }
  return children;
}
