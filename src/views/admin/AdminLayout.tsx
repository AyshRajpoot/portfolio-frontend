import { useColorMode } from "@/hooks/useColorMode";
import { useCallback, useEffect, useRef, useState } from "react";
import { Link, Outlet, useLocation, useNavigate } from "react-router-dom";
import { AdminProvider, useAdmin } from "@/components/admin/context";
import { AdminPageSkeleton } from "@/components/ui/skeletons";
import { useSite } from "@/context/SiteContext";
import { getAdminTokens, applyTokensToDom, persistTokens, getShellTokens } from "@/lib/adminTheme";
import {
  adminFetch, clearAdminToken, setAdminToken, ADMIN_UNAUTHORIZED_EVENT,
  ADMIN_OPERATION_START_EVENT, ADMIN_OPERATION_END_EVENT,
} from "@/lib/adminApi";
import { useToast } from "@/hooks/use-toast";
import type { SitePayload } from "@/lib/types";
import {
  LayoutDashboard, Palette, Menu as MenuIcon, Home, FolderKanban, Wrench,
  User, Contact, PanelBottom, KeyRound, LogOut, ExternalLink,
  MonitorSmartphone, Loader2, RotateCw, FileText, Inbox, Mail, BarChart3, HardDrive, Search,
  Search as SearchIcon, Eye, EyeOff, Sun, Moon,
} from "lucide-react";

// ─── Navigation config — structure/order/routes SAME, koi per-item color NAHI ───

interface NavItem {
  href: string;
  label: string;
  short: string;
  icon: React.ComponentType<{ className?: string }>;
}

const NAV_ITEMS: NavItem[] = [
  { href: "/admin", label: "Dashboard", short: "Home", icon: LayoutDashboard },
  { href: "/admin/settings", label: "Appearance", short: "Appearance", icon: Palette },
  { href: "/admin/seo", label: "SEO", short: "SEO", icon: Search },
  { href: "/admin/navbar", label: "Navbar", short: "Navbar", icon: MenuIcon },
  { href: "/admin/hero", label: "Hero Section", short: "Hero", icon: Home },
  { href: "/admin/about", label: "About", short: "About", icon: User },
  { href: "/admin/skills", label: "Skills", short: "Skills", icon: Wrench },
  { href: "/admin/projects", label: "Projects", short: "Projects", icon: FolderKanban },
  { href: "/admin/contact", label: "Contact", short: "Contact", icon: Contact },
  { href: "/admin/footer", label: "Footer", short: "Footer", icon: PanelBottom },
  { href: "/admin/cv", label: "CV Builder", short: "CV", icon: FileText },
  { href: "/admin/messages", label: "Contact Messages", short: "Inbox", icon: Inbox },
  { href: "/admin/analytics", label: "Visitor Analytics", short: "Analytics", icon: BarChart3 },
  { href: "/admin/backup", label: "Backup & Restore", short: "Backup", icon: HardDrive },
  { href: "/admin/mail", label: "Email & Integrations", short: "Email", icon: Mail },
  { href: "/admin/password", label: "Password", short: "Pass", icon: KeyRound },
];

// Extra words so the top-bar search finds a section even when the user types
// a synonym instead of the exact nav label.
const SEARCH_ALIASES: Record<string, string> = {
  "/admin": "home dashboard overview",
  "/admin/settings": "appearance theme colors fonts design theme colors",
  "/admin/seo": "seo search engine meta title description canonical robots social sharing",
  "/admin/navbar": "menu navigation links",
  "/admin/hero": "home banner profile image roles stats",
  "/admin/about": "bio paragraphs",
  "/admin/skills": "skill categories tech",
  "/admin/projects": "work portfolio showcase",
  "/admin/contact": "contact info email address",
  "/admin/footer": "social links bottom",
  "/admin/cv": "resume cv builder",
  "/admin/messages": "inbox messages contact form submissions",
  "/admin/analytics": "visitors traffic stats analytics location device pages time",
  "/admin/backup": "backup restore export import safety data",
  "/admin/mail": "email smtp integrations mail",
  "/admin/password": "security change password",
};

