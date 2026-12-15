 

import { useEffect, useMemo, useRef, useState, useCallback } from "react";
import type { SitePayload, SlideImage, ChipWithAlts, ThemeConfig } from "@/lib/types";

// ─── helpers ───

function renderBold(text: string): React.ReactNode[] {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((p, i) =>
    p.startsWith("**") && p.endsWith("**") ? <b key={i}>{p.slice(2, -2)}</b> : p
  );
}

const PROJECT_DESCRIPTIONS: Record<string, string> = {
  "Petronas — Malaysia Bid Round (MBR 2026)": "**PETRONAS MBR 2026** is a bidding platform with interactive maps, exploration opportunities and rich media content. It connects live APIs with a clear, responsive interface so users can explore opportunities and project information quickly.",
  "CAB — Marketing Website": "A responsive marketing and e-commerce website for custom buttons and trade-show giveaways. It helps customers discover products, explore options and move smoothly from browsing to enquiry.",
  "CAB — Interactive Design Studio": "An interactive workspace for designing custom QR buttons with live previews and flexible options. Cloudinary assets and a complete checkout flow make the experience fast, visual and easy to use.",
  "CAB — Admin Dashboard": "A secure admin dashboard for managing orders, leads, templates and categories in one place. Business analytics and organized workflows help the team monitor activity and keep operations efficient.",
  "Luna — Admin Dashboard": "A health platform dashboard for wearable data, device management and patient insights. It brings voice-AI sessions, activity information and operational controls together in a focused workspace.",
  "Luna — Mobile Application": "A health tracking application that connects wearable data with voice-AI chat and personalized activity insights. Users can review progress, understand their data and stay engaged with daily wellness goals.",
  "Zeolit — User Panel · Storefront": "A complete e-commerce storefront with product catalog, filters, cart and Stripe checkout. Customer dashboards, orders and wishlist features provide a smooth shopping experience from discovery to delivery.",
  "Zeolit — User Panel": "A complete e-commerce storefront with product catalog, filters, cart and Stripe checkout. Customer dashboards, orders and wishlist features provide a smooth shopping experience from discovery to delivery.",
  "Zeolit — Admin Dashboard": "An operations dashboard for order management, inventory synchronization and product workflows. Analytics and organized controls help administrators manage the storefront and track business activity efficiently.",
  "Gesture Control": "A real-time computer-vision application that tracks hand gestures and uses them to control system volume. It combines camera input with responsive interaction to create a hands-free desktop experience.",
};

function projectDescription(title: string, current: string): string {
  const fallback = PROJECT_DESCRIPTIONS[title];
  if (fallback && current.trim().length < 140) return fallback;
  if (current.trim().length < 140) {
    return `${current.trim() || "A practical web application"} is focused on a clear user experience, reliable backend services and scalable integrations. It combines responsive interfaces with organized workflows to make the product easy to use and maintain.`;
  }
  return current.trim() || fallback || "A practical web application focused on a clear user experience, reliable backend services and scalable integrations.";
}

function hexToRgba(hex: string, alpha: number): string {
  const m = (hex || "#4d9fff").replace("#", "");
  const full = m.length === 3 ? m.split("").map((c) => c + c).join("") : m;
  const n = parseInt(full, 16);
  if (isNaN(n)) return `rgba(77,159,255,${alpha})`;
  const r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  return `rgba(${r},${g},${b},${alpha})`;
}

function fontUrl(fonts: string[]): string {
  const fam = [...new Set(fonts)]
    .map((f) => `family=${encodeURIComponent(f)}:wght@300;400;500;600;700;800`)
    .join("&");
  return `https://fonts.googleapis.com/css2?${fam}&display=swap`;
}

// ─── rotating chip ───

function RotatingChip({ chip, animate }: { chip: ChipWithAlts; animate: boolean }) {
  const cycle = useMemo(
    () => [{ icon: chip.icon, label: chip.label }, ...(chip.alts || [])],
    [chip]
  );
  const [k, setK] = useState(0);
  const [fade, setFade] = useState(false);
  useEffect(() => {
    if (!animate || cycle.length < 2) return;
    const t = setInterval(() => {
      setFade(true);
      setTimeout(() => {
        setK((v) => (v + 1) % cycle.length);
        setFade(false);
      }, 350);
    }, 2600);
    return () => clearInterval(t);
  }, [animate, cycle.length]);
  const item = cycle[k % cycle.length] || cycle[0];
  return (
    <span className={"fchip" + (fade ? " fade" : "")}>
      <i className={item.icon}></i> {item.label}
    </span>
  );
}

// ─── carousel ───

function Carousel({
  images, icon, alt, onOpen, animate,
}: {
  images: SlideImage[]; icon: string; alt: string; onOpen: (i: number) => void; animate: boolean;
}) {
  const [idx, setIdx] = useState(0);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  const touchX = useRef(0);
  const count = images.length;

  const stop = useCallback(() => {
    if (timer.current) clearInterval(timer.current);
    timer.current = null;
  }, []);
  const start = useCallback(() => {
    if (!animate || count <= 1) return;
    stop();
    timer.current = setInterval(() => setIdx((i) => (i + 1) % count), 4500);
  }, [animate, count, stop]);

  useEffect(() => {
    start();
    return stop;
  }, [start, stop]);

  if (count === 0) {
    return (
      <div className="car">
        <div className="ctrack">
          <div className="slide">
            <div className="ph"><i className={icon}></i><span>Screenshots Coming Soon</span></div>
          </div>
        </div>
      </div>
    );
  }

  const go = (n: number) => setIdx((n + count) % count);

  return (
    <div
      className="car"
      onMouseEnter={stop}
      onMouseLeave={start}
      onTouchStart={(e) => { touchX.current = e.touches[0].clientX; stop(); }}
      onTouchEnd={(e) => {
        const dx = e.changedTouches[0].clientX - touchX.current;
        if (Math.abs(dx) > 40 && count > 1) go(idx + (dx < 0 ? 1 : -1));
        start();
      }}
    >
      <div className="ctrack" style={{ transform: `translateX(-${idx * 100}%)` }}>
        {images.map((img, i) => (
          <div className="slide" key={i}>
            <img src={img.url} alt={img.caption || alt} loading="lazy" onClick={() => onOpen(i)} />
          </div>
        ))}
      </div>
      {count > 1 && (
        <>
          <button className="cbtn cprev" aria-label="Previous slide" onClick={() => { go(idx - 1); start(); }}>
            <i className="fa-solid fa-chevron-left"></i>
          </button>
          <button className="cbtn cnext" aria-label="Next slide" onClick={() => { go(idx + 1); start(); }}>
            <i className="fa-solid fa-chevron-right"></i>
          </button>
          <div className="cdots">
            {images.map((_, n) => (
              <span key={n} className={n === idx ? "on" : ""} onClick={() => { go(n); start(); }} />
            ))}
          </div>
        </>
      )}
    </div>
  );
}

// ─── lightbox ───

function Lightbox({
  data, onClose,
}: {
  data: { images: SlideImage[]; idx: number };
  onClose: () => void;
}) {
  const [idx, setIdx] = useState(data.idx);
  const touchStart = useRef<{ x: number; y: number } | null>(null);

  const count = data.images.length;
  const go = useCallback((d: number) => setIdx((i) => (i + d + count) % count), [count]);

  // Swipe left/right on touch devices (and trackpads that emit touch events).
  const onTouchStart = (e: React.TouchEvent) => {
    const t = e.touches[0];
    touchStart.current = { x: t.clientX, y: t.clientY };
  };
  const onTouchEnd = (e: React.TouchEvent) => {
    const start = touchStart.current;
    touchStart.current = null;
    if (!start || count < 2) return;
    const t = e.changedTouches[0];
    const dx = t.clientX - start.x;
    const dy = t.clientY - start.y;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) go(dx < 0 ? 1 : -1);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight") go(1);
      if (e.key === "ArrowLeft") go(-1);
    };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [go, onClose]);

  const img = data.images[idx % count];

  return (
    <div id="lb" className="on" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div
        id="lbwrap"
        onTouchStart={onTouchStart}
        onTouchEnd={onTouchEnd}
        style={{ touchAction: "pan-y" }}
      >
        <img id="lbimg" src={img.url} alt={img.caption || ""} draggable={false} />
        <button id="lbx" aria-label="Close preview" onClick={onClose}><i className="fa-solid fa-xmark"></i></button>
        {count > 1 && (
          <>
            <button className="lbar" id="lbprev" aria-label="Previous image" onClick={(e) => { e.stopPropagation(); go(-1); }}>
              <i className="fa-solid fa-chevron-left"></i>
            </button>
            <button className="lbar" id="lbnext" aria-label="Next image" onClick={(e) => { e.stopPropagation(); go(1); }}>
              <i className="fa-solid fa-chevron-right"></i>
            </button>
          </>
        )}
        <div id="lbcount">{idx + 1} / {count}</div>
        <div id="lbcap">{img.caption}</div>
      </div>
    </div>
  );
}

