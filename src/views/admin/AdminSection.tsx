import { Navigate, Route, Routes } from "react-router-dom";
import AdminLayout from "./AdminLayout";
import { adminRoutes } from "./routes";
import { installAdminFetch } from "@/lib/adminApi";

// ─── Admin section — lazily loaded so the public portfolio never downloads
// the admin panel bundle. Every /admin/* path is guarded by AdminLayout. ───

// Attach the admin bearer token to admin API calls (cookie stays primary).
installAdminFetch();

export default function AdminSection() {
  return (
    <Routes>
      <Route element={<AdminLayout />}>
        {adminRoutes.map((r) =>
          r.path === "" ? (
            <Route key="index" index element={<r.element />} />
          ) : (
            <Route key={r.path} path={r.path} element={<r.element />} />
          )
        )}
        <Route path="*" element={<Navigate to="/admin" replace />} />
      </Route>
    </Routes>
  );
}