function applyAdminTheme(payload: SitePayload, light: boolean) {
  const theme = payload.config.theme;
  const custom = (theme as typeof theme & { adminAppearance?: Record<string, string | number> }).adminAppearance ?? {};
  const surfaces: Record<string,string> = light ? {
    background:"#f5f7fb", surface:"#ffffff", header:"#ffffff", sidebar:"#f0f4fa",
    text:"#1e293b", heading:"#0f172a", mutedText:"#475569", border:"#d6deea",
    link:String(custom.primary ?? "#2563eb"), success:"#047857", warning:"#a16207", error:"#be123c",
  } : {};
  const color = (key: string, fallback: string) => String(surfaces[key] ?? custom[key] ?? fallback);
  const tokens = getAdminTokens(String(custom.primary ?? "#2563eb"), "light");
  applyTokensToDom(tokens);
  persistTokens(tokens);

  const root = document.documentElement.style;
  root.setProperty("--background", color("background", "#070d1b"));
  root.setProperty("--foreground", color("text", "#f8fafc"));
  root.setProperty("--card", color("surface", "#101a2f"));
  root.setProperty("--card-foreground", color("text", "#f8fafc"));
  root.setProperty("--popover", color("surface", "#101a2f"));
  root.setProperty("--popover-foreground", color("text", "#f8fafc"));
  root.setProperty("--muted", color("sidebar", "#0b1427"));
  root.setProperty("--muted-foreground", color("mutedText", "#94a3b8"));
  root.setProperty("--accent", color("surface", "#101a2f"));
  root.setProperty("--accent-foreground", color("text", "#f8fafc"));
  root.setProperty("--border", color("border", "#263653"));
  root.setProperty("--input", color("border", "#263653"));
  const primary = color("primary", "#2563eb");
  root.setProperty("--admin-primary", primary);
  root.setProperty("--admin-accent-2", tokens.accentDark);
  root.setProperty("--sb-accent", primary);
  root.setProperty("--primary", primary);
  const onPrimary = getShellTokens([primary]).fg;
  root.setProperty("--primary-foreground", onPrimary);
  root.setProperty("--admin-on-primary", onPrimary);
  root.setProperty("--ring", primary);
  root.setProperty("--admin-header", color("header", "#0d1b3b"));
  root.setProperty("--admin-sidebar", color("sidebar", "#0b1427"));
  const shell = getShellTokens([
    color("header", "#0d1b3b"),
    color("sidebar", "#0b1427"),
  ]);
  root.setProperty("--admin-accent-fg", shell.fg);
  root.setProperty("--admin-fg-muted", shell.fgMuted);
  root.setProperty("--admin-fg-soft", shell.fgSoft);
  root.setProperty("--admin-hover", shell.hover);
  root.setProperty("--admin-active", shell.active);
  root.setProperty("--admin-badge", shell.badge);
  root.setProperty("--admin-surface", color("surface", "#101a2f"));
  root.setProperty("--admin-radius", `${Number(custom.radius ?? 16)}px`);
  root.setProperty("--admin-sidebar-width", `${Number(custom.sidebarWidth ?? 228)}px`);
  root.setProperty("--admin-header-height", `${Number(custom.headerHeight ?? 80)}px`);
  root.setProperty("--admin-font-body", `'${String(custom.bodyFont ?? theme.fontBody ?? "Inter")}'`);
  root.setProperty("--admin-font-heading", `'${String(custom.headingFont ?? theme.fontHeading ?? "Sora")}'`);
  root.setProperty("--admin-font-size", `${Number(custom.fontSize ?? 15)}px`);
  root.setProperty("--admin-font-weight", String(Number(custom.fontWeight ?? 500)));
  root.setProperty("--admin-line-height", String(Number(custom.lineHeight ?? 1.5)));
  root.setProperty("--admin-card-spacing", `${Number(custom.cardSpacing ?? 16)}px`);
  root.setProperty("--admin-component-spacing", `${Number(custom.componentSpacing ?? 24)}px`);
  root.setProperty("--admin-content-width", `${Number(custom.contentWidth ?? 1320)}px`);
  root.setProperty("--admin-heading", color("heading", "#ffffff"));
  root.setProperty("--admin-link", color("link", "#60a5fa"));
  root.setProperty("--admin-success", color("success", "#22c55e"));
  root.setProperty("--admin-warning", color("warning", "#f59e0b"));
  root.setProperty("--admin-error", color("error", "#ef4444"));
}

