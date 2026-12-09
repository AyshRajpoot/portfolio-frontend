
import { createContext, useCallback, useContext, useEffect, useState } from "react";
import type { SitePayload } from "@/lib/types";
import { AdminPageSkeleton } from "@/components/ui/skeletons";
import { clearAdminToken } from "@/lib/adminApi";

interface AdminContextValue {
  payload: SitePayload | null;
  reload: () => Promise<void>;
  logout: () => Promise<void>;
}

const AdminContext = createContext<AdminContextValue | null>(null);

/** Admin routes ke andar shared data + actions (layout se provide hota hai). */
export function useAdmin(): AdminContextValue {
  const ctx = useContext(AdminContext);
  if (!ctx) throw new Error("useAdmin must be used inside admin routes");
  return ctx;
}

export function AdminProvider({ children }: { children: React.ReactNode }) {
  const [payload, setPayload] = useState<SitePayload | null>(null);

  const reload = useCallback(async () => {
    try {
      const res = await fetch("/api/config", { cache: "no-store" });
      if (res.ok) setPayload(await res.json());
    } catch {
      /* network fail — purana data rehne dein */
    }
  }, []);

  useEffect(() => {
    reload();
  }, [reload]);

  const logout = useCallback(async () => {
    try {
      await fetch("/api/admin/logout", {
        method: "POST",
        credentials: "include",
        cache: "no-store",
      });
    } finally {
      clearAdminToken();
      // Full reload — server-side gate will show the login page again.
      window.location.replace("/admin");
    }
  }, []);

  return (
    <AdminContext.Provider value={{ payload, reload, logout }}>
      {children}
    </AdminContext.Provider>
  );
}

/** Route pages ka shared loading state. */
export function PageLoading() {
  return <AdminPageSkeleton />;
}