// ─── contact form (DB save + email notification) ───

function ContactForm() {
  const [form, setForm] = useState({ name: "", email: "", subject: "", message: "" });
  const [state, setState] = useState<"idle" | "sending" | "done" | "error">("idle");
  const [feedback, setFeedback] = useState("");

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm((v) => ({ ...v, [k]: e.target.value }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || !form.message.trim()) {
      setState("error");
      setFeedback("Name and message are required.");
      return;
    }
    setState("sending");
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const j = await res.json();
      if (!res.ok) throw new Error(j.error || "Send failed");
      setState("done");
      setFeedback("Message received! I will reply as soon as possible.");
      setForm({ name: "", email: "", subject: "", message: "" });
    } catch (err) {
      setState("error");
      setFeedback(err instanceof Error ? err.message : "Something went wrong — please try again.");
    }
  };

  return (
    <form className="cform rv" onSubmit={submit} noValidate>
      <div className="cform-info">
        <div className="cform-head">
          <i className="fa-solid fa-paper-plane"></i>
          <div>
            <h3>Send a Message</h3>
            <p>Direct message — it lands straight in my inbox and email.</p>
          </div>
        </div>
        <div className="cform-details">
          <p><i className="fa-solid fa-code"></i><span>Backend & MERN development</span></p>
          <p><i className="fa-solid fa-clock"></i><span>Usually replies within 24 hours</span></p>
        </div>
      </div>
      <div className="cform-fields">
        <div className="cform-grid">
          <label>Your name *
            <input className="cfin" type="text" placeholder="Your name" value={form.name} onChange={set("name")} />
          </label>
          <label>Your email *
            <input className="cfin" type="email" placeholder="you@example.com" value={form.email} onChange={set("email")} />
          </label>
        </div>
        <label>Subject
          <input className="cfin" type="text" placeholder="What is this about?" value={form.subject} onChange={set("subject")} />
        </label>
        <label>Your message *
          <textarea className="cfin" placeholder="Write your message" value={form.message} onChange={set("message")} rows={5} />
        </label>
        <div className="cform-foot">
          <button type="submit" className="btn bp" disabled={state === "sending"}>
            <i className="fa-solid fa-paper-plane"></i>{" "}
            {state === "sending" ? "Sending..." : "Send Message"}
          </button>
          {feedback && (
            <p className={"cform-msg " + (state === "done" ? "ok" : "err")}>{feedback}</p>
          )}
        </div>
      </div>
    </form>
  );
}

// ─── main portfolio ───

// fallback theme — agar API payload me theme keys missing hon (purana partial save)
// to bhi colors/fonts kabhi undefined na hon (warna navbar bg transparent ho jata hai)
const FALLBACK_THEME: ThemeConfig = {
  acc: "#4d9fff", accD: "#3682e8",
  bg: "#07111f", bg2: "#0d1b2d", card: "#11243a", card2: "#172f49",
  txt: "#eef4fb", mut: "#9fb2c8",
  fontHeading: "Sora", fontBody: "Inter",
  cursor: false, animations: true,
};

