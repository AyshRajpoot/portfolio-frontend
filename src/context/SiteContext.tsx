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
const SITE_CACHE_KEY = "pf-site-payload-cache";

function readCachedPayload(): SitePayload | null {
  if (typeof window === "undefined") return null;
  try {
    const cached = window.localStorage.getItem(SITE_CACHE_KEY)
      || window.sessionStorage.getItem(SITE_CACHE_KEY);
    const parsed = cached ? JSON.parse(cached) as SitePayload : null;
    return parsed?.config?.theme ? parsed : null;
  } catch {
    return null;
  }
}

export function useSite(): SiteContextValue {
  const ctx = useContext(SiteContext);
  if (!ctx) throw new Error("useSite must be used inside SiteProvider");
  return ctx;
}

export function SiteProvider({ children }: { children: React.ReactNode }) {
  const location = useLocation();
  const [payload, setPayload] = useState<SitePayload | null>(() => readCachedPayload());
  const [loading, setLoading] = useState(() => !readCachedPayload());
  const [error, setError] = useState(false);
  const lastSkills = useRef(JSON.stringify(payload?.skills));
  const lastUpd = useRef<string | null>(null);

  const fetchPayload = useCallback(async () => {
    try {
      const res = await fetch("/api/config", { cache: "no-store", signal: AbortSignal.timeout(8000) });
      if (res.ok) {
        const j: SitePayload = await res.json();
        lastSkills.current = JSON.stringify(j.skills);
        setPayload(j);
        try {
          window.localStorage.setItem(SITE_CACHE_KEY, JSON.stringify(j));
        } catch {
          try { window.sessionStorage.setItem(SITE_CACHE_KEY, JSON.stringify(j)); } catch { /* live data still works */ }
        }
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
        const res = await fetch("/api/config", { cache: "no-store", signal: AbortSignal.timeout(8000) });
        if (!res.ok) return;
        const j: SitePayload = await res.json();
        if (j.updatedAt !== lastUpd.current || JSON.stringify(j.skills) !== lastSkills.current) {
          lastUpd.current = j.updatedAt;
          lastSkills.current = JSON.stringify(j.skills);
          setPayload(j);
          try {
            window.localStorage.setItem(SITE_CACHE_KEY, JSON.stringify(j));
          } catch {
            try { window.sessionStorage.setItem(SITE_CACHE_KEY, JSON.stringify(j)); } catch { /* ignore cache failures */ }
          }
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

  // Apply SEO metadata — admin se change ho to turant.
  useEffect(() => {
    const seo = payload?.config?.seo;
    if (!seo) return;
    if (seo.title) document.title = seo.title;
    const setMeta = (name: string, content?: string, property = false) => {
      if (!content) return;
      const selector = property ? `meta[property="${name}"]` : `meta[name="${name}"]`;
      let tag = document.head.querySelector<HTMLMetaElement>(selector);
      if (!tag) {
        tag = document.createElement("meta");
        tag.setAttribute(property ? "property" : "name", name);
        document.head.appendChild(tag);
      }
      tag.content = content;
    };
    setMeta("description", seo.description);
    setMeta("robots", seo.robots || "index,follow");
    setMeta("og:title", seo.title, true);
    setMeta("og:description", seo.description, true);
    setMeta("og:image", seo.ogImage, true);
    if (seo.canonicalUrl) {
      let link = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
      if (!link) { link = document.createElement("link"); link.rel = "canonical"; document.head.appendChild(link); }
      link.href = seo.canonicalUrl;
    }
    const hero = payload.config.hero;
    const jsonLdId = "portfolio-person-jsonld";
    let jsonLd = document.querySelector<HTMLScriptElement>("script#" + jsonLdId);
    if (!jsonLd) {
      jsonLd = document.createElement("script");
      jsonLd.id = jsonLdId;
      jsonLd.type = "application/ld+json";
      document.head.appendChild(jsonLd);
    }
    jsonLd.textContent = JSON.stringify({
      "@context": "https://schema.org",
      "@type": "Person",
      name: hero.name,
      jobTitle: Array.isArray(hero.roles) ? hero.roles[0] : undefined,
      description: seo.description,
      url: seo.canonicalUrl || window.location.origin,
      image: seo.ogImage || hero.photoUrl || undefined,
    });
  }, [payload?.config?.seo, payload?.config?.hero]);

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