// ─── Shell ───

function AdminModeButton({ mode }: { mode: ReturnType<typeof useColorMode> }) {
  return (
    <button type="button" onClick={mode.toggle} aria-label={mode.label}
      className="inline-flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full border border-current p-0 text-sm font-semibold"
      style={{ color: "var(--foreground)", background: "var(--card)" }}>
      {mode.light ? <Moon size={21}/> : <Sun size={21}/>}

    </button>
  );
}

export default function AdminLayout() {
  const mode = useColorMode("admin");
  const [authed, setAuthed] = useState<boolean | null>(null);
  const { payload: sitePayload } = useSite();

  // Apply the selected admin appearance before the login form is shown too.
  // Previously this ran only inside PanelShell, so unauthenticated screens
  // fell back to the global light theme.
  useEffect(() => {
    if (!authed && sitePayload?.config?.theme) applyAdminTheme(sitePayload, mode.light);
  }, [sitePayload?.config?.theme, authed, mode.light]);

  // Admin pages are private: keep them out of search engines and tab history.
  useEffect(() => {
    const previousTitle = document.title;
    document.title = "Admin — Ayesha Portfolio";
    let meta = document.querySelector('meta[name="robots"]');
    let created = false;
    const previousRobots = meta?.getAttribute("content") ?? null;
    if (!meta) {
      meta = document.createElement("meta");
      meta.setAttribute("name", "robots");
      document.head.appendChild(meta);
      created = true;
    }
    meta.setAttribute("content", "noindex, nofollow, noarchive");
    return () => {
      document.title = previousTitle;
      if (created) meta?.remove();
      else if (meta && previousRobots !== null) meta.setAttribute("content", previousRobots);
    };
  }, []);

  useEffect(() => {
    (async () => {
      try {
        const r = await adminFetch("/api/admin/session", { cache: "no-store" });
        const j = await r.json();
        setAuthed(!!j.authenticated);
        if (!j.authenticated) clearAdminToken();
      } catch {
        setAuthed(false);
      }
    })();
  }, []);

  // Any admin API call that returns 401 drops us back to the login screen.
  useEffect(() => {
    const onUnauthorized = () => setAuthed(false);
    window.addEventListener(ADMIN_UNAUTHORIZED_EVENT, onUnauthorized);
    return () => window.removeEventListener(ADMIN_UNAUTHORIZED_EVENT, onUnauthorized);
  }, []);

  // Do not render the login fields while the existing session is being checked.
  // This prevents a visible login-form flash on every refresh.
  if (authed === null) return <AdminAuthLoading />;

  if (!authed) return <>
    <div className="fixed right-4 top-4 z-50"><AdminModeButton mode={mode}/></div>
    <LoginForm onOk={() => setAuthed(true)} />
  </>;

  return (
    <AdminProvider>
      <PanelShell mode={mode} />
    </AdminProvider>
  );
}

// ─── LOGIN ───

function AdminAuthLoading() {
  return (
    <div className="admin-root admin-login-shell flex min-h-screen items-center justify-center p-4" aria-label="Checking admin session">
      <div className="flex items-center gap-3 text-sm text-muted-foreground">
        <Loader2 className="h-5 w-5 animate-spin" />
        Checking session...
      </div>
    </div>
  );
}

