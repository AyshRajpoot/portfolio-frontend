import { Routes, Route, useLocation } from "react-router-dom";
import { lazy, Suspense, useEffect, useState } from "react";
import HomePage from "./views/HomePage";
import CvPage from "./views/CvPage";
import { useSite } from "./context/SiteContext";
import { AdminPageSkeleton } from "@/components/ui/skeletons";

// Admin bundle is lazy-loaded: the public portfolio never fetches it.
const AdminSection = lazy(() => import("./views/admin/AdminSection"));

// ─── App routes — React SPA (backend: Express API) ───

export default function App() {
  return (
    <>
      <TopLoader />
      <Routes>
        <Route path="/" element={<HomePage />} />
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
  return (
    <div className="admin-root min-h-screen bg-[#070d1b] p-4 text-slate-200 sm:p-6">
      <AdminPageSkeleton />
    </div>
  );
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
