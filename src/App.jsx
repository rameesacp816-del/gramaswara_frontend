import { useState } from "react";
import { Routes, Route, useLocation } from "react-router-dom";
import Navbar from "./components/Navbar";
import Footer from "./components/Footer";
import ProtectedRoute from "./components/ProtectedRoute";
import Home from "./pages/Home";
import Services from "./pages/Services";
import ServiceDetails from "./pages/ServiceDetails";
import VoiceAssistant from "./pages/VoiceAssistant";
import TrackApplication from "./pages/TrackApplication";
import AdminLogin from "./pages/AdminLogin";
import AdminDashboard from "./pages/AdminDashboard";
import AdminServices from "./pages/AdminServices";
import AdminCategories from "./pages/AdminCategories";
import AdminFees from "./pages/AdminFees";
import AdminRevenue from "./pages/AdminRevenue";
import AdminCitizens from "./pages/AdminCitizens";
import CitizenLogin from "./pages/CitizenLogin";
import CitizenRegister from "./pages/CitizenRegister";
import ForgotPassword from "./pages/ForgotPassword";
import ResetPassword from "./pages/ResetPassword";
import CitizenDashboard from "./pages/CitizenDashboard";
import NotFound from "./pages/NotFound";

export default function App() {
  const [lang, setLang] = useState("ml");
  const location = useLocation();
  const isOfficerRoute = location.pathname.startsWith("/officer");
  const isCitizenAuthRoute = [
    "/login",
    "/register",
    "/forgot-password",
    "/reset-password",
  ].includes(location.pathname);
  const isStandaloneRoute = isOfficerRoute || isCitizenAuthRoute;

  return (
    <div style={{ display: "flex", flexDirection: "column", minHeight: "100%" }}>
      {!isStandaloneRoute && <Navbar lang={lang} setLang={setLang} />}
      <main style={{ flex: 1 }}>
        <Routes>
          <Route path="/" element={<Home lang={lang} />} />
          <Route path="/services" element={<Services lang={lang} />} />
          <Route path="/services/:serviceId" element={<ServiceDetails lang={lang} />} />
          <Route path="/assistant" element={<VoiceAssistant lang={lang} setLang={setLang} />} />
          <Route path="/track" element={<TrackApplication lang={lang} />} />
          <Route path="/login" element={<CitizenLogin />} />
          <Route path="/register" element={<CitizenRegister />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/reset-password" element={<ResetPassword />} />
          <Route path="/dashboard" element={<CitizenDashboard />} />
          <Route path="/officer/login" element={<AdminLogin lang={lang} />} />
          <Route
            path="/officer/dashboard"
            element={
              <ProtectedRoute>
                <AdminDashboard lang={lang} view="dashboard" />
              </ProtectedRoute>
            }
          />
          <Route
            path="/officer/applications"
            element={
              <ProtectedRoute>
                <AdminDashboard lang={lang} view="applications" />
              </ProtectedRoute>
            }
          />
          <Route
            path="/officer/services"
            element={
              <ProtectedRoute>
                <AdminServices lang={lang} />
              </ProtectedRoute>
            }
          />
          <Route
            path="/officer/categories"
            element={
              <ProtectedRoute>
                <AdminCategories lang={lang} />
              </ProtectedRoute>
            }
          />
          <Route
            path="/officer/fees"
            element={
              <ProtectedRoute>
                <AdminFees lang={lang} />
              </ProtectedRoute>
            }
          />
          <Route
            path="/officer/revenue"
            element={
              <ProtectedRoute>
                <AdminRevenue lang={lang} />
              </ProtectedRoute>
            }
          />
          <Route
            path="/officer/citizens"
            element={
              <ProtectedRoute>
                <AdminCitizens />
              </ProtectedRoute>
            }
          />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
      {!isStandaloneRoute && <Footer />}
    </div>
  );
}