export default function Portfolio({ payload }: { payload: SitePayload }) {
  const { config, projects, skills, updatedAt } = payload;
  const savedTheme = config.theme ?? {};
  // Give the original dark preset enough separation between the page canvas
  // and alternating sections without overriding custom appearance choices.
  const t: ThemeConfig = {
    ...FALLBACK_THEME,
    ...savedTheme,
    ...(savedTheme.bg === "#0a0f16" ? { bg: "#07111f" } : {}),
    ...(savedTheme.bg2 === "#0d141d" ? { bg2: "#0d1b2d" } : {}),
    ...(savedTheme.card === "#111927" ? { card: "#11243a" } : {}),
    ...(savedTheme.card2 === "#16202e" ? { card2: "#172f49" } : {}),
  };
  const sectionVisible = (key: string) => t.sectionVisibility?.[key] !== false;

  const [menuOpen, setMenuOpen] = useState(false);
  const [active, setActive] = useState("home");
  const [showTop, setShowTop] = useState(false);
  const [lb, setLb] = useState<{ images: SlideImage[]; idx: number } | null>(null);
  const [heroErr, setHeroErr] = useState(false);
  const [typed, setTyped] = useState("");
  const progRef = useRef<HTMLDivElement>(null);
  const [analyticsPath, setAnalyticsPath] = useState(() => window.location.pathname);
  const viewedSections = useRef<Set<string>>(new Set());

  // @cv button ab single-page CV route pe le jata hai
  const btnHref = (href: string) => (href === "@cv" ? "/cv?from=portfolio" : href);

  // Track which sections the visitor actually reached (home, projects, footer...).
  useEffect(() => {
    const nodes = document.querySelectorAll<HTMLElement>(".pf-root section[id], .pf-root header[id], .pf-root footer[id]");
    if (!nodes.length || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) viewedSections.current.add((entry.target as HTMLElement).id);
      });
    }, { threshold: 0.25 });
    nodes.forEach((node) => observer.observe(node));
    return () => observer.disconnect();
  }, [updatedAt]);

  // Lightweight first-party analytics. No third-party script or fingerprinting:
  // the backend receives a random visitor/session id and request metadata.
  useEffect(() => {
    const onNavigation = () => setAnalyticsPath(window.location.pathname);
    window.addEventListener("popstate", onNavigation);
    return () => window.removeEventListener("popstate", onNavigation);
  }, []);

  useEffect(() => {
    const storageKey = "pf-analytics-visitor";
    const sessionKey = "pf-analytics-session";
    const getId = (key: string, storage: Storage) => {
      try {
        const existing = storage.getItem(key);
        if (existing) return existing;
        const created = crypto.randomUUID();
        storage.setItem(key, created);
        return created;
      } catch {
        return crypto.randomUUID();
      }
    };
    const visitorId = getId(storageKey, window.localStorage);
    const sessionId = getId(sessionKey, window.sessionStorage);
    const started = Date.now();
    const send = (durationSeconds = Math.round((Date.now() - started) / 1000), keepalive = false) => {
      const body = JSON.stringify({
        visitorId, sessionId, path: analyticsPath, title: document.title,
        referrer: document.referrer, durationSeconds,
        sections: Array.from(viewedSections.current),
      });
      if (keepalive && navigator.sendBeacon) {
        navigator.sendBeacon("/api/analytics/track", new Blob([body], { type: "application/json" }));
      } else {
        void fetch("/api/analytics/track", {
          method: "POST", headers: { "Content-Type": "application/json" }, body,
          keepalive,
        }).catch(() => {});
      }
    };
    send(0);
    const heartbeat = window.setInterval(() => send(), 15000);
    const onUnload = () => send(Math.round((Date.now() - started) / 1000), true);
    window.addEventListener("pagehide", onUnload);
    return () => {
      window.clearInterval(heartbeat);
      window.removeEventListener("pagehide", onUnload);
      send(Math.round((Date.now() - started) / 1000), true);
    };
  }, [analyticsPath]);

  // font awesome fallback
  useEffect(() => {
    const onLoad = () => {
      const el = document.createElement("i");
      el.className = "fa-solid fa-check";
      el.style.cssText = "position:absolute;visibility:hidden";
      document.body.appendChild(el);
      const fam = getComputedStyle(el).fontFamily || "";
      el.remove();
      if (!fam.includes("Font Awesome") && !fam.includes("FontAwesome")) {
        const l = document.createElement("link");
        l.rel = "stylesheet";
        l.href = "https://cdn.jsdelivr.net/npm/@fortawesome/fontawesome-free@6.5.2/css/all.min.css";
        document.head.appendChild(l);
      }
    };
    if (document.readyState === "complete") onLoad();
    else window.addEventListener("load", onLoad);
    return () => window.removeEventListener("load", onLoad);
  }, []);

  // typing effect
  useEffect(() => {
    if (!t.animations) { setTyped(config.hero.roles[0] || ""); return; }
    const roles = config.hero.roles.length ? config.hero.roles : ["Developer"];
    let i = 0, j = 0, del = false, stop = false;
    let timer: ReturnType<typeof setTimeout>;
    const tick = () => {
      if (stop) return;
      const r = roles[i % roles.length];
      setTyped(del ? r.slice(0, --j) : r.slice(0, ++j));
      let d: number;
      if (!del && j === r.length) { del = true; d = 1500; }
      else if (del && j === 0) { del = false; i++; d = 320; }
      else d = del ? 35 : 65;
      timer = setTimeout(tick, d);
    };
    timer = setTimeout(tick, 200);
    return () => { stop = true; clearTimeout(timer); };
  }, [config.hero.roles, t.animations]);

  // reveal on scroll
  useEffect(() => {
    const els = document.querySelectorAll<HTMLElement>(".pf-root .rv");
    if (!t.animations) {
      els.forEach((el) => el.classList.add("show"));
      return;
    }
    const io = new IntersectionObserver(
      (es) => es.forEach((e) => {
        if (e.isIntersecting) { e.target.classList.add("show"); io.unobserve(e.target); }
      }),
      { threshold: 0.1 }
    );
    els.forEach((el) => { if (!el.classList.contains("show")) io.observe(el); });
    return () => io.disconnect();
  }, [updatedAt, t.animations]);

  // scrollspy
  useEffect(() => {
    const spy = new IntersectionObserver(
      (es) => es.forEach((e) => {
        if (e.isIntersecting) setActive(e.target.id);
      }),
      { rootMargin: "-40% 0px -55% 0px" }
    );
    document.querySelectorAll(".pf-root section[id], .pf-root header[id]").forEach((s) => spy.observe(s));
    return () => spy.disconnect();
  }, [updatedAt]);

  // Clean section URLs: /projects, /skills, etc. — no # fragments.
  useEffect(() => {
    const sectionIds = ["home", "projects", "skills", "about", "contact"];
    const pathFor = (id: string) => `/${id}`;

    const scrollTo = (id: string, behavior: ScrollBehavior = "smooth") => {
      const target = document.getElementById(id);
      if (!target) return false;
      target.scrollIntoView({ behavior, block: "start" });
      setActive(id);
      return true;
    };

    const onClick = (event: MouseEvent) => {
      const anchor = (event.target as HTMLElement | null)?.closest("a[href^='#']");
      if (!anchor || !document.querySelector(".pf-root")?.contains(anchor)) return;
      const id = anchor.getAttribute("href")!.slice(1);
      if (!sectionIds.includes(id) || !scrollTo(id)) return;
      event.preventDefault();
        window.history.pushState(null, "", pathFor(id));
        window.dispatchEvent(new PopStateEvent("popstate"));
    };

    const onPopState = () => {
      const id = window.location.pathname.replace(/^\/+|\/+$/g, "");
      if (sectionIds.includes(id)) scrollTo(id, "auto");
      else window.scrollTo({ top: 0, behavior: "auto" });
    };

    // Direct load of /projects or /skills should land on that section.
    const initial = window.location.pathname.replace(/^\/+|\/+$/g, "");
    if (sectionIds.includes(initial)) requestAnimationFrame(() => scrollTo(initial, "auto"));
    if (window.location.hash) {
      const hashId = decodeURIComponent(window.location.hash.slice(1));
      if (sectionIds.includes(hashId)) requestAnimationFrame(() => scrollTo(hashId, "auto"));
      window.history.replaceState(null, "", pathFor(hashId));
    }

    document.addEventListener("click", onClick);
    window.addEventListener("popstate", onPopState);
    return () => {
      document.removeEventListener("click", onClick);
      window.removeEventListener("popstate", onPopState);
    };
  }, []);

  // scroll progress + back to top
  useEffect(() => {
    const onScroll = () => {
      const h = document.documentElement;
      const max = h.scrollHeight - h.clientHeight;
      if (progRef.current) progRef.current.style.width = (h.scrollTop / (max || 1)) * 100 + "%";
      setShowTop(h.scrollTop > 400);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Custom page scrollbar picks up the portfolio accent from the root element.
  useEffect(() => {
    document.documentElement.style.setProperty("--sb-accent", t.acc);
    return () => { document.documentElement.style.removeProperty("--sb-accent"); };
  }, [t.acc]);

  // Keep browser overscroll areas themed instead of exposing the default white body.
  useEffect(() => {
    const html = document.documentElement;
    const body = document.body;
    const previousHtml = html.style.backgroundColor;
    const previousBody = body.style.backgroundColor;
    html.style.backgroundColor = t.bg;
    body.style.backgroundColor = t.bg;
    return () => {
      html.style.backgroundColor = previousHtml;
      body.style.backgroundColor = previousBody;
    };
  }, [t.bg]);

  // custom cursor effect removed — normal system cursor is used everywhere

  const heroButtons = config.hero.buttons;

  const cssVars = {
    "--bg": t.bg, "--bg2": t.bg2, "--card": t.card, "--card2": t.card2,
    "--txt": "#eef4fb", "--mut": "#9fb2c8", "--acc": t.acc, "--acc-d": t.accD,
    "--brd": hexToRgba(t.acc, 0.14),
    "--fh": `'${t.fontHeading}',sans-serif`, "--fb": `'${t.fontBody}',sans-serif`,
    "--heading-weight": String(t.headingWeight ?? 700),
    "--heading-size": `${t.headingSize ?? 52}px`,
    "--body-size": `${t.bodySize ?? 15}px`,
    "--body-line": String(t.bodyLineHeight ?? 1.65),
    "--heading-line": String(t.headingLineHeight ?? 1.3),
    "--section-space": `${t.sectionSpacing ?? 80}px`,
    "--content-width": `${t.contentWidth ?? 1100}px`,
    "--component-space": `${t.componentSpacing ?? 24}px`,
    "--nav-gap": `${t.navGap ?? 22}px`,
    "--nav-height": `${t.navHeight ?? 64}px`,
    "--card-radius": `${t.cardRadius ?? 12}px`,
    "--card-shadow": t.shadows === false ? "none" : "0 18px 45px rgba(0,0,0,.22)",
  } as React.CSSProperties;

  return (
    <div className={"pf-root" + (t.animations ? "" : " pf-noanim")} style={cssVars}>
      <link rel="preconnect" href="https://fonts.googleapis.com" />
      <link rel="stylesheet" href={fontUrl([t.fontHeading, t.fontBody])} />
      <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.2/css/all.min.css" />
      <style dangerouslySetInnerHTML={{ __html: PORTFOLIO_CSS }} />

      <div id="prog" ref={progRef}></div>

      {lb && <Lightbox data={lb} onClose={() => setLb(null)} />}

      {/* NAV */}
      <nav>
        <div className="nin">
          <button id="ham" aria-label="Menu" onClick={() => setMenuOpen((v) => !v)}>
            <i className={menuOpen ? "fa-solid fa-xmark" : "fa-solid fa-bars"}></i>
          </button>
          <a href="#home" className="logo">
            {config.navbar.logoText}<b>{config.navbar.logoSuffix}</b>
          </a>
          <ul id="menu" className={menuOpen ? "open" : ""}>
            {config.navbar.links.map((l) => (
              <li key={l.href + l.label}>
                <a
                  href={l.href}
                  className={active === l.href.replace("#", "") ? "act" : ""}
                  onClick={() => setMenuOpen(false)}
                >
                  {l.label}
                </a>
              </li>
            ))}
          </ul>
          {config.navbar.showCta && (
            <a href={config.navbar.ctaHref} className="nbtn">{config.navbar.ctaLabel}</a>
          )}
        </div>
      </nav>

      {/* HERO */}
      {sectionVisible("hero") && <header className="hero" id="home">
        <div className="wrap hgrid">
          <div className="hintro">
            <span className="htag"><i className="fa-solid fa-circle"></i> {config.hero.badge}</span>
            <h1>{config.hero.greeting} <b>{config.hero.name}</b></h1>
            <div className="typed"><span>{typed}</span><span className="cur"></span></div>
          </div>
          <div className="hphoto">
            <div className={"himg" + (heroErr ? " fb" : "")} id="himg">
              <div className="hframe">
                {!heroErr && config.hero.photoUrl && (
                  <img
                    src={config.hero.photoUrl}
                    alt={config.hero.name + " — " + config.hero.photoTitle}
                    onError={() => setHeroErr(true)}
                  />
                )}
                <div className="hfb"><i className="fa-solid fa-user"></i><span>Photo</span></div>
              </div>
              <div className="hcap">
                <div>
                  <b>{config.hero.photoTitle}</b>
                  <span>{config.hero.photoSubtitle}</span>
                </div>
              </div>
            </div>
            <div className="fchips">
              {config.hero.chips.map((c, i) => (
                <RotatingChip key={i} chip={c} animate={t.animations} />
              ))}
            </div>
          </div>
          <p className="hdesc">{renderBold(config.hero.description)}</p>
          <div className="hbtns">
            {heroButtons.map((b, i) => (
              <a
                key={i}
                href={btnHref(b.href) || "#"}
                className={"btn " + (b.variant === "primary" ? "bp" : "bg2")}
              >
                <i className={b.icon}></i> {b.label}
              </a>
            ))}
          </div>
          <div className="hstats">
            {config.hero.stats.map((s, i) => (
              <div key={i}><b>{s.value}</b><span>{s.label}</span></div>
            ))}
          </div>
        </div>
      </header>}

      {/* PROJECTS */}
      {sectionVisible("projects") && <section id="projects" className="alt">
        <div className="wrap">
          <div className="shead c">
            <h2>{config.projectsHead.title} <b>{config.projectsHead.titleHighlight}</b></h2>
            {config.projectsHead.description && <p>{config.projectsHead.description}</p>}
          </div>

          {projects.filter((p) => p.visible !== false).map((p, i) => (
            <div key={p.id}>
              {p.divider && (
                <div className="pgroup rv">
                  <span><i className={p.icon || "fa-solid fa-star"}></i> {p.divider}</span>
                </div>
              )}
              <div className="feat rv">
                <div className={"f2" + (i % 2 === 1 ? " rev" : "")}>
                  <div className="ftext">
                    {p.badge && (
                      <span className="htag" style={{ marginBottom: 12 }}>
                        <i className={p.badgeIcon || p.icon || "fa-solid fa-star"}></i> {p.badge}
                      </span>
                    )}
                    <h3>{p.title}</h3>
                    {p.subtitle && <div className="sub">{p.subtitle}</div>}
                    <p>{renderBold(projectDescription(p.title, p.description))}</p>
                    {p.tags.length > 0 && (
                      <div className="tags">
                        {p.tags.map((tg, j) => (
                          <span className="tag" key={j}>
                            <i className={tg.icon || "fa-solid fa-code"}></i> {tg.label}
                          </span>
                        ))}
                      </div>
                    )}
                    {p.links.length > 0 && (
                      <div className="flinks">
                        <a href={p.links[0].href} target="_blank" rel="noopener" className="fl fm">
                          <i className="fa-solid fa-arrow-up-right-from-square"></i> Visit Website
                        </a>
                      </div>
                    )}
                  </div>
                  <div className="fmedia">
                    <Carousel
                      images={p.images}
                      icon={p.icon || "fa-solid fa-image"}
                      alt={p.title}
                      onOpen={(n) => setLb({ images: p.images, idx: n })}
                      animate={t.animations}
                    />
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>}

      {/* SKILLS */}
      {sectionVisible("skills") && <section id="skills">
        <div className="wrap">
          <div className="shead c">
            <span>{config.skillsHead.label}</span>
            <h2>{config.skillsHead.title} <b>{config.skillsHead.titleHighlight}</b></h2>
          </div>
          <div className="sgrid">
            {skills.map((s) => (
              <div className="scat rv" key={s.id}>
                <div className="ic"><i className={s.icon || "fa-solid fa-code"}></i></div>
                <h3>{s.title}</h3>
                <div className="tags">
                  {s.tags.map((tg, j) => (
                    <span className="tag" key={j}>
                      <i className={tg.icon || "fa-solid fa-code"}></i> {tg.label}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>}

      {/* ABOUT */}
      {sectionVisible("about") && <section id="about" className="alt">
        <div className="wrap">
          <div className="shead c rv">
            <span>{config.about.label}</span>
            <h2>{config.about.title} <b>{config.about.titleHighlight}</b></h2>
          </div>
          <div className="acard rv">
            <h3><i className={config.about.headingIcon || "fa-solid fa-user-gear"}></i> {config.about.heading}</h3>
            {config.about.paragraphs.map((p, i) => (
              <p key={i}>{renderBold(p)}</p>
            ))}
          </div>
        </div>
      </section>}

      {/* CONTACT */}
      {sectionVisible("contact") && <section id="contact">
        <div className="wrap">
          <div className="shead c rv">
            <span>{config.contact.label}</span>
            <h2>{config.contact.title} <b>{config.contact.titleHighlight}</b></h2>
          </div>
          <div className="cgrid">
            {config.contact.items.map((it, i) =>
              it.href ? (
                <a key={i} href={it.href} target={it.href.startsWith("http") ? "_blank" : undefined} rel="noopener" className="cc rv">
                  <div className="ic"><i className={it.icon}></i></div>
                  <h3>{it.label}</h3>
                  <p>{it.value}</p>
                </a>
              ) : (
                <div key={i} className="cc rv">
                  <div className="ic"><i className={it.icon}></i></div>
                  <h3>{it.label}</h3>
                  <p>{it.value}</p>
                </div>
              )
            )}
          </div>
          <ContactForm />
          <div className="cta rv">
            <div className="cta-copy">
              <h2>{config.contact.ctaTitle}</h2>
              <p>{config.contact.ctaText}</p>
            </div>
            <div className="hbtns">
              {config.contact.buttons
                .map((b, i) => (
                  <a
                    key={i}
                    href={btnHref(b.href) || "#"}
                    className={"btn " + (b.variant === "primary" ? "bp" : "bg2")}
                  >
                    <i className={b.icon}></i> {b.label}
                  </a>
                ))}
            </div>
          </div>
        </div>
      </section>}

      {sectionVisible("footer") && <footer id="footer">
        {config.footer.text
          .replace(/\{year\}/g, "")
          .replace(/\s{2,}/g, " ")
          .trim()}
      </footer>}

      <button
        id="top"
        className={showTop ? "show" : ""}
        aria-label="Back to top"
        onClick={() => scrollTo({ top: 0, behavior: "smooth" })}
      >
        <i className="fa-solid fa-arrow-up"></i>
      </button>
    </div>
  );
}

// ─── stylesheet (ported from the original portfolio, themeable via CSS vars) ───

const PORTFOLIO_CSS = `
.pf-root *{margin:0;padding:0;box-sizing:border-box}
html{scroll-behavior:smooth;scroll-padding-top:76px}
.pf-root{font-family:var(--fb);background:var(--bg);color:var(--txt);font-size:var(--body-size,15px);line-height:var(--body-line,1.65);overflow-x:hidden;max-width:100vw;min-height:100vh;-webkit-tap-highlight-color:transparent}
.pf-root h1,.pf-root h2,.pf-root h3,.pf-root h4{font-family:var(--fh);line-height:var(--heading-line,1.3);font-weight:var(--heading-weight,700);overflow-wrap:break-word}
.pf-root a{text-decoration:none;color:inherit}
.pf-root img{max-width:100%;height:auto}
.pf-root p,.pf-root span,.pf-root b{overflow-wrap:anywhere}
.pf-root section{padding:var(--section-space,80px) 0;overflow:hidden}
.pf-root .alt{background:var(--bg2)}
.pf-root .wrap{width:min(var(--content-width,1100px),90%);margin:auto}
.pf-root ::selection{background:var(--acc);color:#06121f}

.pf-root #prog{position:fixed;top:0;left:0;height:3px;width:0;background:var(--acc);z-index:1002}
.pf-root nav{position:fixed;top:0;left:0;right:0;z-index:1001;background:var(--bg);opacity:1;border-bottom:1px solid var(--brd)}
.pf-root .nin{width:min(var(--content-width,1100px),90%);margin:auto;display:flex;align-items:center;justify-content:space-between;height:var(--nav-height,64px);gap:var(--component-space,12px)}
.pf-root .logo{font-family:var(--fh);font-weight:800;font-size:1.15rem;flex-shrink:0}
.pf-root .logo b{color:var(--acc)}
.pf-root #menu{display:flex;gap:var(--nav-gap,22px);list-style:none}
.pf-root #menu a{font-size:.88rem;color:var(--mut);font-weight:500;transition:.25s;white-space:nowrap}
.pf-root #menu a:hover{color:var(--txt)}
.pf-root #menu a.act{color:var(--acc)}
.pf-root .nbtn{background:var(--acc);color:#fff;padding:9px 20px;border-radius:12px;font-weight:700;font-size:.84rem;transition:.25s;flex-shrink:0;white-space:nowrap}
.pf-root .nbtn:hover{background:var(--acc-d)}
.pf-root #ham{display:none;background:none;border:none;color:var(--txt);font-size:1.3rem;width:40px;height:40px;flex-shrink:0;cursor:pointer}
.pf-root .hero{min-height:100vh;min-height:100svh;display:flex;align-items:center;padding-top:96px;padding-bottom:56px}
.pf-root .hgrid{display:grid;grid-template-columns:minmax(0,1.15fr) minmax(0,.85fr);grid-template-areas:"intro photo" "desc photo" "btns photo" "stats photo";gap:0 44px;align-items:center}
.pf-root .hgrid>*{min-width:0}
.pf-root .hintro{grid-area:intro;align-self:end}
.pf-root .hphoto{grid-area:photo;align-self:center}
.pf-root .htag{display:inline-flex;align-items:center;gap:8px;background:color-mix(in srgb,var(--acc) 10%,transparent);border:1px solid color-mix(in srgb,var(--acc) 35%,transparent);color:var(--acc);padding:6px 16px;border-radius:12px;font-size:.76rem;font-weight:600;margin-bottom:18px;max-width:100%}
.pf-root .htag i{font-size:7px;color:#4ade80;flex-shrink:0}
.pf-root .hero h1{font-size:clamp(1.9rem,5vw,var(--heading-size,3.1rem));font-weight:var(--heading-weight,800);margin-bottom:10px}
.pf-root .hero h1 b{color:var(--acc)}
.pf-root .typed{font-family:var(--fh);font-size:clamp(.95rem,2.4vw,1.3rem);font-weight:600;color:var(--acc);min-height:1.9em;margin-bottom:14px;overflow-wrap:break-word}
.pf-root .cur{display:inline-block;width:2px;height:1em;background:var(--acc);margin-left:3px;vertical-align:-2px;animation:bl .8s infinite}
@keyframes bl{50%{opacity:0}}
.pf-root .hero p{color:var(--mut);max-width:540px;margin-bottom:26px;font-size:.94rem}
.pf-root .hero p b{color:var(--txt)}
.pf-root .hdesc{grid-area:desc}
.pf-root .hbtns{grid-area:btns;display:flex;gap:12px;flex-wrap:wrap}
.pf-root .btn{padding:12px 24px;border:1.5px solid transparent;border-radius:12px;font-weight:600;font-size:.88rem;transition:.25s;display:inline-flex;align-items:center;gap:9px}
.pf-root .bp{background:var(--acc);border-color:var(--acc);color:#fff;font-weight:700}
.pf-root .bp:hover{background:var(--acc-d)}
.pf-root .bg2{border-color:color-mix(in srgb,var(--acc) 55%,var(--brd));background:transparent;color:var(--txt)}
.pf-root .bg2:hover{border-color:var(--acc);color:var(--acc)}
.pf-root .hstats{grid-area:stats;display:flex;gap:10px;margin-top:34px}
.pf-root .hstats div{position:relative;isolation:isolate;overflow:hidden;background:var(--card);border:1px solid var(--brd);border-radius:12px;padding:12px 8px;text-align:center;min-width:0;flex:1 1 0}
.pf-root .hstats div::before{content:'';position:absolute;top:0;left:-35%;width:35%;height:2px;background:linear-gradient(90deg,transparent,var(--acc),transparent);box-shadow:0 0 12px color-mix(in srgb,var(--acc) 70%,transparent);z-index:-1;animation:stats-line-move 3.8s ease-in-out infinite}
.pf-root .hstats div:nth-child(2)::before{animation-delay:.8s}
.pf-root .hstats div:nth-child(3)::before{animation-delay:1.6s}
@keyframes stats-line-move{0%{left:-35%;opacity:0}15%,70%{opacity:1}100%{left:100%;opacity:0}}
.pf-root .hstats b{font-family:var(--fh);font-size:1.25rem;display:block;color:var(--acc);line-height:1.2}
.pf-root .hstats span{color:var(--mut);font-size:.68rem;display:block;margin-top:3px}
.pf-root .himg{max-width:320px;margin:0 auto;width:100%}
.pf-root .hframe{border-radius:12px;overflow:hidden;border:1px solid color-mix(in srgb,var(--acc) 35%,transparent);box-shadow:0 20px 50px rgba(0,0,0,.5);background:var(--card2)}
.pf-root .hframe img{display:block;width:100%;height:auto;object-fit:contain}
.pf-root .hfb{display:none;width:100%;aspect-ratio:3/4;align-items:center;justify-content:center;flex-direction:column;gap:10px;color:var(--mut)}
.pf-root .hfb i{font-size:3rem;color:var(--acc)}
.pf-root .himg.fb .hfb{display:flex}
.pf-root .hcap{display:flex;align-items:center;gap:10px;margin-top:14px}
.pf-root .hcap::before{content:'';width:26px;height:3px;border-radius:3px;background:var(--acc);flex-shrink:0}
.pf-root .hcap b{font-family:var(--fh);font-size:.98rem;font-weight:700;display:block;line-height:1.3}
.pf-root .hcap span{font-size:.74rem;color:var(--mut);display:block}
.pf-root .fchips{display:flex;gap:9px;flex-wrap:wrap;margin-top:16px;justify-content:center}
.pf-root .fchip{background:var(--card);border:1px solid var(--brd);padding:6px 13px;border-radius:12px;font-size:.74rem;font-weight:600;display:inline-flex;align-items:center;gap:7px;transition:opacity .35s;white-space:nowrap;max-width:100%}
.pf-root .fchip i{color:var(--acc);width:13px;text-align:center;flex-shrink:0}
.pf-root .fchip.fade{opacity:0}
.pf-root .shead{margin-bottom:46px}
.pf-root .shead span{color:var(--acc);font-weight:600;letter-spacing:2.5px;text-transform:uppercase;font-size:.72rem}
.pf-root .shead h2{font-size:clamp(1.45rem,3.4vw,2rem);margin-top:6px}
.pf-root .shead h2 b{color:var(--acc)}
.pf-root .shead p{color:var(--mut);max-width:560px;margin-top:8px;font-size:.88rem}
.pf-root .shead.c{text-align:center}
.pf-root .shead.c p{margin-left:auto;margin-right:auto}
.pf-root .tags{display:flex;flex-wrap:wrap;gap:8px}
.pf-root .tag{background:var(--card2);border:1px solid var(--brd);padding:5px 12px;border-radius:12px;font-size:.73rem;color:var(--mut);display:inline-flex;align-items:center;gap:6px}
.pf-root .tag i{color:var(--acc);font-size:.7rem;width:13px;text-align:center;flex-shrink:0}
.pf-root .car{position:relative;border-radius:12px;overflow:hidden;border:1px solid var(--brd);background:var(--card2);user-select:none;width:100%}
.pf-root .ctrack{display:flex;transition:transform .6s cubic-bezier(.4,0,.2,1)}
.pf-root .slide{flex:0 0 100%;min-width:100%;display:flex;flex-direction:column;overflow:hidden}
.pf-root .slide img{display:block;width:100%;height:auto;max-height:min(78vh,760px);object-fit:contain;background:var(--card2);cursor:zoom-in}
@media(max-width:640px){.pf-root .slide img{max-height:none;object-fit:cover;aspect-ratio:4/3}}
.pf-root .ph{flex:1;min-height:240px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;color:var(--mut);background:var(--card2);padding:20px;text-align:center}
.pf-root .ph i{font-size:2.4rem;color:var(--acc);opacity:.85}
.pf-root .ph span{font-size:.8rem}
.pf-root .cbtn{position:absolute;top:42%;transform:translateY(-50%);width:34px;height:34px;border-radius:50%;background:var(--bg);border:1px solid var(--brd);color:var(--txt);z-index:6;cursor:pointer;font-size:.8rem;transition:.25s;display:flex;align-items:center;justify-content:center;flex-shrink:0}
.pf-root .cbtn:hover{background:var(--acc);color:#06121f}
.pf-root .cprev{left:8px}.pf-root .cnext{right:8px}
.pf-root .cdots{display:flex;gap:6px;z-index:6;max-width:none;flex-wrap:wrap;white-space:normal;justify-content:center;padding:12px 10px;background:var(--card)}
.pf-root .cdots span{width:7px;height:7px;border-radius:6px;background:rgba(255,255,255,.3);cursor:pointer;transition:.25s;flex-shrink:0}
.pf-root .cdots span.on{background:var(--acc);width:18px}
.pf-root .cnt{position:absolute;top:8px;left:8px;background:var(--bg);padding:2px 10px;border-radius:20px;font-size:.64rem;z-index:6;color:var(--txt)}
.pf-root .pf-touch{display:none}
.pf-root .feat{background:var(--card);border:1px solid var(--brd);border-radius:12px;padding:26px;margin-bottom:72px;overflow:hidden}
.pf-root .feat h3{font-size:1.2rem;margin-bottom:3px}
.pf-root .feat .sub{color:var(--acc);font-size:.83rem;font-weight:600;margin-bottom:10px}
.pf-root .feat p{color:#9fb2c8;font-size:.88rem;line-height:1.65;min-height:4.8em;margin-bottom:14px}
.pf-root .feat p b{color:#eef4fb}
.pf-root .flinks{display:flex;flex-wrap:wrap;gap:10px;margin-top:18px;margin-bottom:0;clear:both}
.pf-root .fl{display:inline-flex;align-items:center;gap:8px;padding:9px 17px;border-radius:12px;font-size:.8rem;font-weight:600;transition:.25s;max-width:100%}
.pf-root .fl i{flex-shrink:0}
.pf-root .fm{background:var(--acc);color:#fff;font-weight:700}
.pf-root .fm:hover{background:var(--acc-d)}
.pf-root .f2{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.05fr);gap:30px;align-items:center}
.pf-root .f2>*{min-width:0;max-width:100%}
.pf-root .f2.rev .ftext{order:2}
.pf-root .pgroup{display:flex;align-items:center;gap:12px;margin:0 0 36px}
.pf-root .pgroup::before,.pf-root .pgroup::after{content:'';flex:1;min-width:20px;height:1px;background:var(--brd)}
.pf-root .pgroup span{display:inline-flex;align-items:center;gap:9px;font-family:var(--fh);font-weight:700;font-size:.9rem;color:var(--txt);background:var(--card2);border:1px solid color-mix(in srgb,var(--acc) 30%,transparent);padding:9px 22px;border-radius:12px;text-align:center}
.pf-root .pgroup span i{color:var(--acc);flex-shrink:0}
.pf-root .sgrid{display:grid;grid-template-columns:repeat(auto-fit,minmax(250px,1fr));grid-auto-rows:1fr;gap:14px;align-items:stretch}
.pf-root .sgrid>*{min-width:0}
.pf-root .scat{position:relative;isolation:isolate;background:var(--card);border:1px solid var(--brd);border-radius:12px;padding:20px;transition:.25s;height:100%;min-height:230px;overflow:hidden;display:flex;flex-direction:column}
.pf-root .scat::before{content:'';position:absolute;top:0;left:-35%;width:35%;height:2px;background:linear-gradient(90deg,transparent,var(--acc),transparent);box-shadow:0 0 12px color-mix(in srgb,var(--acc) 70%,transparent);z-index:-1;animation:skill-line-move 3.8s ease-in-out infinite}
.pf-root .scat:nth-child(2)::before{animation-delay:.65s}
.pf-root .scat:nth-child(3)::before{animation-delay:1.3s}
.pf-root .scat:nth-child(4)::before{animation-delay:1.95s}
.pf-root .scat:nth-child(5)::before{animation-delay:2.6s}
@keyframes skill-line-move{0%{left:-35%;opacity:0}15%,70%{opacity:1}100%{left:100%;opacity:0}}
.pf-root .scat:hover{transform:translateY(-4px);border-color:color-mix(in srgb,var(--acc) 50%,transparent)}
.pf-root .scat .ic{width:40px;height:40px;border-radius:10px;background:color-mix(in srgb,var(--acc) 12%,transparent);display:flex;align-items:center;justify-content:center;color:var(--acc);font-size:.95rem;margin-bottom:11px}
.pf-root .scat h3{font-size:.95rem;margin-bottom:11px}
.pf-root .acard{background:var(--card);border:1px solid var(--brd);border-radius:12px;padding:28px;max-width:800px;margin:auto;text-align:left}
.pf-root .acard h3{margin-bottom:12px;text-align:center;font-weight:700}
.pf-root .acard h3 i{color:var(--acc);margin-right:9px}
.pf-root .acard p{color:var(--mut);font-size:.9rem;margin-bottom:12px}
.pf-root .acard p:last-child{margin-bottom:0}
.pf-root .acard b{color:var(--txt)}
#lb{position:fixed;inset:0;background:rgba(6,10,16,.97);z-index:10050;display:none;align-items:center;justify-content:center;padding:20px}
#lb.on{display:flex}
#lbwrap{position:relative;line-height:0;max-width:92vw;max-height:84vh}
#lbimg{display:block;max-width:92vw;max-height:84vh;width:auto;height:auto;object-fit:contain;border-radius:10px;box-shadow:0 24px 70px rgba(0,0,0,.65)}
#lbx{position:absolute;top:8px;right:8px;width:32px;height:32px;border-radius:50%;background:rgba(6,10,16,.72);border:1px solid rgba(255,255,255,.7);color:#fff;font-size:.85rem;cursor:pointer;display:flex;align-items:center;justify-content:center;line-height:1;box-shadow:0 4px 14px rgba(0,0,0,.45);z-index:5;transition:.2s}
#lbx:hover{background:rgba(6,10,16,.9);border-color:rgba(255,255,255,.9);transform:scale(1.04)}
.lbar{position:absolute;top:50%;transform:translateY(-50%);width:46px;height:46px;border-radius:50%;background:rgba(10,15,22,.85);border:2px solid var(--acc);color:#fff;font-size:1rem;cursor:pointer;display:flex;align-items:center;justify-content:center;transition:.2s;z-index:5}
.lbar:hover{background:var(--acc);color:#06121f}
#lbprev{left:10px}
#lbnext{right:10px}
#lbcount{position:absolute;top:14px;left:14px;background:rgba(10,15,22,.85);border:1px solid var(--brd);color:#cfe0f5;padding:4px 14px;border-radius:20px;font-size:.75rem;z-index:5;line-height:1.5}
#lbcap{position:absolute;left:0;right:0;bottom:-36px;text-align:center;font-size:.82rem;color:#bcd3ee;line-height:1.4}
.pf-root .cgrid{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));grid-auto-rows:1fr;gap:14px;margin-bottom:34px;align-items:stretch}
.pf-root .cgrid>*{min-width:0}
/* ── contact form ── */
.pf-root .cform{background:var(--card);border:1px solid var(--brd);border-radius:12px;padding:28px 24px;margin-bottom:34px}
.pf-root .cform-head{display:flex;align-items:center;gap:14px;margin-bottom:20px}
.pf-root .cform-head>i{width:44px;height:44px;flex-shrink:0;border-radius:12px;background:var(--acc);display:flex;align-items:center;justify-content:center;color:#fff;font-size:1rem}
.pf-root .cform-head h3{font-size:1.05rem}
.pf-root .cform-head p{color:var(--mut);font-size:.78rem;margin-top:2px}
.pf-root .cform-details{display:grid;gap:12px;margin-top:28px}
.pf-root .cform-details p{display:flex;align-items:center;gap:10px;color:var(--txt);font-size:.76rem;font-weight:600}
.pf-root .cform-details i{width:14px;color:var(--acc);text-align:center}
.pf-root .cform-details p:first-child span{font-size:.7rem;letter-spacing:.04em}
.pf-root .cform-grid{display:grid;grid-template-columns:1fr 1fr;gap:12px}
.pf-root .cform-fields label{display:block;color:var(--acc);font-size:.72rem;font-weight:600;margin-top:14px;margin-bottom:6px}
.pf-root .cform-fields>.cform-grid{margin-top:14px}
.pf-root .cfin{width:100%;background:var(--bg2);border:1px solid var(--brd);border-radius:12px;padding:12px 14px;color:var(--txt);font-size:.88rem;font-family:inherit;margin-bottom:12px;transition:.2s}
.pf-root .cfin::placeholder{color:var(--mut);opacity:.75}
.pf-root .cfin:focus{outline:none;border-color:var(--acc);box-shadow:0 0 0 3px color-mix(in srgb,var(--acc) 22%,transparent)}
.pf-root textarea.cfin{resize:vertical;min-height:110px}
.pf-root .cform-foot{display:flex;align-items:center;gap:14px;flex-wrap:wrap;margin-bottom:0}
.pf-root .cform-foot .btn{margin:0}
.pf-root .cform-foot .btn:disabled{opacity:.6;cursor:not-allowed}
.pf-root .cform-msg{font-size:.8rem;line-height:1.5}
.pf-root .cform-msg.ok{color:#34d399}
.pf-root .cform-msg.err{color:#fb7185}
@media(max-width:560px){.pf-root .cform-grid{grid-template-columns:1fr}.pf-root .cform{padding:20px 16px}}
@media(min-width:701px){
 .pf-root .cform{display:grid;grid-template-columns:minmax(230px,.56fr) minmax(0,1.44fr);padding:0;overflow:hidden;align-items:stretch}
 .pf-root .cform-info{padding:22px 24px;background:color-mix(in srgb,var(--card2) 72%,var(--card));border-right:1px solid var(--brd)}
 .pf-root .cform-fields{padding:22px 24px 20px}
 .pf-root .cform-head{display:flex;align-items:center;margin-bottom:0}
 .pf-root .cform-head>i{display:flex;margin-bottom:0}
 .pf-root .cform-details{margin-top:34px}
 .pf-root .cform-fields .cform-grid{gap:12px}
 .pf-root .cform-fields .cfin{margin-top:5px}
 .pf-root .cform-fields textarea.cfin{min-height:92px;max-height:130px}
 .pf-root .cta{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:18px;text-align:center;background:var(--card2);border:1px solid color-mix(in srgb,var(--acc) 38%,var(--brd));border-top:3px solid var(--acc);padding:30px;color:var(--txt)}
 .pf-root .cta-copy{min-width:0;width:100%;text-align:center}
 .pf-root .cta h2{color:var(--txt);max-width:560px;margin-left:auto;margin-right:auto}
 .pf-root .cta p{color:var(--mut);max-width:620px;margin:7px auto 0}
 .pf-root .cta .hbtns{flex-shrink:0;justify-content:center;margin:0 auto}
 .pf-root .cta .bp{background:var(--acc);color:#fff}
 .pf-root .cta .bg2{border-color:color-mix(in srgb,var(--acc) 55%,var(--brd));color:var(--txt);background:transparent;transition:background .3s ease,color .3s ease,border-color .3s ease,transform .3s ease,box-shadow .3s ease}
 .pf-root .cta .bg2:hover{background:var(--acc);border-color:var(--acc);color:#fff;transform:translateY(-2px);box-shadow:0 8px 22px color-mix(in srgb,var(--acc) 38%,transparent)}
}
@media(min-width:701px) and (max-width:850px){
 .pf-root .cta{gap:16px}
 .pf-root .cta .hbtns{width:100%;margin:0;justify-content:center}
}
.pf-root .cc{position:relative;isolation:isolate;overflow:hidden;background:var(--card);border:1px solid var(--brd);border-radius:12px;padding:22px 14px;text-align:center;transition:.25s;display:flex;flex-direction:column;align-items:center;justify-content:center;min-height:150px}
.pf-root .cc::before{content:'';position:absolute;top:0;left:-35%;width:35%;height:2px;background:linear-gradient(90deg,transparent,var(--acc),transparent);box-shadow:0 0 12px color-mix(in srgb,var(--acc) 70%,transparent);z-index:-1;animation:contact-line-move 3.8s ease-in-out infinite}
.pf-root .cc:nth-child(2)::before{animation-delay:.7s}
.pf-root .cc:nth-child(3)::before{animation-delay:1.4s}
.pf-root .cc:nth-child(4)::before{animation-delay:2.1s}
@keyframes contact-line-move{0%{left:-35%;opacity:0}15%,70%{opacity:1}100%{left:100%;opacity:0}}
.pf-root .cc:hover{transform:translateY(-4px);border-color:var(--acc)}
.pf-root .cc .ic{width:46px;height:46px;margin:0 auto 11px;border-radius:12px;background:var(--acc);display:flex;align-items:center;justify-content:center;font-size:1.05rem;color:#fff}
.pf-root .cc h3{font-size:.9rem;margin-bottom:4px}
.pf-root .cc p{color:var(--mut);font-size:.76rem;word-break:break-all}
.pf-root .cta{text-align:center;background:var(--card);border:1px solid var(--brd);border-radius:12px;padding:36px 20px}
.pf-root .cta h2{font-size:clamp(1.25rem,2.8vw,1.7rem);margin-bottom:8px}
.pf-root .cta p{color:var(--mut);max-width:460px;margin:0 auto 20px;font-size:.88rem}
.pf-root .cta .hbtns{justify-content:center}
.pf-root footer{border-top:1px solid var(--brd);padding:22px 0;text-align:center;color:var(--mut);font-size:.8rem}
.pf-root .soc{display:flex;justify-content:center;gap:11px;margin-bottom:11px}
.pf-root .soc a{width:36px;height:36px;border-radius:50%;border:1px solid var(--brd);display:flex;align-items:center;justify-content:center;transition:.25s;color:var(--mut)}
.pf-root .soc a:hover{background:var(--acc);color:#fff;border-color:var(--acc)}
.pf-root .pf-admin-link{color:var(--mut);text-decoration:underline;opacity:.7}
.pf-root .pf-admin-link:hover{color:var(--acc);opacity:1}
.pf-root .hframe,.pf-root .car,.pf-root .feat,.pf-root .scat,.pf-root .acard,.pf-root .cform,.pf-root .cc{border-radius:var(--card-radius,12px)}
.pf-root .feat,.pf-root .scat,.pf-root .acard,.pf-root .cform,.pf-root .cc{box-shadow:var(--card-shadow,0 18px 45px rgba(0,0,0,.22))}
.pf-root #top{position:fixed;bottom:18px;right:18px;width:40px;height:40px;border-radius:50%;background:var(--acc);color:#fff;border:none;font-size:.85rem;z-index:950;opacity:0;pointer-events:none;transition:.3s;cursor:pointer}
.pf-root #top.show{opacity:1;pointer-events:auto}
.pf-root .rv{opacity:0;transform:translateY(24px);transition:.7s cubic-bezier(.2,.7,.3,1)}
.pf-root .rv.show{opacity:1;transform:none}
.pf-noanim .rv{opacity:1;transform:none;transition:none!important}
.pf-noanim *,.pf-noanim *::before,.pf-noanim *::after{animation:none!important;transition:none!important}

/* ===== RESPONSIVE ===== */
@media(min-width:1400px){
 .pf-root .wrap,.pf-root .nin{width:min(1240px,88%)}
 .pf-root .hero h1{font-size:clamp(2.2rem,4vw,3.5rem)}
 .pf-root .himg{max-width:360px}
 .pf-root .hstats b{font-size:1.35rem}
}
@media(min-width:1100px){
 .pf-root .sgrid{grid-template-columns:repeat(5,minmax(0,1fr))}
}
@media(min-width:1800px){
 .pf-root .wrap,.pf-root .nin{width:min(1340px,85%)}
}
@media(max-width:1100px){
 .pf-root #menu{gap:15px}
 .pf-root #menu a{font-size:.82rem}
 .pf-root .nbtn{padding:9px 16px;font-size:.8rem}
 .pf-root .hgrid{gap:34px}
 .pf-root .feat{padding:22px;margin-bottom:64px}
}
@media(max-width:1000px){
 .pf-root .hstats b{font-size:1.15rem}
 .pf-root .f2{gap:24px}
 .pf-root .sgrid{grid-template-columns:repeat(3,minmax(0,1fr))}
}
@media(max-width:900px){
  .pf-root .nin{justify-content:flex-start}
  .pf-root #ham{display:flex;align-items:center;justify-content:flex-start;width:28px;padding:0}
  .pf-root .logo{margin-left:6px}
  .pf-root #menu{position:fixed;top:64px;left:-100%;flex-direction:column;background:var(--bg2);width:min(290px,80%);height:100vh;height:100dvh;padding:26px 22px calc(26px + env(safe-area-inset-bottom));gap:6px;transition:.35s;border-right:1px solid var(--brd);align-items:stretch;overflow-y:auto;-webkit-overflow-scrolling:touch}
  .pf-root #menu.open{left:0;box-shadow:24px 0 60px rgba(0,0,0,.55)}
  .pf-root #menu li{width:100%}
  .pf-root #menu a{display:block;width:100%;font-size:.98rem;padding:11px 4px;border-bottom:1px solid var(--brd)}
  .pf-root #menu li:last-child a{border-bottom:none}
 .pf-root .nbtn{display:none}
 .pf-root .f2{grid-template-columns:minmax(0,1fr);gap:32px}
 .pf-root .f2.rev .ftext{order:0}
 .pf-root .hero{min-height:auto;align-items:flex-start;padding-top:110px;padding-bottom:44px}
 .pf-root .hgrid{grid-template-columns:minmax(0,1fr) clamp(88px,30vw,180px);grid-template-areas:"intro photo" "desc photo" "btns btns" "stats stats";gap:0 14px;align-items:start}
 .pf-root .hintro{align-self:start}
 .pf-root .hdesc{margin-bottom:0}
 .pf-root .hbtns{margin-top:18px}
 .pf-root .hphoto{align-self:center;width:100%}
 .pf-root .himg{margin:0;max-width:100%}
 .pf-root .hcap{display:none}
 .pf-root .fchips{display:none}
 .pf-root .hstats{margin-top:12px}
 .pf-root .feat{margin-bottom:56px}
 .pf-root .shead{margin-bottom:38px}
}
@media(max-width:768px){
  .pf-root section{padding:54px 0}
  .pf-root .hero{padding-bottom:24px}
  .pf-root section{padding-top:42px}
  .pf-root .feat{padding:18px;margin-bottom:42px}
 .pf-root .hstats{gap:8px}
  .pf-root .hstats div{padding:10px 5px;border-radius:9px}
  .pf-root .hstats b{font-size:1rem}
  .pf-root .hstats span{font-size:.58rem;line-height:1.15;overflow-wrap:break-word}
 .pf-root .scap{font-size:.7rem;padding-bottom:27px}
 .pf-root .cbtn{width:38px;height:38px;font-size:.78rem}
 .pf-root .cprev{left:6px}.pf-root .cnext{right:6px}
 .pf-root .cdots span{width:9px;height:9px}
 .pf-root .cdots span.on{width:22px}
 .pf-root .hbtns .btn{flex:1 1 auto;justify-content:center;min-width:140px}
 .pf-root .cta .hbtns .btn{flex:0 1 auto}
 .pf-root .pgroup{margin-bottom:26px}
 .pf-root .pgroup span{font-size:.78rem;padding:7px 15px}
 .pf-root .cgrid{grid-template-columns:repeat(2,minmax(0,1fr))}
 .pf-root .shead{margin-bottom:32px}
 #lb{padding:12px}
 #lbimg{max-width:94vw;max-height:70vh}
  #lbcap{position:fixed;bottom:calc(10px + env(safe-area-inset-bottom));left:12px;right:12px;font-size:.75rem;line-height:1.3}
 #lbx{width:42px;height:42px;top:8px;right:8px;font-size:1rem}
 .lbar{width:42px;height:42px;font-size:.9rem}
 #lbprev{left:6px}#lbnext{right:6px}
 #lbcount{font-size:.68rem;top:10px;left:10px}
 .pf-root #top{width:44px;height:44px;bottom:calc(16px + env(safe-area-inset-bottom));right:calc(14px + env(safe-area-inset-right))}
}
@media(max-width:540px){
  .pf-root .hero{padding-top:100px}
  .pf-root .hero{padding-bottom:22px}
 .pf-root .hero p{font-size:.9rem}
 .pf-root .hbtns{flex-direction:row;flex-wrap:nowrap;gap:10px}
 .pf-root .hbtns .btn{width:auto;flex:1 1 0;min-width:0;padding:11px 12px;font-size:.8rem;justify-content:center;gap:7px;white-space:nowrap}
 .pf-root .cta .hbtns{flex-direction:row;flex-wrap:wrap}
 .pf-root .cta .hbtns .btn{width:auto;flex:1 1 auto}
 .pf-root .flinks .fl{width:100%;justify-content:center}
 .pf-root .feat{padding:16px;margin-bottom:42px}
 .pf-root .f2{gap:26px}
 .pf-root .acard{padding:24px 18px}
  .pf-root section{padding:38px 0}
 .pf-root .hstats{gap:6px}
 .pf-root .hstats div{padding:9px 3px;border-radius:8px}
 .pf-root .hstats b{font-size:.9rem}
 .pf-root .hstats span{font-size:.54rem}
}
@media(max-width:420px){
 .pf-root .wrap{width:92%}
 .pf-root .hero h1{font-size:1.75rem}
 .pf-root .typed{font-size:.92rem}
 .pf-root .hero p{font-size:.88rem}
 .pf-root .hstats b{font-size:.9rem}
 .pf-root .hstats span{font-size:.5rem}
 .pf-root .feat{margin-bottom:38px}
 .pf-root .feat h3{font-size:1.05rem}
  .pf-root .feat p{font-size:.83rem;min-height:0}
 .pf-root .feat .sub{font-size:.78rem}
 .pf-root .fl{padding:8px 13px;font-size:.76rem}
 .pf-root .tags .tag{font-size:.68rem;padding:4px 10px}
 .pf-root .htag{font-size:.7rem;padding:5px 13px}
  .pf-root .cgrid{grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
  .pf-root .cc{min-height:132px;padding:16px 7px}
  .pf-root .cc .ic{width:40px;height:40px;margin-bottom:8px;font-size:.9rem}
  .pf-root .cc h3{font-size:.78rem}
  .pf-root .cc p{font-size:.62rem;line-height:1.3}
 .pf-root .sgrid{grid-template-columns:minmax(0,1fr)}
 .pf-root .acard{padding:22px 16px}
 .pf-root .hcap b{font-size:.92rem}
 .pf-root .fchip{font-size:.7rem;padding:5px 11px}
 .pf-root .logo{font-size:1.05rem}
 #lbx{width:38px;height:38px}
 .pf-root .shead span{font-size:.66rem;letter-spacing:2px}
 .pf-root .pgroup span{width:100%;justify-content:center;text-align:center}
}
@media(max-width:360px){
 .pf-root .hero{padding-top:96px}
 .pf-root .hero h1{font-size:1.55rem}
 .pf-root .typed{font-size:.86rem}
 .pf-root .hstats b{font-size:.85rem}
 .pf-root .hstats span{font-size:.48rem}
 .pf-root .btn{padding:11px 18px;font-size:.82rem}
 .pf-root .cbtn{width:34px;height:34px;font-size:.7rem}
 .pf-root .cdots{gap:5px}
 .pf-root .cdots span{width:8px;height:8px}
 .pf-root .cdots span.on{width:18px}
 .pf-root .logo{font-size:1rem}
 .pf-root .htag{font-size:.65rem;padding:5px 11px}
}
@media(max-width:320px){
 .pf-root .wrap{width:94%}
 .pf-root .hstats{gap:4px}
 .pf-root .hstats div{padding:8px 2px}
 .pf-root .hstats b{font-size:.8rem}
 .pf-root .hstats span{font-size:.46rem}
 .pf-root .cta{padding:28px 14px}
 .pf-root .feat{padding:14px}
}
@media(max-height:500px) and (orientation:landscape){
 .pf-root .hero{min-height:auto;padding-top:78px;padding-bottom:36px}
 .pf-root .hero h1{font-size:1.6rem;margin-bottom:6px}
 .pf-root .typed{min-height:1.6em;margin-bottom:8px}
 .pf-root .hero p{margin-bottom:14px;font-size:.85rem}
 .pf-root .hstats{margin-top:18px}
 .pf-root .himg{max-width:180px}
 .pf-root .fchips{display:none}
 .pf-root section{padding:44px 0}
}
@media(prefers-reduced-motion:reduce){
 .pf-root *,.pf-root *::before,.pf-root *::after{animation-duration:.01ms!important;animation-iteration-count:1!important;transition-duration:.01ms!important}
 html{scroll-behavior:auto}
 .pf-root .rv{opacity:1;transform:none}
}
`;
