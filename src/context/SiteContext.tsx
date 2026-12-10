import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import type { SitePayload } from "@/lib/types";
import { applyFaviconColor } from "@/lib/favicon";

// ─── Site context — public payload (portfolio + admin dono) ───
// 15s polling: admin save kare to site pe live update ho jaye.

interface SiteContextValue {
  payload: SitePayload | null;
  loading: boolean;
  error: boolean;
  reload: () => Promise<void>;
}

const SiteContext = createContext<SiteContextValue | null>(null);

export function useSite(): SiteContextValue {
  const ctx = useContext(SiteContext);
  if (!ctx) throw new Error("useSite must be used inside SiteProvider");
  return ctx;
}

export function SiteProvider({ children }: { children: React.ReactNode }) {
  const location = useLocation();
  const [payload, setPayload] = useState<SitePayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const lastUpd = useRef<string | null>(null);

  const fetchPayload = useCallback(async () => {
    try {
      const res = await fetch("/api/config", { cache: "no-store" });
      if (res.ok) {
        const j: SitePayload = await res.json();
        setPayload(j);
        setError(false);
        lastUpd.current = j.updatedAt ?? null;
      } else setError(true);
    } catch {
      setError(true);
    }
    setLoading(false);
  }, []);

  // initial load + 15s live polling + visibility refresh
  useEffect(() => {
    fetchPayload();
    const iv = setInterval(async () => {
      try {
        const res = await fetch("/api/config", { cache: "no-store" });
        if (!res.ok) return;
        const j: SitePayload = await res.json();
        if (j.updatedAt && j.updatedAt !== lastUpd.current) {
          lastUpd.current = j.updatedAt;
          setPayload(j);
        }
      } catch {
        /* ignore */
      }
    }, 15000);
    const onVis = () => {
      if (document.visibilityState === "visible") fetchPayload();
    };
    document.addEventListener("visibilitychange", onVis);
    return () => {
      clearInterval(iv);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [fetchPayload]);

  // SEO title — admin se change ho to turant
  useEffect(() => {
    if (payload?.config?.seo?.title) {
      document.title = payload.config.seo.title;
    }
  }, [payload?.config?.seo?.title]);

  useEffect(() => {
    const theme = payload?.config?.theme;
    const admin = (theme as (typeof theme & { adminAppearance?: { faviconColor?: string; primary?: string } }) | undefined)?.adminAppearance;
    const color = location.pathname.startsWith("/admin")
      ? admin?.faviconColor || admin?.primary
      : theme?.faviconColor || theme?.acc;
    applyFaviconColor(color);
  }, [location.pathname, payload?.config?.theme?.faviconColor, payload?.config?.theme?.acc, payload?.config?.theme]);

  const reload = useCallback(async () => {
    await fetchPayload();
  }, [fetchPayload]);

  return (
    <SiteContext.Provider value={{ payload, loading, error, reload }}>
      {children}
    </SiteContext.Provider>
  );
}
