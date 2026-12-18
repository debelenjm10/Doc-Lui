import { useEffect, useRef, useState } from "react";
import { Navigate, Route, Routes, useLocation, useNavigate } from "react-router-dom";
import Header from "./components/Header";
import Hero from "./components/Hero";
import Footer from "./components/Footer";
import Booking from "./pages/Booking";
import Contact from "./pages/Contact";
import Requests from "./pages/Requests";
import Services from "./pages/Services";
import Medicines from "./pages/Medicines";
import Inventory from "./pages/Inventory";
import Pets from "./pages/Pets";
import AdminCalendar from "./pages/AdminCalendar";
import AdminContent from "./pages/AdminContent";
import AdminLayout from "./components/AdminLayout";
import Login from "./pages/Login";
import ResetPassword from "./pages/ResetPassword";
import PageSkeleton from "./components/PageSkeleton";
import { readAccess } from "./access";
import logo from "../assets/logo.jpg";

function App() {
  const [loading, setLoading] = useState(true);
  const [access, setAccess] = useState(() => readAccess());
  const location = useLocation();
  const { pathname, hash, state } = location;
  const navigate = useNavigate();
  const backgroundLocation = state?.backgroundLocation;
  const wasBookingModal = useRef(false);
  const bookingScrollPosition = useRef(0);

  useEffect(() => {
    const savedTheme = localStorage.getItem("docLuiTheme");
    document.documentElement.classList.toggle("dark", savedTheme === "dark");
  }, []);

  useEffect(() => {
    const syncAccess = () => setAccess(readAccess());
    window.addEventListener("doc-lui-access-changed", syncAccess);
    window.addEventListener("storage", syncAccess);
    return () => {
      window.removeEventListener("doc-lui-access-changed", syncAccess);
      window.removeEventListener("storage", syncAccess);
    };
  }, []);

  useEffect(() => {
    if (backgroundLocation || wasBookingModal.current) {
      setLoading(false);
      return undefined;
    }
    setLoading(true);
    const timer = window.setTimeout(() => setLoading(false), 550);
    return () => window.clearTimeout(timer);
  }, [pathname, backgroundLocation]);

  useEffect(() => {
    const titles = {
      "/": "Doc Lui Veterinary Clinic",
      "/index.html": "Doc Lui Veterinary Clinic",
      "/services.html": "Services | Doc Lui",
      "/medicines.html": "Doc Lui Veterinary Clinic",
      "/booking.html": "Book a Visit | Doc Lui",
      "/requests.html": "Appointment Requests | Doc Lui",
      "/inventory.html": "Inventory & Dispensing | Doc Lui",
      "/admin/pets.html": "Pet Records | Doc Lui",
      "/admin/calendar.html": "Appointment Calendar | Doc Lui",
      "/admin/content.html": "Website Content | Doc Lui",
      "/contact.html": "Contact | Doc Lui",
      "/login.html": "Choose a Portal | Doc Lui"
    };
    document.title = titles[pathname] || "Doc Lui Veterinary Clinic";
    if (backgroundLocation) {
      wasBookingModal.current = true;
      bookingScrollPosition.current = window.scrollY;
      return;
    }
    if (wasBookingModal.current) {
      wasBookingModal.current = false;
      window.requestAnimationFrame(() => window.scrollTo(0, bookingScrollPosition.current));
      return;
    }
    if (hash) {
      const targetId = decodeURIComponent(hash.slice(1));
      window.requestAnimationFrame(() => {
        document.getElementById(targetId)?.scrollIntoView({ behavior: "smooth" });
      });
    } else {
      window.scrollTo(0, 0);
    }
  }, [pathname, hash, backgroundLocation]);

  return (
    <div className={`app-shell${access?.role === "admin" ? " app-shell-admin" : ""}`}>
      {loading && !backgroundLocation && (
        <PageSkeleton pathname={pathname} />
      )}
      <Header logo={logo} />
      {access?.role === "admin" ? (
        <AdminLayout logo={logo}>
          <Routes location={backgroundLocation || location}>
            <Route path="/" element={<Home />} />
            <Route path="/index.html" element={<Home />} />
            <Route path="/services.html" element={<Navigate to="/#services" replace />} />
            <Route path="/medicines.html" element={<Navigate to="/#medicines" replace />} />
            <Route path="/booking.html" element={<Navigate to="/requests.html" replace />} />
            <Route path="/requests.html" element={<Requests />} />
            <Route path="/inventory.html" element={<Inventory />} />
            <Route path="/admin/pets.html" element={<Pets />} />
            <Route path="/admin/calendar.html" element={<AdminCalendar />} />
            <Route path="/admin/content.html" element={<AdminContent />} />
            <Route path="/contact.html" element={<Navigate to="/#contact" replace />} />
            <Route path="/login.html" element={<Navigate to="/" replace />} />
            <Route path="/reset-password.html" element={<ResetPassword />} />
            <Route path="*" element={<Home />} />
          </Routes>
        </AdminLayout>
      ) : (
        <Routes location={backgroundLocation || location}>
          <Route path="/" element={<Home />} />
          <Route path="/index.html" element={<Home />} />
          <Route path="/services.html" element={<Navigate to="/#services" replace />} />
          <Route path="/medicines.html" element={<Navigate to="/#medicines" replace />} />
          <Route path="/booking.html" element={<ClientPortal><Booking /></ClientPortal>} />
          <Route path="/requests.html" element={<Requests />} />
          <Route path="/inventory.html" element={<Navigate to="/login.html" replace />} />
          <Route path="/admin/pets.html" element={<Navigate to="/login.html" replace />} />
          <Route path="/admin/calendar.html" element={<Navigate to="/login.html" replace />} />
          <Route path="/admin/content.html" element={<Navigate to="/login.html" replace />} />
          <Route path="/contact.html" element={<Navigate to="/#contact" replace />} />
          <Route path="/login.html" element={<Login />} />
          <Route path="/reset-password.html" element={<ResetPassword />} />
          <Route path="*" element={<Home />} />
        </Routes>
      )}
      {backgroundLocation && (
        <Routes>
          <Route
            path="/booking.html"
            element={<BookingModalGate onClose={() => navigate(-1)} />}
          />
        </Routes>
      )}
      <Footer />
    </div>
  );
}

