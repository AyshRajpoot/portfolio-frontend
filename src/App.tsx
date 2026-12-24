import { Routes, Route, useLocation } from "react-router-dom";
import { lazy, Suspense, useEffect, useState } from "react";
import HomePage from "./views/HomePage";
import CvPage from "./views/CvPage";
import { useSite } from "./context/SiteContext";

// Admin bundle is lazy-loaded: the public portfolio never fetches it.
const AdminSection = lazy(() => import("./views/admin/AdminSection"));

// ─── App routes — React SPA (backend: Express API) ───

export default function App() {
  return (
    <>
      <TopLoader />
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/project/:slug" element={<HomePage />} />
        <Route path="/cv" element={<CvPage />} />
        <Route
          path="/admin/*"
          element={
            <Suspense fallback={<AdminBoot />}>
              <AdminSection />
            </Suspense>
          }
        />
        <Route path="*" element={<HomePage />} />
      </Routes>
    </>
  );
}

function AdminBoot() {
  return <div className="admin-login-shell min-h-screen" aria-label="Loading admin login" />;
}

function TopLoader() {
  const location = useLocation();
  const { loading: siteLoading } = useSite();
  const [loading, setLoading] = useState(false);
  useEffect(() => {
    setLoading(true);
    const id = window.setTimeout(() => setLoading(false), 420);
    return () => window.clearTimeout(id);
  }, [location.pathname, location.search]);
  return (loading || siteLoading) ? <div className="top-loader" role="progressbar" aria-label="Loading page"><span /></div> : null;
}