function LoginForm({ onOk }: { onOk: () => void }) {
  const { toast } = useToast();
  const [email, setEmail] = useState("");
  const [pw, setPw] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [cooldownUntil, setCooldownUntil] = useState(0);
  const [cooldownSeconds, setCooldownSeconds] = useState(0);
  const [challenge, setChallenge] = useState("");
  const [otp, setOtp] = useState("");

  useEffect(() => {
    const tick = () => {
      const remaining = Math.max(0, Math.ceil((cooldownUntil - Date.now()) / 1000));
      setCooldownSeconds(remaining);
      if (!remaining) setCooldownUntil(0);
    };
    tick();
    if (!cooldownUntil) return;
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, [cooldownUntil]);

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (cooldownSeconds > 0 || busy) return;
    const form = e.currentTarget;
    const formEmail = String(new FormData(form).get("email") || email).trim();
    const formPassword = String(new FormData(form).get("password") || pw);
    setEmail(formEmail);
    setPw(formPassword);
    if (!formEmail || !formPassword) {
      setError("Email and password are required.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: formEmail, password: formPassword }),
      });
      const j = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (res.status === 429) {
          const retry = Number(j.retry || res.headers.get("Retry-After") || 300);
          setCooldownUntil(Date.now() + retry * 1000);
          setError(j.error || "Too many incorrect attempts.");
        } else {
          const remaining = Number.isFinite(Number(j.remaining)) ? Number(j.remaining) : null;
          setError(
            remaining !== null
              ? `${j.error || "Incorrect email or password"} — ${remaining} attempts remaining.`
              : (j.error || "Login failed")
          );
        }
        setBusy(false);
        return;
      }
      if (j.twoFactorRequired) {
        setChallenge(j.challengeToken || "");
        setBusy(false);
        return;
      }
      // Keep the bearer token for admin API calls. The httpOnly cookie set by
      // the server remains the primary session.
      setAdminToken(j.token);
      toast({ title: "Welcome back!" });
      onOk();
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      setError(message);
      toast({ title: "Login failed", description: message, variant: "destructive" });
    }
    setBusy(false);
  };

  const verifyCode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy || !challenge || !/^\d{6}$/.test(otp.replace(/\s/g, ""))) {
      setError("Enter the 6-digit authenticator code.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/admin/login/2fa", {
        method: "POST", credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ challengeToken: challenge, code: otp.replace(/\s/g, "") }),
      });
      const j = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(j.error || "Verification failed");
      setAdminToken(j.token);
      toast({ title: "Welcome back!" });
      onOk();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
    setBusy(false);
  };

  if (challenge) {
    return (
      <div className="admin-root admin-login-shell flex min-h-screen items-center justify-center p-4">
        <form onSubmit={verifyCode} className="admin-login-card w-full max-w-sm space-y-4 rounded-2xl border p-6 shadow-lg sm:p-8">
          <div className="text-center">
            <span className="admin-login-icon mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-xl"><KeyRound className="h-6 w-6" /></span>
            <h1 className="text-lg font-semibold">Authenticator verification</h1>
            <p className="text-sm text-muted-foreground">Enter the 6-digit code from your authenticator app.</p>
          </div>
          <input autoFocus inputMode="numeric" pattern="[0-9]*" maxLength={6} value={otp} onChange={(e) => { setOtp(e.target.value.replace(/\D/g, "")); setError(""); }} placeholder="000000" className="admin-login-input flex h-11 w-full rounded-md border px-3 text-center text-lg tracking-[.4em] shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring" />
          {error && <div role="alert" className="admin-login-message text-xs">{error}</div>}
          <button type="submit" disabled={busy} className="admin-login-submit inline-flex h-11 w-full items-center justify-center rounded-md text-sm font-medium shadow-sm transition hover:opacity-90 disabled:opacity-60">{busy ? "Verifying..." : "Verify and sign in"}</button>
          <button type="button" onClick={() => { setChallenge(""); setOtp(""); setError(""); }} className="admin-login-back block w-full text-center text-xs hover:underline">Use password again</button>
        </form>
      </div>
    );
  }

  return (
    <div className="admin-root admin-login-shell flex min-h-screen items-center justify-center p-4">
      <form
        onSubmit={submit}
        className="admin-login-card w-full max-w-sm space-y-4 rounded-2xl border p-6 shadow-lg sm:p-8"
      >
        <div className="text-center">
          <span className="admin-login-icon mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-xl">
            <KeyRound className="h-6 w-6" />
          </span>
          <h1 className="text-lg font-semibold">Portfolio Admin</h1>
          <p className="text-sm text-muted-foreground">Enter your password</p>
        </div>
        <label htmlFor="admin-email" className="sr-only">Admin email</label>
        <input
          id="admin-email"
          name="email"
          type="email"
          value={email}
          onChange={(e) => { setEmail(e.target.value); setError(""); }}
          placeholder="Email address"
          autoFocus
          autoComplete="username"
          autoCapitalize="off"
          spellCheck={false}
          aria-invalid={!!error}
           className="admin-login-input flex h-11 w-full rounded-md border px-3 py-2 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        />
        <label htmlFor="admin-password" className="sr-only">Admin password</label>
        <div className="relative">
          <input
            id="admin-password"
            name="password"
            type={showPw ? "text" : "password"}
            value={pw}
            onChange={(e) => { setPw(e.target.value); setError(""); }}
            placeholder="Password"
            autoComplete="current-password"
            autoCapitalize="off"
            spellCheck={false}
            aria-invalid={!!error}
            aria-describedby={error ? "admin-login-error" : undefined}
             className="admin-login-input flex h-11 w-full rounded-md border py-2 pl-3 pr-11 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
          <button
            type="button"
            onClick={() => setShowPw((v) => !v)}
            aria-label={showPw ? "Hide password" : "Show password"}
            aria-pressed={showPw}
             className="admin-login-eye absolute right-1 top-1/2 inline-flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-md transition"
          >
            {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        </div>
        {error && (
           <div id="admin-login-error" role="alert" className={`admin-login-message text-xs leading-relaxed ${cooldownSeconds ? "is-locked" : ""}`}>
             <span>{error}</span>
             {cooldownSeconds > 0 && (
               <strong className="admin-login-countdown">
                 {Math.floor(cooldownSeconds / 60)}:{String(cooldownSeconds % 60).padStart(2, "0")}
               </strong>
             )}
           </div>
         )}
        <button
          type="submit"
           disabled={busy || cooldownSeconds > 0}
           className="admin-login-submit inline-flex h-11 w-full items-center justify-center rounded-md text-sm font-medium shadow-sm transition hover:opacity-90 disabled:opacity-60"
        >
           {cooldownSeconds > 0
             ? `Blocked · ${Math.floor(cooldownSeconds / 60)}:${String(cooldownSeconds % 60).padStart(2, "0")}`
             : busy ? "Checking..." : "Login"}
        </button>
         <Link to="/" className="admin-login-back block text-center text-xs hover:underline">
          &larr; Back to portfolio
        </Link>
      </form>
    </div>
  );
}