function BookingModalGate({ onClose }) {
  const [authorized, setAuthorized] = useState(() => readAccess()?.role === "client");
  const navigate = useNavigate();
  const access = readAccess();

  if (access?.role === "admin") return <Navigate to="/requests.html" replace />;
  if (authorized) return <Booking modal open onClose={onClose} />;

  return (
    <Login
      modal
      open
      onClose={onClose}
      onAuthenticated={() => {
        const signedInAccess = readAccess();
        window.dispatchEvent(new CustomEvent("doc-lui-access-changed", {
          detail: { notice: "You have successfully logged in." }
        }));
        if (signedInAccess?.role === "client") setAuthorized(true);
        else navigate("/requests.html", { replace: true });
      }}
    />
  );
}

function Home() {
  return (
    <main>
      <Hero />
      <Services />
      <Medicines />
      <Contact />
    </main>
  );
}

function ClientPortal({ children }) {
  const access = readAccess();
  if (access?.role === "client") return children;
  return <Navigate to={access?.role === "admin" ? "/requests.html" : "/login.html"} replace />;
}

function AdminPortal({ children }) {
  const access = readAccess();
  if (access?.role === "admin") return children;
  return <Navigate to={access?.role === "client" ? "/requests.html" : "/login.html"} replace />;
}

function AdminRequestsGate() {
  const access = readAccess();
  if (access?.role === "admin") {
    return <AdminLayout logo={logo}><Requests /></AdminLayout>;
  }
  return <Requests />;
}

export default App;