// ─── PANEL SHELL (themed top bar + sidebar + preview) ───

function PanelShell({ mode }: { mode: ReturnType<typeof useColorMode> }) {
  const location = useLocation();
  const navigate = useNavigate();
  const pathname = location.pathname;
  const { payload, logout } = useAdmin();
  const [preview, setPreview] = useState(false);
  const [mobileNav, setMobileNav] = useState(false);
  const [pvKey, setPvKey] = useState(0);
  const [unread, setUnread] = useState(0);
  const [search, setSearch] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const lastUpd = useRef<string | null>(null);
  const seenOnce = useRef(false);

  const searchResults = search.trim()
    ? NAV_ITEMS.filter((item) => {
        const q = search.trim().toLowerCase();
        const haystack = `${item.label} ${item.short} ${SEARCH_ALIASES[item.href] || ""}`.toLowerCase();
        return haystack.includes(q);
      })
    : [];

  const goToResult = (href: string) => {
    navigate(href);
    setSearch("");
    setSearchOpen(false);
  };

  // SINGLE SOURCE OF TRUTH: config.theme.acc (sidebar Theme Colors picker)
  // → poora admin frame (top bar + sidebar + primary buttons) isi se colored
  useEffect(() => {
    const acc = payload?.config?.theme?.acc;
    if (!acc) return;
    applyAdminTheme(payload, mode.light);
    const root = document.documentElement.style;
    const custom = (payload.config.theme as typeof payload.config.theme & { adminAppearance?: Record<string, string | number> }).adminAppearance ?? {};
    const theme = payload.config.theme;
    const headingFont = String(custom.headingFont ?? theme.fontHeading ?? "Sora");
    const bodyFont = String(custom.bodyFont ?? theme.fontBody ?? "Inter");
    let fontLink = document.getElementById("admin-google-fonts") as HTMLLinkElement | null;
    if (!fontLink) { fontLink = document.createElement("link"); fontLink.id = "admin-google-fonts"; fontLink.rel = "stylesheet"; document.head.appendChild(fontLink); }
    fontLink.href = `https://fonts.googleapis.com/css2?family=${encodeURIComponent(headingFont).replace(/%20/g, "+")}:wght@400;500;600;700&family=${encodeURIComponent(bodyFont).replace(/%20/g, "+")}:wght@400;500;600;700&display=swap`;
  }, [payload?.config?.theme, mode.light]);

  // inbox unread count — 30s polling
  useEffect(() => {
    let alive = true;
    const check = async () => {
      try {
        const r = await fetch("/api/admin/messages", { cache: "no-store" });
        if (r.ok) {
          const j = await r.json();
          if (alive) setUnread(j.unread ?? 0);
        }
      } catch { /* ignore */ }
    };
    check();
    const t = setInterval(check, 30000);
    return () => {
      alive = false;
      clearInterval(t);
    };
  }, [pathname]);

  // preview auto-refresh: /api/config updatedAt poll — badla to iframe reload
  useEffect(() => {
    if (!preview) {
      seenOnce.current = false;
      return;
    }
    let stop = false;
    const tick = async () => {
      try {
        const r = await fetch("/api/config", { cache: "no-store" });
        const j: Partial<SitePayload> = await r.json();
        if (stop) return;
        if (seenOnce.current && lastUpd.current && j.updatedAt && j.updatedAt !== lastUpd.current) {
          setPvKey((k) => k + 1);
        }
        lastUpd.current = j.updatedAt ?? null;
        seenOnce.current = true;
      } catch {
        /* ignore */
      }
    };
    tick();
    const t = setInterval(tick, 4000);
    return () => {
      stop = true;
      clearInterval(t);
    };
  }, [preview]);

  const isActive = useCallback(
    (href: string) => {
      // Trailing slash (`/admin/` vs `/admin`) must not break the active state.
      const current = pathname.replace(/\/+$/, "") || "/";
      const target = href.replace(/\/+$/, "") || "/";
      if (target === "/admin") return current === "/admin";
      return current === target || current.startsWith(`${target}/`);
    },
    [pathname]
  );

  useEffect(() => {
    setMobileNav(false);
    setSearch("");
    setSearchOpen(false);
  }, [pathname]);

  return (
    <div className={"admin-root flex min-h-screen flex-col bg-background text-foreground" + (payload ? "" : " admin-loading")} style={{ backgroundColor: payload ? undefined : "#070d1b" }}>
      <AdminOperationOverlay />
      {/* ── TOP BAR — theme colored (solid accent, sidebar gradient ka start color) ── */}
      <header className="admin-topbar sticky top-0 z-40 flex items-center justify-between px-3 py-3 sm:px-5">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setMobileNav(true)}
            aria-label="Open admin navigation"
            className="admin-iconbtn inline-flex h-9 w-9 items-center justify-center rounded-lg transition md:hidden"
          >
            <MenuIcon className="h-5 w-5" />
          </button>
          <span className="admin-logo-mark hidden sm:inline-flex">A</span>
          <div>
            <p className="max-w-[62vw] truncate text-sm font-semibold leading-tight sm:max-w-none sm:text-[15px]">Ayesha</p>
          </div>
        </div>
        <div className="relative hidden min-w-0 w-[clamp(220px,38vw,560px)] mx-3 shrink md:block">
          <div className="admin-search flex items-center gap-2 rounded-xl px-3 py-2">
            <SearchIcon className="h-4 w-4 opacity-60" />
            <input
              value={search}
              onChange={(e) => { setSearch(e.target.value); setSearchOpen(true); }}
              onFocus={() => setSearchOpen(true)}
              onBlur={() => window.setTimeout(() => setSearchOpen(false), 140)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && searchResults.length) goToResult(searchResults[0].href);
                if (e.key === "Escape") { setSearchOpen(false); setSearch(""); }
              }}
              className="w-full bg-transparent text-sm outline-none placeholder:opacity-60"
              placeholder="Search settings..."
              aria-label="Search admin settings"
              autoComplete="off"
            />
          </div>
          {searchOpen && search.trim() && (
            <div className="absolute left-0 right-0 top-[calc(100%+6px)] z-50 overflow-hidden rounded-xl border bg-popover text-popover-foreground shadow-xl">
              {searchResults.length ? (
                searchResults.map((item) => (
                  <button
                    key={item.href}
                    type="button"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => goToResult(item.href)}
                    className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm transition hover:bg-accent"
                  >
                    <item.icon className="h-4 w-4 shrink-0 opacity-60" />
                    <span className="truncate">{item.label}</span>
                  </button>
                ))
              ) : (
                <p className="px-3 py-2 text-sm text-muted-foreground">
                  No settings found for &ldquo;{search}&rdquo;
                </p>
              )}
            </div>
          )}
        </div>
        <div className="flex items-center gap-2">
          <AdminModeButton mode={mode}/>
          <button
            type="button"
            onClick={() => setPreview((v) => !v)}
            className="admin-btn-outline hidden items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm transition sm:inline-flex"
          >
            <MonitorSmartphone className="h-4 w-4" /> {preview ? "Preview Hide" : "Preview"}
          </button>
          <Link
            to="/"
            target="_blank"
            className="admin-btn-outline inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm transition"
          >
            <ExternalLink className="h-4 w-4" /> <span className="hidden sm:inline">View Site</span>
          </Link>
          <button
            type="button"
            onClick={logout}
            aria-label="Signout"
            className="admin-btn-outline inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-sm transition"
          >
            <LogOut className="h-4 w-4" /> <span className="hidden sm:inline">Signout</span>
          </button>
        </div>
      </header>

      <div className="flex flex-1">
        {/* ── SIDEBAR — ek solid theme-colored panel, plain items ── */}
        <aside className="admin-sidebar admin-sidebar-desktop adm-scroll hidden shrink-0 md:flex md:flex-col" style={{ width: "var(--admin-sidebar-width)" }}>
          <nav className="adm-scroll min-h-0 flex-1 space-y-0.5 overflow-y-auto p-3">
            {NAV_ITEMS.map((item) => {
              const active = isActive(item.href);
              const showBadge = item.href === "/admin/messages" && unread > 0;
              return (
                <Link
                  key={item.href}
                  to={item.href}
                  className={"adm-item" + (active ? " active" : "")}
                >
                  <item.icon className="h-4 w-4 shrink-0" />
                  <span className="flex-1 truncate">{item.label}</span>
                  {showBadge && (
                    <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-[var(--admin-primary)] px-1.5 text-[10px] font-bold text-[var(--admin-on-primary)]">
                      {unread}
                    </span>
                  )}
                </Link>
              );
            })}
          </nav>

        </aside>

        {/* mobile navigation drawer — full labels, grouped and easy to scan */}
        {mobileNav && (
          <>
            <button type="button" aria-label="Close navigation" onClick={() => setMobileNav(false)} className="fixed inset-0 z-40 bg-slate-950/45 md:hidden" />
            <aside className="admin-sidebar adm-scroll fixed inset-y-0 left-0 z-50 flex w-[min(86vw,320px)] flex-col overflow-y-auto p-3 pt-4 shadow-2xl md:hidden">
              <div className="mb-5 flex items-center justify-between px-2">
                <div>
                  <p className="text-sm font-semibold">Manage portfolio</p>
                  <p className="admin-muted text-[11px]">All sections in one place</p>
                </div>
                <button type="button" aria-label="Close navigation" onClick={() => setMobileNav(false)} className="admin-iconbtn rounded-lg p-2 text-lg">×</button>
              </div>
              <div className="space-y-0.5">
                {NAV_ITEMS.map((item) => {
                  const active = isActive(item.href);
                  return <Link key={item.href} to={item.href} className={"adm-item" + (active ? " active" : "")}>
                    <item.icon className="h-4 w-4 shrink-0" /><span className="flex-1">{item.label}</span>
                    {item.href === "/admin/messages" && unread > 0 && <span className="rounded-full bg-[var(--admin-primary)] px-2 py-0.5 text-[10px] font-bold text-[var(--admin-on-primary)]">{unread}</span>}
                  </Link>;
                })}
              </div>

            </aside>
          </>
        )}

        {/* content + preview */}
        <main className="admin-content min-w-0 flex-1 pb-8">
          <div className={preview ? "grid xl:grid-cols-[minmax(0,1fr)_560px]" : ""}>
            <div className="admin-page-canvas min-w-0 p-4 md:p-6">
              <Outlet />
            </div>
            {preview && (
              <div className="hidden border-l xl:block">
                <div className="sticky top-[57px] p-2">
                  <div className="mb-2 flex items-center justify-between px-1">
                    <span />
                    <button
                      type="button"
                      aria-label="Preview refresh"
                      onClick={() => setPvKey((k) => k + 1)}
                      className="inline-flex h-6 w-6 items-center justify-center rounded-md text-muted-foreground hover:bg-accent"
                    >
                      <RotateCw className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <iframe
                    key={pvKey}
                    src="/"
                    title="Portfolio preview"
                    className="h-[calc(100vh-110px)] w-full rounded-lg border bg-black"
                  />
                </div>
              </div>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}

function AdminOperationOverlay() {
  const [pending, setPending] = useState(0);
  const [message, setMessage] = useState("Processing...");

  useEffect(() => {
    const start = (event: Event) => {
      const detail = (event as CustomEvent<{ operation?: string }>).detail;
      setMessage(detail?.operation || "Processing...");
      setPending((count) => count + 1);
    };
    const end = () => setPending((count) => Math.max(0, count - 1));
    window.addEventListener(ADMIN_OPERATION_START_EVENT, start);
    window.addEventListener(ADMIN_OPERATION_END_EVENT, end);
    return () => {
      window.removeEventListener(ADMIN_OPERATION_START_EVENT, start);
      window.removeEventListener(ADMIN_OPERATION_END_EVENT, end);
    };
  }, []);

  if (!pending) return null;
  return (
    <div className="admin-operation-overlay" role="status" aria-live="polite" aria-label={message}>
      <div className="admin-operation-loader">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
        <span>{message}</span>
      </div>
    </div>
  );
}
