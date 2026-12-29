import { portfolioFonts, projectText, renderBold } from "@/lib/portfolioDisplay";
import { isWhatsApp, isWhatsAppLink, whatsappLink } from "@/lib/contact";
import "./projects.css";
import "./projectDetail.css";
import { Link, useLocation } from "react-router-dom";
import { SkillOrbit } from "./SkillOrbit";
import { useColorMode } from "@/hooks/useColorMode";
import { Sun, Moon } from "lucide-react";
 

import { useEffect, useMemo, useRef, useState, useCallback } from "react";
import type { SitePayload, SlideImage, LinkItem, ChipWithAlts, ThemeConfig, ProjectData } from "@/lib/types";

// ─── helpers ───


const PROJECT_DESCRIPTIONS: Record<string, string> = {
  "Petronas — Malaysia Bid Round (MBR 2026)": "**PETRONAS MBR 2026** is a bidding platform with interactive maps, exploration opportunities and rich media content. It connects live APIs with a clear, responsive interface so users can explore opportunities and project information quickly.",
  "CAB — Marketing Website": "A responsive marketing and e-commerce website for custom buttons and trade-show giveaways. It helps customers discover products, explore options and move smoothly from browsing to enquiry.",
  "CAB — Interactive Design Studio": "An interactive workspace for designing custom QR buttons with live previews and flexible options. Cloudinary assets and a complete checkout flow make the experience fast, visual and easy to use.",
  "CAB — Admin Dashboard": "A secure admin dashboard for managing orders, leads, templates and categories in one place. Business analytics and organized workflows help the team monitor activity and keep operations efficient.",
  "Luna — Admin Dashboard": "A health platform dashboard for wearable data, device management and patient insights. It brings voice-AI sessions, activity information and operational controls together in a focused workspace.",
  "Luna — Mobile Application": "A health tracking application that connects wearable data with voice-AI chat and personalized activity insights. Users can review progress, understand their data and stay engaged with daily wellness goals.",
  "ZOELIT — User Panel · Storefront": "A complete e-commerce storefront with product catalog, filters, cart and Stripe checkout. Customer dashboards, orders and wishlist features provide a smooth shopping experience from discovery to delivery.",
  "ZOELIT — User Panel": "**ZOELIT User Panel** is a complete e-commerce storefront built with Next.js and a Node.js/Express REST API. It covers product catalog browsing, category and price filters, product details, cart, wishlist, customer dashboard and order tracking, with Stripe checkout and automated email confirmations. Ingram Micro sync keeps inventory and pricing accurate, MongoDB stores products, orders and customers, while Cloudinary and Firebase power media delivery and real-time store updates.",
  "ZOELIT — Admin Dashboard": "An operations dashboard for order management, inventory synchronization and product workflows. Analytics and organized controls help administrators manage the storefront and track business activity efficiently.",
  "Gesture Control": "A real-time computer-vision application that tracks hand gestures and uses them to control system volume. It combines camera input with responsive interaction to create a hands-free desktop experience.",
};


function projectDescription(title: string, current: string): string {
  return projectText(current).trim() || PROJECT_DESCRIPTIONS[title] || (/^Luna Mobile Application$/i.test(title) ? PROJECT_DESCRIPTIONS["Luna — Mobile Application"] : "");
}

/** Include a second sentence when it fits the project preview. */
function conciseDescription(text: string, maxLen = 330): string {
  const clean = text.replace(/\s+/g, " ").trim();
  if (!clean) return "";
  const sentences = clean.split(/(?<=[.!?])\s+/);
  const preview = sentences.slice(0, 2).join(" ");
  if (preview.length <= maxLen) return preview;
  const first = sentences[0];
  if (first.length <= maxLen) return first;
  const cut = first.slice(0, maxLen - 1);
  const space = cut.lastIndexOf(" ");
  return cut.slice(0, space > 90 ? space : maxLen - 1).replace(/[,;:\-–—]+$/, "") + "…";
}

/** Keep only loadable image URLs so a blank/broken entry never renders as an icon. */
function usableImages(images: SlideImage[] | undefined): SlideImage[] {
  return (Array.isArray(images) ? images : [])
    .filter((img) => img && typeof img.url === "string" && /^(https?:\/\/|\/|data:image\/)/i.test(img.url.trim()))
    .map((img) => ({ url: img.url.trim(), caption: projectText(img.caption).trim() }));
}

/** Remove duplicate/blank link buttons before rendering. */
function usableLinks(links: LinkItem[] | undefined): LinkItem[] {
  const seen = new Set<string>();
  const out: LinkItem[] = [];
  for (const link of Array.isArray(links) ? links : []) {
    if (!link || typeof link.href !== "string" || typeof link.label !== "string") continue;
    const href = link.href.trim();
    const label = link.label.trim();
    if (!href || !label) continue;
    const key = href.replace(/\/+$/, "").toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({ label, href, icon: link.icon });
  }
  return out;
}

function hexToRgba(hex: string, alpha: number): string {
  const m = (hex || "#4d9fff").replace("#", "");
  const full = m.length === 3 ? m.split("").map((c) => c + c).join("") : m;
  const n = parseInt(full, 16);
  if (isNaN(n)) return `rgba(77,159,255,${alpha})`;
  const r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  return `rgba(${r},${g},${b},${alpha})`;
}

// Google Fonts rejects weights a family does not provide, so keep a safe set per family.
const FONT_WEIGHTS: Record<string, string> = {
  "Space Grotesk": "wght@400;500;600;700",
  "Playfair Display": "wght@400;500;600;700",
};
function fontUrl(fonts: string[]): string {
  const fam = [...new Set(fonts)]
    .filter(Boolean)
    .map((f) => `family=${encodeURIComponent(f)}:${FONT_WEIGHTS[f] || "wght@400;500;600;700;800"}`)
    .join("&");
  return `https://fonts.googleapis.com/css2?${fam}&display=swap`;
}

// ─── rotating chip ───

function useCompactHero() {
  const [compact, setCompact] = useState(() => window.matchMedia("(max-width: 700px)").matches);
  useEffect(() => {
    const media = window.matchMedia("(max-width: 700px)");
    const update = () => setCompact(media.matches);
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);
  return compact;
}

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
  images, icon, alt, onOpen, lightboxOpen,
}: {
  lightboxOpen: boolean;
  images: SlideImage[]; icon: string; alt: string; onOpen: (i: number, slides: SlideImage[]) => void;
}) {
  const [idx, setIdx] = useState(0);
  const [broken, setBroken] = useState<Set<string>>(() => new Set());
  const [portrait, setPortrait] = useState(0);
  const [shown, setShown] = useState("");

  const touchX = useRef(0);
  const slides = useMemo(() => images.filter((img) => !broken.has(img.url)), [images, broken]);
  const count = slides.length;
  const safeIdx = count > 0 ? idx % count : 0;
  const gallery = useRef<HTMLDivElement>(null);
  const [reducedMotion] = useState(() => window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  const [visible, setVisible] = useState(false);
  const nextUrl = count > 1 ? slides[(safeIdx + 1) % count].url : "";

  useEffect(() => {
    if (!gallery.current || count < 2) return;
    const observer = new IntersectionObserver(([entry]) => {
      setVisible(entry.intersectionRatio >= .4);
    }, { threshold: .4 });
    observer.observe(gallery.current);
    return () => observer.disconnect();
  }, [count]);

  useEffect(() => {
    if (!visible || reducedMotion || lightboxOpen || !nextUrl) return;
    const next = new Image();
    next.src = nextUrl;
    const advance = () => {
      if (document.hidden || gallery.current?.matches(":active")) {
        timer = window.setTimeout(advance, 3000);
      } else if (!next.complete) {
        next.onload = next.onerror = advance;
      } else if (next.naturalWidth) {
        setIdx((safeIdx + 1) % count);
      } else {
        setBroken(prev => new Set(prev).add(nextUrl));
      }
    };
    let timer = window.setTimeout(advance, 3000);
    return () => {
      window.clearTimeout(timer);
      next.onload = next.onerror = null;
    };
  }, [visible, reducedMotion, lightboxOpen, nextUrl, safeIdx, count]);

  useEffect(() => {
    setIdx((i) => (count > 0 ? i % count : 0));
  }, [count]);

  if (!count) return (
    <div className="work-empty"><i className={icon} /> Screenshots coming soon</div>
  );

  const current = slides[safeIdx];
  const first = Math.max(0, Math.min(safeIdx - 1, count - 4));
  const go = (step: number) => setIdx((safeIdx + step + count) % count);
  return (
    <div ref={gallery} role="group" aria-label={alt + " screenshots"} className={portrait > 0 ? "app-gallery" : "web-gallery"}>
      <div className="work-display" style={{ "--screen-ratio": portrait } as React.CSSProperties}>
        {portrait > 0 && count > 2 && [-1, 1].map(step => {
          const neighbor = slides[(safeIdx + step + count) % count];
          return (
            <button key={step} type="button" className={step < 0 ? "app-adjacent before" : "app-adjacent after"}
              aria-label={step < 0 ? "Show previous screen" : "Show next screen"} onClick={() => go(step)}>
              <img src={neighbor.url} alt="" loading="lazy" />
            </button>
          );
        })}
      <button type="button" className="work-stage" aria-label={"Expand " + alt}
        onClick={() => onOpen(safeIdx, slides)}
        onTouchStart={event => { touchX.current = event.touches[0].clientX; }}
        onTouchEnd={event => {
          const dx = event.changedTouches[0].clientX - touchX.current;
          if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1);
        }}>
        {shown && shown !== current.url && <img src={shown} alt="" className="slide-out" />}
        <img key={current.url} src={current.url} alt={current.caption || alt} loading="lazy"
          onLoad={({currentTarget: image}) => {
            setPortrait(image.naturalHeight > image.naturalWidth ? image.naturalWidth / image.naturalHeight : 0);
            if (!shown || reducedMotion || !image.animate) setShown(current.url);
            else if (shown !== current.url) {
              const fade = image.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 480, easing: "ease-in-out", fill: "forwards" });
              fade.onfinish = () => { if (image.isConnected) setShown(current.url); };
            }
          }}
          onError={() => setBroken(prev => new Set(prev).add(current.url))} />
      </button>
      </div>
      {count > 1 && <div className="gallery-tools">
        <button aria-label="Previous slide" type="button" onClick={() => go(-1)}><i className="fa-solid fa-chevron-left" /></button>
        {portrait > 0 ? (
          <div className="app-progress" aria-hidden="true"><span style={{width: ((safeIdx + 1) / count * 100) + "%"}} /></div>
        ) : <div className="work-previews">
          {slides.slice(first, first + 4).map((image, offset) => (
            <button key={image.url} type="button" aria-label={"Show screenshot " + (first + offset + 1)}
              aria-pressed={first + offset === safeIdx} onClick={() => setIdx(first + offset)}>
              <img loading="lazy" fetchPriority="low" src={image.url} alt="" />
            </button>
          ))}
        </div>}
        <span className="gallery-count">{safeIdx + 1} / {count}</span>
        <button aria-label="Next slide" type="button" onClick={() => go(1)}><i className="fa-solid fa-chevron-right" /></button>
      </div>}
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
  const count = data.images.length;
  const [zoom, setZoom] = useState({ scale: 1, x: 0, y: 0 });
  const gesture = useRef({ ...zoom, cx: 0, cy: 0, distance: 0, swipe: false });
  const go = useCallback((d: number) => {
    setZoom({ scale: 1, x: 0, y: 0 });
    setIdx(i => (i + d + count) % count);
  }, [count]);

  function measure(e: React.TouchEvent) {
    const [a, b = a] = [e.touches[0], e.touches[1]];
    const rect = e.currentTarget.getBoundingClientRect();
    return {
      cx: (a.clientX + b.clientX - rect.left - rect.right) / 2,
      cy: (a.clientY + b.clientY - rect.top - rect.bottom) / 2,
      distance: Math.hypot(b.clientX - a.clientX, b.clientY - a.clientY),
    };
  }
  function onTouchStart(e: React.TouchEvent) {
    gesture.current = { ...zoom, ...measure(e), swipe: e.touches.length === 1 && zoom.scale === 1 };
  }
  function onTouchMove(e: React.TouchEvent) {
    const start = gesture.current;
    if (start.swipe) return;
    const { cx, cy, distance } = measure(e);
    const scale = Math.max(1, Math.min(5, start.distance ? start.scale * distance / start.distance : start.scale));
    const limit = (offset: number, size: number) => {
      const max = size * (scale - 1) / 2;
      return Math.min(max, Math.max(-max, offset));
    };
    setZoom({
      scale,
      x: limit(cx - (start.cx - start.x) * scale / start.scale, e.currentTarget.clientWidth),
      y: limit(cy - (start.cy - start.y) * scale / start.scale, e.currentTarget.clientHeight),
    });
  }
  function onTouchEnd(e: React.TouchEvent) {
    if (e.touches.length) {
      gesture.current = { ...zoom, ...measure(e), swipe: false };
      return;
    }
    if (!gesture.current.swipe || count < 2) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const dx = e.changedTouches[0].clientX - rect.left - rect.width / 2 - gesture.current.cx;
    const dy = e.changedTouches[0].clientY - rect.top - rect.height / 2 - gesture.current.cy;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) go(dx < 0 ? 1 : -1);
  }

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
      <div id="lbwrap">
        <div style={{ touchAction: "none", overflow: "hidden" }}
          onTouchStart={onTouchStart} onTouchMove={onTouchMove} onTouchEnd={onTouchEnd}
          onDoubleClick={() => setZoom({ scale: zoom.scale > 1 ? 1 : 2, x: 0, y: 0 })}>
          <img id="lbimg" src={img.url} alt={img.caption || ""} draggable={false}
            style={{ transform: "translate(" + zoom.x + "px," + zoom.y + "px) scale(" + zoom.scale + ")" }} />
        </div>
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

// ─── project details page (description + technologies) ───

function projectSlug(project: Pick<ProjectData, "id" | "title">): string {
  const slug = projectText(project.title).toLowerCase().normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
  return slug || project.id;
}

function ProjectHeading({ title, as: Heading = "h1" }: { title: string; as?: "h1" | "h3" }) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    const el = heading.current;
    if (!el) return;
    const label = el.querySelector("span")!;
    const fit = () => {
      el.style.removeProperty("font-size");
      const width = label.offsetWidth;
      if (width > el.clientWidth) {
        const size = parseFloat(getComputedStyle(el).fontSize);
        el.style.fontSize = Math.max(11, size * (el.clientWidth - 2) / width) + "px";
      }
    };
    const observer = new ResizeObserver(fit);
    observer.observe(el.parentElement!);
    observer.observe(label);
    document.fonts.ready.then(fit);
    return () => observer.disconnect();
  }, [title]);
  return <Heading ref={heading}><span>{title.toUpperCase()}</span></Heading>;
}

function ProjectDetail({ project, animate }: { project: ProjectData; animate: boolean }) {
  const p = project;
  const title = projectText(p.title).replace(/\bMoble\b/i, "Mobile");
  const summary = projectDescription(title, p.description) || projectText(p.subtitle);
  const links = usableLinks(p.links);
  const tags = (Array.isArray(p.tags) ? p.tags : []).filter((tag) => tag && tag.label && tag.label.trim());
  const eyebrow = (p.badge || p.divider || "").trim();
  const paragraphs = summary.split(/\n+/).map((para) => para.trim()).filter(Boolean);

  return (
    <main className="pd-page" data-animate={animate ? "true" : "false"}>
      <div className="pd-wrap">
        <Link to="/projects" className="pd-back">
          <i className="fa-solid fa-arrow-left" aria-hidden="true"></i> Back to Projects
        </Link>

        <header className="pd-hero">
          {eyebrow && <span className="pd-eyebrow">{eyebrow}</span>}
          <ProjectHeading title={title} />
          {p.subtitle && <p className="pd-subtitle">{projectText(p.subtitle)}</p>}
        </header>

        <div className="pd-grid">
          <section className="pd-card pd-single" aria-label={`${title} details`}>
            <div className="pd-block pd-block-about" aria-labelledby="pd-about-title">
              <div className="pd-card-head">
                <span className="pd-card-icon" aria-hidden="true"><i className="fa-solid fa-align-left"></i></span>
                <div>
                  <h2 id="pd-about-title">Project Overview</h2>
                  <p>What was built &amp; how it works</p>
                </div>
              </div>
              {paragraphs.length > 0 ? (
                <div className="pd-desc">
                  {paragraphs.map((para, i) => <p key={i}>{renderBold(para)}</p>)}
                </div>
              ) : (
                <p className="pd-empty">No description added for this project yet.</p>
              )}
            </div>

            <div className="pd-block pd-block-stack" aria-labelledby="pd-stack-title">
              <div className="pd-card-head">
                <span className="pd-card-icon" aria-hidden="true"><i className="fa-solid fa-layer-group"></i></span>
                <div>
                  <h2 id="pd-stack-title">Technologies Used</h2>
                  <p>{tags.length > 0 ? `${tags.length} tool${tags.length === 1 ? "" : "s"} powering this project` : "Tools & technologies"}</p>
                </div>
                {tags.length > 0 && <span className="pd-count-badge" aria-hidden="true">{tags.length}</span>}
              </div>
              {tags.length > 0 ? (
                <ul className="pd-tech-grid" aria-label={`${title} technologies`}>
                  {tags.map((tag, i) => (
                    <li className="pd-tech" key={tag.label + i} style={{ "--i": i } as React.CSSProperties}>
                      <span className="pd-tech-icon" aria-hidden="true"><i className={tag.icon || "fa-solid fa-code"}></i></span>
                      <span className="pd-tech-label">{tag.label}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="pd-empty">No technologies listed for this project yet.</p>
              )}
              <div className="pd-stack-foot">
                <Link to="/projects" className="btn pd-btn">
                  <i className="fa-solid fa-arrow-left" aria-hidden="true"></i> All Projects
                </Link>
                {links.slice(0, 1).map((link) => (
                  <a key={link.href} href={link.href} target="_blank" rel="noopener noreferrer" className="btn pd-btn">
                    <i className={link.icon || "fa-solid fa-arrow-up-right-from-square"} aria-hidden="true"></i>
                    {link.label}
                  </a>
                ))}
              </div>
            </div>
          </section>
        </div>
      </div>
    </main>
  );
}

function ProjectNotFound() {
  return (
    <main className="pd-page">
      <div className="pd-wrap">
        <div className="pd-notfound-card">
          <span className="pd-medallion" aria-hidden="true"><i className="fa-solid fa-compass-drafting"></i></span>
          <h1>Project not found</h1>
          <p>The project you are looking for does not exist or is no longer available.</p>
          <Link to="/projects" className="btn bp">
            <i className="fa-solid fa-arrow-left" aria-hidden="true"></i> View All Projects
          </Link>
        </div>
      </div>
    </main>
  );
}

// ─── main portfolio ───

// fallback theme — agar API payload me theme keys missing hon (purana partial save)
// to bhi colors/fonts kabhi undefined na hon (warna navbar bg transparent ho jata hai)
const FALLBACK_THEME: ThemeConfig = {
  acc: "#4d9fff", accD: "#3682e8",
  bg: "#07111f", bg2: "#0d1b2d", card: "#11243a", card2: "#172f49",
  txt: "#eef4fb", mut: "#9fb2c8",
  fontHeading: "Manrope", fontBody: "Inter",
  cursor: false, animations: true,
};

// A document owns one visit across SPA route changes and React effect replays.
let visitId = "";
let hiddenSince = 0;
const activeTimeByPath = new Map<string, number>();
const randomId = (): string => globalThis.crypto?.randomUUID?.() ?? Date.now() + "-" + Math.random().toString(36).slice(2);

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
  const mode = useColorMode("portfolio");
  const location = useLocation();
  if (mode.light) {
    Object.assign(t, { bg:"#fcfdff", bg2:"#f2f5fa", card:"#ffffff", card2:"#edf1f7", txt:"#162238", mut:"#475770" });
  }
  const rgb = t.acc.replace("#","").replace(/^(.)(.)(.)$/, "$1$1$2$2$3$3");
  const [r,g,b] = [0,2,4].map(i => {
    const c = parseInt(rgb.slice(i,i+2),16)/255;
    return c <= .04045 ? c/12.92 : ((c+.055)/1.055)**2.4;
  });
  const luminance = .2126*r + .7152*g + .0722*b;
  const adjust = mode.light ? luminance > .15 : luminance < .30;
  Object.assign(t, portfolioFonts(savedTheme));
  const whatsapp = whatsappLink(config.contact.whatsappNumber);
  const sectionVisible = (key: string) => t.sectionVisibility?.[key] !== false;

  const [menuOpen, setMenuOpen] = useState(false);
  const [active, setActive] = useState("home");
  const [lb, setLb] = useState<{ images: SlideImage[]; idx: number } | null>(null);
  const [heroErr, setHeroErr] = useState(false);
  const compactHero = useCompactHero();
  const heroText = (text: string) => compactHero
    ? text.replace(/MERN Stack Developer/gi, "Full Stack Developer")
    : text;
  const [typed, setTyped] = useState("");
  const progRef = useRef<HTMLDivElement>(null);
  const analyticsPath = location.pathname;
  const viewedSections = useRef<Set<string>>(new Set());

  // @cv button ab single-page CV route pe le jata hai
  const btnHref = (href: string) => (isWhatsAppLink(href) ? whatsapp : href === "@cv" ? "/cv?from=portfolio" : href);
  // Section anchors (#projects) → clean routes (/projects) so they also work from the project page.
  const routeHref = (href: string) => {
    const value = (href || "#home").trim();
    if (isWhatsAppLink(value)) return whatsapp || "#";
    if (value === "@cv") return "/cv?from=portfolio";
    if (value === "#" || value === "" || value === "#home") return "/";
    if (value.startsWith("#")) return "/" + value.slice(1);
    return value;
  };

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
    const storageKey = "pf-analytics-visitor";
    let visitorId = randomId();
    try {
      visitorId = localStorage.getItem(storageKey) || visitorId;
      localStorage.setItem(storageKey, visitorId);
    } catch { /* Storage disabled. Keep tracking this visit only. */ }
    visitId ||= randomId();
    let started = Date.now();
    let elapsed = activeTimeByPath.get(analyticsPath) || 0;
    let active = !document.hidden;
    const send = (durationSeconds = Math.round((elapsed + (active ? Date.now() - started : 0)) / 1000), keepalive = false) => {
      const body = JSON.stringify({
        visitorId, sessionId: visitId, path: analyticsPath, title: document.title,
        referrer: document.referrer, durationSeconds,
        sections: Array.from(viewedSections.current),
      });
      // The app's fetch wrapper routes /api to the deployed backend even on unload.
      void fetch("/api/analytics/track", {
        method: "POST", headers: { "Content-Type": "application/json" }, body, keepalive,
      }).catch(() => {});
    };
    const pause = () => {
      if (!active) return;
      hiddenSince = Date.now();
      elapsed += hiddenSince - started;
      active = false;
      send(undefined, true);
    };
    const resume = (restored = false) => {
      if (restored || (hiddenSince && Date.now() - hiddenSince >= 30 * 60_000)) {
        visitId = randomId();
        activeTimeByPath.clear();
        elapsed = 0;
        viewedSections.current.clear();
      }
      hiddenSince = 0;
      started = Date.now();
      active = !document.hidden;
      if (active) send();
    };
    const visibility = () => document.hidden ? pause() : resume();
    const onShow = (event: PageTransitionEvent) => { if (event.persisted) resume(true); };
    if (active) resume();
    const heartbeat = window.setInterval(() => { if (active) send(); }, 15000);
    document.addEventListener("visibilitychange", visibility);
    window.addEventListener("pagehide", pause);
    window.addEventListener("pageshow", onShow);
    return () => {
      window.clearInterval(heartbeat);
      document.removeEventListener("visibilitychange", visibility);
      window.removeEventListener("pagehide", pause);
      window.removeEventListener("pageshow", onShow);
      activeTimeByPath.set(analyticsPath, elapsed + (active ? Date.now() - started : 0));
      if (active) send(undefined, true);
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
    if (!t.animations) { setTyped(heroText(config.hero.roles[0] || "")); return; }
    const roles = config.hero.roles.length ? config.hero.roles : ["Developer"];
    let i = 0, j = 0, del = false, stop = false;
    let timer: ReturnType<typeof setTimeout>;
    const tick = () => {
      if (stop) return;
      const r = heroText(roles[i % roles.length]);
      setTyped(del ? r.slice(0, --j) : r.slice(0, ++j));
      let d: number;
      if (!del && j === r.length) { del = true; d = 1500; }
      else if (del && j === 0) { del = false; i++; d = 320; }
      else d = del ? 35 : 65;
      timer = setTimeout(tick, d);
    };
    timer = setTimeout(tick, 200);
    return () => { stop = true; clearTimeout(timer); };
  }, [config.hero.roles, t.animations, compactHero]);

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
  }, [updatedAt, t.animations, location.pathname]);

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
  }, [updatedAt, location.pathname]);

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

  // Router-driven navigation (e.g. project detail page → /projects or back).
  useEffect(() => {
    const clean = location.pathname.replace(/^\/+|\/+$/g, "");
    if (/^project\//.test(clean)) {
      window.scrollTo({ top: 0, behavior: "auto" });
      return;
    }
    if (clean === "") {
      window.scrollTo({ top: 0, behavior: "auto" });
      setActive("home");
      return;
    }
    if (["home", "projects", "skills", "about", "contact"].includes(clean)) {
      const frame = requestAnimationFrame(() => {
        const target = document.getElementById(clean);
        const top = target ? target.getBoundingClientRect().top + window.scrollY - 76 : 0;
        window.scrollTo({ top: Math.max(0, top), behavior: "instant" });
        setActive(clean);
      });
      return () => cancelAnimationFrame(frame);
    }
  }, [location.pathname]);

  // scroll progress + back to top
  useEffect(() => {
    const onScroll = () => {
      const h = document.documentElement;
      const max = h.scrollHeight - h.clientHeight;
      if (progRef.current) progRef.current.style.width = (h.scrollTop / (max || 1)) * 100 + "%";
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
    "--txt": t.txt, "--mut": t.mut, "--acc": t.acc, "--acc-d": t.accD,
    "--brd": mode.light ? "color-mix(in srgb,var(--accent-text) 18%,transparent)" : hexToRgba(t.acc, 0.18),
    "--on-acc": luminance > .18 ? "#07111f" : "#fff",
    "--accent-text": adjust ? (mode.light ? "color-mix(in srgb,var(--acc) 49%,#101828)" : "color-mix(in srgb,var(--acc) 58%,white)") : t.acc,
    "--success": mode.light ? "#047857" : "#34d399",
    "--error": mode.light ? "#be123c" : "#fb7185",
    colorScheme: mode.light ? "light" : "dark",
    "--fh": `'${t.fontHeading}',sans-serif`, "--fb": `'${t.fontBody}',sans-serif`,
    "--heading-weight": String(t.headingWeight ?? 700),
    "--heading-size": `${t.headingSize ?? 50}px`,
    "--body-size": `${t.bodySize ?? 16}px`,
    "--body-line": String(t.bodyLineHeight ?? 1.7),
    "--heading-line": String(t.headingLineHeight ?? 1.24),
    "--section-space": `${t.sectionSpacing ?? 100}px`,
    "--content-width": `${t.contentWidth ?? 1100}px`,
    "--component-space": `${t.componentSpacing ?? 24}px`,
    "--nav-gap": `${t.navGap ?? 22}px`,
    "--nav-height": `${t.navHeight ?? 64}px`,
    "--card-radius": `${t.cardRadius ?? 12}px`,
    "--card-shadow": t.shadows === false ? "none" : mode.light ? "0 8px 28px #1725410d" : "0 12px 32px #0002",
  } as React.CSSProperties;

  // Dedicated project page: /project/<slug> — description + technologies.
  const detailMatch = location.pathname.match(/^\/project\/([^/]+)\/?$/);
  if (detailMatch) {
    let key = detailMatch[1];
    try { key = decodeURIComponent(key); } catch { /* keep raw key */ }
    const project = projects.find((p) => p.visible !== false && (projectSlug(p) === key.replace(/^zeolit\b/, "zoelit") || p.id === key));
    return (
      <div className="pf-root pd-root" style={cssVars}>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="stylesheet" href={fontUrl([t.fontHeading, t.fontBody])} />
        <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.2/css/all.min.css" />
        <style dangerouslySetInnerHTML={{ __html: PORTFOLIO_CSS }} />

        {/* Same fixed navbar as the main portfolio, kept available on every screen. */}
        <nav>
          <div className="nin">
            <button id="ham" aria-label="Menu" onClick={() => setMenuOpen((v) => !v)}>
              <i className={menuOpen ? "fa-solid fa-xmark" : "fa-solid fa-bars"}></i>
            </button>
            <Link to="/" className="logo" onClick={() => setMenuOpen(false)}>
              {config.navbar.logoText}<b>{config.navbar.logoSuffix}</b>
            </Link>
            <ul id="menu" className={menuOpen ? "open" : ""}>
              {config.navbar.links.map((l) => {
                const href = routeHref(l.href);
                const cls = l.href === "#projects" ? "act" : "";
                return (
                  <li key={l.href + l.label}>
                    {/^https?:/i.test(href)
                      ? <a href={href} className={cls} target="_blank" rel="noopener noreferrer" onClick={() => setMenuOpen(false)}>{l.label}</a>
                      : <Link to={href} className={cls} onClick={() => setMenuOpen(false)}>{l.label}</Link>}
                  </li>
                );
              })}
            </ul>
            <div className="nav-actions">
              <button type="button" className="mode-switch" onClick={mode.toggle} aria-label={mode.label} title={mode.label}>
                {mode.light ? <Moon size={17} strokeWidth={2.2}/> : <Sun size={17} strokeWidth={2.2}/>}
              </button>
              {config.navbar.showCta && (() => {
                const cta = routeHref(config.navbar.ctaHref);
                return /^https?:/i.test(cta)
                  ? <a href={cta} className="nbtn" target="_blank" rel="noopener noreferrer" onClick={() => setMenuOpen(false)}>{config.navbar.ctaLabel}</a>
                  : <Link to={cta} className="nbtn" onClick={() => setMenuOpen(false)}>{config.navbar.ctaLabel}</Link>;
              })()}
            </div>
          </div>
        </nav>

        {project ? <ProjectDetail project={project} animate={t.animations} /> : <ProjectNotFound />}
      </div>
    );
  }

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
          <div className="nav-actions">
            <button type="button" className="mode-switch" onClick={mode.toggle} aria-label={mode.label} title={mode.label}>
              {mode.light ? <Moon size={17} strokeWidth={2.2}/> : <Sun size={17} strokeWidth={2.2}/>}
            </button>
          {config.navbar.showCta && (
            <a href={btnHref(config.navbar.ctaHref) || "#"} className="nbtn">{config.navbar.ctaLabel}</a>
          )}
          </div>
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
              {!compactHero && <div className="hcap">
                <div>
                  <b>{config.hero.photoTitle}</b>
                  <span>{config.hero.photoSubtitle}</span>
                </div>
              </div>}
            </div>
            {!compactHero && <div className="fchips">
              {config.hero.chips.map((chip, i) => <RotatingChip key={i} chip={chip} animate={t.animations} />)}
            </div>}
          </div>
          <p className="hdesc">{renderBold(heroText(config.hero.description))}</p>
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

          <div className="work-grid">
            {projects.filter(p => p.visible !== false).map(p => {
              const title = projectText(p.title).replace(/\bMoble\b/i, "Mobile");
              const summary = projectDescription(title, p.description) || projectText(p.subtitle);
              const links = usableLinks(p.links);
              const [name, ...parts] = title.split(/\s+[–—]\s+/);
              const category = parts.join(" — ") || p.badge || p.divider;
              return (
                <article key={p.id} className="work-entry rv">
                  <header className="work-title">
                    {category && <span>{category}</span>}
                    <ProjectHeading as="h3" title={name} />
                  </header>
                  <div className="work-gallery">
                    <Carousel lightboxOpen={!!lb} images={usableImages(p.images)} icon={p.icon || "fa-solid fa-image"} alt={title}
                      onOpen={(idx, images) => setLb({ images, idx })} />
                  </div>
                  <div className="work-info">
                  {p.subtitle && p.subtitle !== summary && p.subtitle !== p.badge && p.subtitle !== category && <p className="work-subtitle">{projectText(p.subtitle)}</p>}
                  {summary && <p className="work-summary">{renderBold(conciseDescription(summary))}</p>}
                  <div className="work-actions">
                    <Link to={`/project/${encodeURIComponent(projectSlug(p))}`} aria-label="View technologies"><span className="work-long">View technologies</span><span className="work-short">Tech stack</span> <i className="fa-solid fa-arrow-right" aria-hidden="true" /></Link>
                    {links.slice(0, 1).map(link => (
                      <a key={link.href} href={link.href} target="_blank" rel="noopener noreferrer">
                        <span className="work-long">{link.label}</span><span className="work-short">Visit Site</span> <i className="fa-solid fa-arrow-up-right-from-square" aria-hidden="true" />
                      </a>
                    ))}
                  </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>}

      {/* SKILLS */}
      {sectionVisible("skills") && skills.length > 0 && <section id="skills">
        <div className="wrap">
          <div className="shead c">
            <span>{config.skillsHead.label}</span>
            <h2>{config.skillsHead.title} <b>{config.skillsHead.titleHighlight}</b></h2>
          </div>
          <SkillOrbit skills={skills} animate={t.animations} />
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
            <section className="experience-letter" aria-label="Work experience">
              <div>
                <span>Work experience</span>
                <strong>Full Stack Developer · Growmify</strong>
                <small>Jan 2025 – Dec 2026</small>
              </div>
              <a href="/growmify-experience.pdf" target="_blank" rel="noopener noreferrer"
                aria-label="View Growmify experience letter as a PDF in a new tab">
                <i className="fa-regular fa-file-pdf" aria-hidden="true" /> View Experience Letter
              </a>
            </section>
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
            {config.contact.items.filter((it) => !isWhatsApp(it)).map((it, i) =>
              it.href ? (
                <a key={i} href={it.href} target={it.href.startsWith("http") ? "_blank" : undefined} rel="noopener" className="cc rv">
                  <div className="ic"><i className={it.icon}></i></div>
                  <h3>{it.label}</h3>
                  <p>{it.href.startsWith("mailto:") ? it.value.split("@").map((part, i) => i ? <span key={i}>@<wbr />{part}</span> : part) : it.value}</p>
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

      {sectionVisible("contact") && whatsapp && (
        <a
          className="whatsapp"
          href={whatsapp}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Chat with Ayesha on WhatsApp (opens in a new tab)"
          title="Chat on WhatsApp"
        >
          <i className="fa-brands fa-whatsapp" aria-hidden="true" />
        </a>
      )}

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
.pf-root section{padding:var(--section-space,100px) 0;overflow:hidden}
.pf-root .alt{background:var(--bg2)}
.pf-root .wrap{width:min(var(--content-width,1100px),90%);margin:auto}
.pf-root ::selection{background:var(--acc);color:#06121f}

.pf-root #prog{position:fixed;top:0;left:0;height:3px;width:0;background:var(--acc);z-index:1002}
.pf-root nav{position:fixed;top:0;left:0;right:0;z-index:1001;background:var(--bg);opacity:1;border-bottom:1px solid var(--brd)}
.pf-root .nin{width:min(var(--content-width,1100px),90%);margin:auto;display:flex;align-items:center;justify-content:space-between;height:var(--nav-height,64px);gap:var(--component-space,12px)}
.pf-root .logo{font-family:var(--fh);font-weight:800;font-size:1.15rem;flex-shrink:0}
.pf-root .logo b{color:var(--accent-text)}
.pf-root #menu{display:flex;gap:clamp(24px,calc(var(--nav-gap,22px) + 8px),36px);list-style:none}
.pf-root #menu a{font-size:.88rem;color:var(--mut);font-weight:500;transition:.25s;white-space:nowrap}
.pf-root #menu a:hover{color:var(--txt)}
.pf-root #menu a.act{color:var(--accent-text)}
.pf-root .nbtn{background:var(--acc);color:#fff;padding:9px 20px;border-radius:12px;font-weight:700;font-size:.84rem;transition:.25s;flex-shrink:0;white-space:nowrap}
.pf-root .nbtn:hover{background:var(--acc-d)}
.pf-root #ham{display:none;background:none;border:none;color:var(--txt);font-size:1.3rem;width:40px;height:40px;flex-shrink:0;cursor:pointer}
.pf-root .hero{min-height:100vh;min-height:100svh;display:flex;align-items:center;padding-top:96px;padding-bottom:56px}
.pf-root .hgrid{display:grid;grid-template-columns:minmax(0,1.15fr) minmax(0,.85fr);grid-template-areas:"intro photo" "desc photo" "btns photo" "stats photo";gap:0 44px;align-items:center}
.pf-root .hgrid>*{min-width:0}
.pf-root .hintro{grid-area:intro;align-self:end}
.pf-root .hphoto{grid-area:photo;align-self:center}
.pf-root .htag{display:inline-flex;align-items:center;gap:8px;background:color-mix(in srgb,var(--acc) 10%,transparent);border:1px solid color-mix(in srgb,var(--acc) 35%,transparent);color:var(--accent-text);padding:6px 16px;border-radius:12px;font-size:.76rem;font-weight:600;margin-bottom:18px;max-width:100%}
.pf-root .htag i{font-size:7px;color:#4ade80;flex-shrink:0}
.pf-root .hero h1{font-size:clamp(1.9rem,5vw,var(--heading-size,3.1rem));font-weight:var(--heading-weight,800);margin-bottom:10px}
.pf-root .hero h1 b{color:var(--accent-text)}
.pf-root .typed{font-family:var(--fh);font-size:clamp(.95rem,2.4vw,1.3rem);font-weight:600;color:var(--accent-text);min-height:1.9em;margin-bottom:14px;overflow-wrap:break-word}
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
.pf-root .bg2:hover{border-color:var(--acc);color:var(--accent-text)}
.pf-root .hstats{grid-area:stats;display:flex;gap:10px;margin-top:34px}
.pf-root .hstats div{position:relative;isolation:isolate;overflow:hidden;background:var(--card);border:1px solid var(--brd);border-radius:12px;padding:12px 8px;text-align:center;min-width:0;flex:1 1 0}
.pf-root .hstats div::before{content:'';position:absolute;top:0;left:-35%;width:35%;height:2px;background:linear-gradient(90deg,transparent,var(--acc),transparent);box-shadow:0 0 12px color-mix(in srgb,var(--acc) 70%,transparent);z-index:-1;animation:stats-line-move 3.8s ease-in-out infinite}
.pf-root .hstats div:nth-child(2)::before{animation-delay:.8s}
.pf-root .hstats div:nth-child(3)::before{animation-delay:1.6s}
@keyframes stats-line-move{0%{left:-35%;opacity:0}15%,70%{opacity:1}100%{left:100%;opacity:0}}
.pf-root .hstats b{font-family:var(--fh);font-size:1.25rem;display:block;color:var(--accent-text);line-height:1.2}
.pf-root .hstats span{color:var(--mut);font-size:.68rem;display:block;margin-top:3px}
.pf-root .himg{max-width:320px;margin:0 auto;width:100%}
.pf-root .hframe{border-radius:12px;overflow:hidden;border:1px solid color-mix(in srgb,var(--acc) 35%,transparent);box-shadow:0 20px 50px rgba(0,0,0,.5);background:var(--card2)}
.pf-root .hframe img{display:block;width:100%;height:auto;object-fit:contain}
.pf-root .hfb{display:none;width:100%;aspect-ratio:3/4;align-items:center;justify-content:center;flex-direction:column;gap:10px;color:var(--mut)}
.pf-root .hfb i{font-size:3rem;color:var(--accent-text)}
.pf-root .himg.fb .hfb{display:flex}
.pf-root .hcap{display:flex;align-items:center;gap:10px;margin-top:14px}
.pf-root .hcap::before{content:'';width:26px;height:3px;border-radius:3px;background:var(--acc);flex-shrink:0}
.pf-root .hcap b{font-family:var(--fh);font-size:.98rem;font-weight:700;display:block;line-height:1.3}
.pf-root .hcap span{font-size:.74rem;color:var(--mut);display:block}
.pf-root .fchips{display:flex;gap:9px;flex-wrap:wrap;margin-top:16px;justify-content:center}
.pf-root .fchip{background:var(--card);border:1px solid var(--brd);padding:6px 13px;border-radius:12px;font-size:.74rem;font-weight:600;display:inline-flex;align-items:center;gap:7px;transition:opacity .35s;white-space:nowrap;max-width:100%}
.pf-root .fchip i{color:var(--accent-text);width:13px;text-align:center;flex-shrink:0}
.pf-root .fchip.fade{opacity:0}
.pf-root .shead{margin-bottom:46px}
.pf-root .shead span{color:var(--accent-text);font-weight:600;letter-spacing:2.5px;text-transform:uppercase;font-size:.72rem}
.pf-root .shead h2{font-size:clamp(1.45rem,3.4vw,2rem);margin-top:6px}
.pf-root .shead h2 b{color:var(--accent-text)}
.pf-root .shead p{color:var(--mut);max-width:560px;margin-top:8px;font-size:.88rem}
.pf-root .shead.c{text-align:center}
.pf-root .shead.c p{margin-left:auto;margin-right:auto}
.pf-root .tags{display:flex;flex-wrap:wrap;gap:8px}
.pf-root .tag{background:var(--card2);border:1px solid var(--brd);padding:5px 12px;border-radius:12px;font-size:.73rem;color:var(--mut);display:inline-flex;align-items:center;gap:6px}
.pf-root .tag i{color:var(--accent-text);font-size:.7rem;width:13px;text-align:center;flex-shrink:0}
.pf-root .car{position:relative;border-radius:12px;overflow:hidden;border:1px solid var(--brd);background:var(--card2);user-select:none;width:100%}
.pf-root .ctrack{display:flex;transition:transform .6s cubic-bezier(.4,0,.2,1)}
.pf-root .slide{flex:0 0 100%;min-width:100%;display:flex;flex-direction:column;overflow:hidden}
.pf-root .slide img{display:block;width:100%;height:auto;max-height:min(78vh,760px);object-fit:contain;background:var(--card2);cursor:zoom-in}
@media(max-width:640px){.pf-root .slide img{max-height:none;object-fit:contain;aspect-ratio:4/3}}
.pf-root .ph{flex:1;min-height:240px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;color:var(--mut);background:var(--card2);padding:20px;text-align:center}
.pf-root .ph i{font-size:2.4rem;color:var(--accent-text);opacity:.85}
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
.pf-root .feat .sub{color:var(--accent-text);font-size:.83rem;font-weight:600;margin-bottom:10px}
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
.pf-root .pgroup span i{color:var(--accent-text);flex-shrink:0}
.pf-root .acard{background:var(--card);border:1px solid var(--brd);border-radius:12px;padding:28px;max-width:800px;margin:auto;text-align:left}
.pf-root .acard h3{margin-bottom:12px;text-align:center;font-weight:700}
.pf-root .acard h3 i{color:var(--accent-text);margin-right:9px}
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
.pf-root .cgrid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));grid-auto-rows:1fr;gap:14px;margin-bottom:34px;align-items:stretch}
.pf-root .cgrid>*{min-width:0}
/* ── contact form ── */
.pf-root .cform{background:var(--card);border:1px solid var(--brd);border-radius:12px;padding:28px 24px;margin-bottom:34px}
.pf-root .cform-head{display:flex;align-items:center;gap:14px;margin-bottom:20px}
.pf-root .cform-head>i{width:44px;height:44px;flex-shrink:0;border-radius:12px;background:var(--acc);display:flex;align-items:center;justify-content:center;color:#fff;font-size:1rem}
.pf-root .cform-head h3{font-size:1.05rem}
.pf-root .cform-head p{color:var(--mut);font-size:.78rem;margin-top:2px}
.pf-root .cform-details{display:grid;gap:12px;margin-top:28px}
.pf-root .cform-details p{display:flex;align-items:center;gap:10px;color:var(--txt);font-size:.76rem;font-weight:600}
.pf-root .cform-details i{width:14px;color:var(--accent-text);text-align:center}
.pf-root .cform-details p:first-child span{font-size:.7rem;letter-spacing:.04em}
.pf-root .cform-grid{display:grid;grid-template-columns:1fr 1fr;gap:12px}
.pf-root .cform-fields label{display:block;color:var(--accent-text);font-size:.72rem;font-weight:600;margin-top:14px;margin-bottom:6px}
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
.pf-root .pf-admin-link:hover{color:var(--accent-text);opacity:1}
.pf-root .hframe,.pf-root .car,.pf-root .feat,.pf-root .acard,.pf-root .cform,.pf-root .cc{border-radius:var(--card-radius,12px)}
.pf-root .feat,.pf-root .acard,.pf-root .cform,.pf-root .cc{box-shadow:var(--card-shadow,0 18px 45px rgba(0,0,0,.22))}
.pf-root .whatsapp{
  position:fixed;z-index:950;bottom:calc(16px + env(safe-area-inset-bottom));
  right:calc(14px + env(safe-area-inset-right));display:grid;place-items:center;
  width:48px;height:48px;border-radius:50%;font-size:1.65rem;
  background:var(--bg);color:var(--accent-text);border:1px solid color-mix(in srgb,var(--acc) 38%,transparent);
  box-shadow:0 4px 14px #0002;
  transition:bottom .25s,background .2s,transform .2s;
}
.pf-root .whatsapp:hover{transform:translateY(-2px);background:color-mix(in srgb,var(--acc) 12%,var(--bg));border-color:currentColor}
.pf-root .whatsapp:focus-visible{outline:3px solid var(--txt);outline-offset:3px}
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
}
@media(max-width:900px){
  .pf-root .nin{justify-content:flex-start}
  .pf-root #ham{display:flex;align-items:center;justify-content:flex-start;width:28px;padding:0}
  .pf-root .nin{gap:0}
  .pf-root .logo{margin-left:0}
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
 .pf-root .hcap{display:block;margin-top:9px;text-align:center;overflow-wrap:anywhere;text-wrap:balance}
 .pf-root .hcap::before{display:none}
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
 .pf-root .acard{padding:22px 16px}
 .pf-root .hcap b{font-size:.92rem}
 .pf-root .fchip{font-size:.7rem;padding:5px 11px}
 .pf-root .logo{font-size:1.05rem}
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
 .pf-root section{padding:44px 0}
}
@media(prefers-reduced-motion:reduce){
 .pf-root *,.pf-root *::before,.pf-root *::after{animation-duration:.01ms!important;animation-iteration-count:1!important;transition-duration:.01ms!important}
 html{scroll-behavior:auto}
 .pf-root .rv{opacity:1;transform:none}
}

/* Shared section rhythm and paired accent lighting */
.pf-root .hero,.pf-root section {
  background-image:radial-gradient(ellipse 62% 58% at 50% 0%,color-mix(in srgb,var(--acc) 7%,transparent),transparent),
    radial-gradient(ellipse 62% 58% at 50% 100%,color-mix(in srgb,var(--acc) 7%,transparent),transparent);
}
.pf-root section{padding-block:var(--section-space);border-top:1px solid var(--brd)}
.pf-root .wrap,.pf-root .nin{width:min(calc(var(--content-width) + 150px),88%)}
@media(max-width:900px){
  .pf-root{--mobile-inset:max(clamp(22px,6.5vw,40px),env(safe-area-inset-left),env(safe-area-inset-right))}
  .pf-root .wrap,.pf-root .nin,.pf-root .pd-wrap{width:calc(100% - 2 * var(--mobile-inset))}
  .pf-root .whatsapp{right:var(--mobile-inset)}
}
.pf-root .nav-actions{display:flex;align-items:center;gap:12px}
.pf-root .mode-switch{order:1}
.pf-root .mode-switch{display:inline-flex;align-items:center;justify-content:center;flex:none;width:42px;height:42px;padding:0;border-radius:50%;border:1px solid var(--brd);background:var(--card);color:var(--txt);font:600 14px var(--fb);cursor:pointer;transition:background .2s,color .2s}
.pf-root .mode-switch svg{flex:none;stroke-width:2.3}
.pf-root .mode-switch:hover{background:var(--acc);color:var(--on-acc)}
.pf-root :focus-visible{outline:2px solid var(--accent-text);outline-offset:4px}
.pf-root .shead{margin-bottom:clamp(36px,4.5vw,60px)}
.pf-root .shead h2{letter-spacing:-.025em}
.pf-root .shead h2:after{content:"";display:block;width:46px;height:3px;background:var(--acc);border-radius:3px;margin:14px auto 0}
.pf-root .feat{margin-bottom:0;padding:clamp(18px,3vw,40px)}
.pf-root .pgroup{margin-bottom:24px}
.pf-root .feat p{min-height:0;color:var(--mut)}
.pf-root .feat p b{color:var(--txt)}
.pf-root .cgrid,.pf-root .cform{margin-bottom:var(--component-space)}
.pf-root .cgrid{gap:clamp(12px,1.4vw,20px)}
.pf-root .btn,.pf-root .nbtn,.pf-root .fl{min-height:42px;align-items:center;justify-content:center}
.pf-root .bp,.pf-root .fm,.pf-root .nbtn,.pf-root .cta .bp{color:#fff}
.pf-root .cc .ic,.pf-root .cform-head>i,.pf-root .cdots span.on{color:var(--on-acc)}
.pf-root .bp:hover,.pf-root .fm:hover,.pf-root .nbtn:hover{background:var(--acc);filter:brightness(.94)}
.pf-root .cdots span:not(.on){background:var(--mut);opacity:.55}
.pf-root .whatsapp,.pf-root .whatsapp:hover{color:var(--acc);border-color:color-mix(in srgb,var(--acc) 52%,transparent)}
.pf-root .hframe{box-shadow:var(--card-shadow)}
.pf-root .cform-msg.ok{color:var(--success)}
.pf-root .cform-msg.err{color:var(--error)}
@media(min-width:901px){
 .pf-root .nin{display:grid;grid-template-columns:1fr auto 1fr;gap:12px}
 .pf-root .logo{justify-self:start}
 .pf-root .nav-actions{justify-self:end}
 .pf-root .nbtn{display:inline-flex}
 .pf-root .hero{padding-block:calc(var(--nav-height) + 56px) 56px}
 .pf-root .f2{grid-template-columns:repeat(2,minmax(0,1fr));gap:clamp(28px,3vw,44px)}
}
@media(max-width:900px){
 .pf-root .nav-actions{margin-left:auto}
 .pf-root section{padding-block:clamp(56px,9vw,78px)}
 .pf-root .hero{padding-block:calc(var(--nav-height) + 36px) 44px}
 .pf-root #menu{top:var(--nav-height)}
}
@media(max-width:540px){
 .pf-root section{padding-block:54px}
}

@media(max-width:900px),(max-height:500px) and (pointer:coarse){
 #lb{
   --edge-x:max(12px,env(safe-area-inset-left),env(safe-area-inset-right));
   --edge-top:calc(12px + env(safe-area-inset-top));
   --edge-bottom:calc(12px + env(safe-area-inset-bottom));
   --image-height:calc(100dvh - var(--edge-top) - var(--edge-bottom) - 92px);
   padding:calc(var(--edge-top) + 46px) var(--edge-x) calc(var(--edge-bottom) + 46px);
 }
 #lbwrap{min-width:0;max-width:100%;max-height:var(--image-height)}
 #lbimg{width:auto;height:auto;max-width:100%;max-height:var(--image-height);object-fit:contain;border-radius:4px}
 #lb #lbx,#lb .lbar{
   position:absolute;transform:none;width:25px;height:25px;padding:0;
   border:1px solid #ffffff70;background:rgba(7,17,31,.78);color:white;font-size:11px;box-shadow:none
 }
 #lb #lbx::after,#lb .lbar::after{content:'';position:absolute;inset:-9px}
 #lb #lbx{top:5px;right:5px;font-size:13px}
 #lb .lbar{top:auto;bottom:5px}
 #lbprev{left:5px}
 #lbnext{right:5px}
 #lbcount{position:absolute;left:5px;top:5px;font-size:10px;padding:0 6px;line-height:19px;color:white;background:rgba(7,17,31,.78)}
 #lbcap{position:fixed;bottom:var(--edge-bottom);left:calc(var(--edge-x) + 42px);right:calc(var(--edge-x) + 42px);font-size:11px;line-height:15px;max-height:30px;overflow:auto;overflow-wrap:anywhere}
}

/* ===== FINAL TYPOGRAPHY, THEME TOGGLE & RESPONSIVE POLISH ===== */
.pf-root{font-size:var(--body-size,16px);line-height:var(--body-line,1.7);letter-spacing:.002em}
.pf-root h1,.pf-root h2,.pf-root h3,.pf-root h4{line-height:var(--heading-line,1.24);letter-spacing:-.015em}
.pf-root .logo{font-size:1.12rem;font-weight:800;letter-spacing:-.02em}
.pf-root #menu a{font-size:.9rem;font-weight:500}
.pf-root .nbtn{font-size:.85rem;padding:9px 18px;border-radius:11px}
.pf-root .hero h1{font-size:clamp(1.9rem,4.4vw,var(--heading-size,50px));line-height:1.12;letter-spacing:-.03em;font-weight:var(--heading-weight,700);margin-bottom:12px}
.pf-root .typed{font-size:clamp(.95rem,2.2vw,1.2rem);font-weight:600;letter-spacing:-.005em;margin-bottom:16px}
.pf-root .hero p{font-size:.96rem;line-height:1.72;max-width:560px;margin-bottom:26px}
.pf-root .htag{font-size:.74rem;font-weight:600;letter-spacing:.01em;padding:6px 14px;border-radius:999px;margin-bottom:20px}
.pf-root .btn{font-size:.87rem;font-weight:600;padding:12px 22px;letter-spacing:.005em}
.pf-root .bp{font-weight:700}
.pf-root .hstats b{font-size:1.3rem;letter-spacing:-.01em}
.pf-root .hstats span{font-size:.7rem;font-weight:500}
.pf-root .hcap b{font-size:.96rem;font-weight:700}
.pf-root .hcap span{font-size:.76rem;line-height:1.45}
.pf-root .fchip{font-size:.73rem;font-weight:600;border-radius:999px;padding:6px 12px}
.pf-root .shead{margin-bottom:clamp(38px,4.6vw,62px)}
.pf-root .shead span{font-size:.7rem;font-weight:700;letter-spacing:.16em}
.pf-root .shead h2{font-size:clamp(1.42rem,3vw,1.92rem);letter-spacing:-.025em;line-height:1.2;margin-top:8px}
.pf-root .shead p{font-size:.92rem;line-height:1.7;margin-top:10px}
.pf-root .acard{padding:clamp(24px,3.2vw,36px)}
.pf-root .acard h3{font-size:clamp(1rem,.92rem + .5vw,1.22rem);font-weight:700;margin-bottom:16px;line-height:1.3}
.pf-root .acard p{font-size:clamp(.86rem,.8rem + .35vw,1rem);line-height:1.78;margin-bottom:14px}
.pf-root .experience-letter{display:flex;align-items:center;justify-content:space-between;gap:16px;flex-wrap:wrap;text-align:left;margin-top:24px;padding-top:20px;border-top:1px solid var(--brd)}
.pf-root .experience-letter div{display:grid;gap:4px}
.pf-root .experience-letter span{font-size:.7rem;text-transform:uppercase;letter-spacing:.12em;font-weight:700;color:var(--accent-text)}
.pf-root .experience-letter strong{font:700 1rem/1.4 var(--fh)}
.pf-root .experience-letter small{color:var(--mut)}
.pf-root .experience-letter a{display:inline-flex;align-items:center;justify-content:center;gap:8px;padding:11px 18px;border-radius:10px;background:var(--acc);color:var(--on-acc);font-size:.86rem;font-weight:600}
@media(max-width:520px){.pf-root .experience-letter a{width:100%;padding-inline:6px;font-size:clamp(12px,3.8vw,14px)}}
.pf-root .cc{padding:24px 16px;min-height:156px;border-radius:var(--card-radius,14px)}
.pf-root .cc h3{font-size:.93rem;font-weight:700;margin-bottom:5px}
.pf-root .cc p{font-size:.78rem;line-height:1.5}
.pf-root .cform-head h3{font-size:1.05rem;font-weight:700}
.pf-root .cform-head p{font-size:.8rem;line-height:1.55}
.pf-root .cform-details p{font-size:.78rem}
.pf-root .cform-fields label{font-size:.74rem;font-weight:600}
.pf-root .cfin{font-size:.92rem;padding:12px 14px}
.pf-root .cta h2{font-size:clamp(1.3rem,2.8vw,1.7rem);letter-spacing:-.025em}
.pf-root .cta p{font-size:.92rem;line-height:1.7}
.pf-root footer{font-size:.82rem;padding:24px 0}
.pf-root .whatsapp{width:46px;height:46px;font-size:1.55rem}
/* compact, polished light/dark toggle */
.pf-root .mode-switch{
  order:1;display:inline-flex;align-items:center;justify-content:center;flex:none;
  width:38px;height:38px;padding:0;border-radius:11px;
  border:1px solid color-mix(in srgb,var(--acc) 24%,var(--brd));
  background:color-mix(in srgb,var(--card) 72%,transparent);
  color:var(--accent-text);cursor:pointer;
  transition:background .2s,color .2s,border-color .2s,transform .2s,box-shadow .2s;
}
.pf-root .mode-switch svg{width:17px;height:17px;flex:none;stroke-width:2.1}
.pf-root .mode-switch:hover{
  background:color-mix(in srgb,var(--acc) 14%,var(--card));border-color:var(--acc);
  color:var(--accent-text);transform:translateY(-1px);box-shadow:0 6px 16px color-mix(in srgb,var(--acc) 20%,transparent);
}
.pf-root .nav-actions{gap:10px}
@media(min-width:1400px){
  .pf-root .hero h1{font-size:clamp(2.1rem,3.6vw,min(var(--heading-size,50px),3.3rem))}
  .pf-root .hstats b{font-size:1.38rem}
}
@media(max-width:900px){
  .pf-root .hero{padding-block:calc(var(--nav-height,64px) + 34px) 42px}
  .pf-root section{padding-block:clamp(56px,9vw,76px)}
  .pf-root .shead{margin-bottom:clamp(32px,6vw,46px)}
  .pf-root .mode-switch{width:36px;height:36px}
}
@media(max-width:600px){
  .pf-root .hero h1{font-size:clamp(1.78rem,8.4vw,2.35rem);letter-spacing:-.028em}
  .pf-root .typed{font-size:.98rem;min-height:1.7em}
  .pf-root .hero p{font-size:.93rem;line-height:1.68}
  .pf-root .htag{font-size:.68rem;padding:5px 12px;margin-bottom:16px}
  .pf-root .hgrid{grid-template-columns:minmax(0,1fr) clamp(92px,28vw,150px);gap:0 16px}
  .pf-root .himg{max-width:100%}
  .pf-root .hstats{gap:8px;margin-top:18px}
  .pf-root .hstats div{padding:11px 6px;border-radius:10px}
  .pf-root .hstats b{font-size:1.02rem}
  .pf-root .hstats span{font-size:.6rem;line-height:1.25}
  .pf-root .hbtns{gap:10px}
  .pf-root .hbtns .btn{min-height:44px;padding-inline:5px;white-space:normal;text-align:center}
  .pf-root .shead h2{font-size:clamp(1.42rem,6.4vw,1.7rem)}
  .pf-root .shead span{font-size:.66rem;letter-spacing:.14em}
  .pf-root .shead p{font-size:.88rem}
  .pf-root section{padding-block:52px}
  .pf-root .acard{padding:24px 18px}
  .pf-root .acard p{line-height:1.72}
  .pf-root .cc{min-height:138px;padding:18px 10px;border-radius:14px}
  .pf-root .cc h3{font-size:.84rem}
  .pf-root .cc p{font-size:.68rem;word-break:normal;overflow-wrap:anywhere}
  .pf-root .cc[href^='mailto:'] p{font-size:clamp(.625rem,2.8vw,.78rem);overflow-wrap:anywhere}
  .pf-root .cta{padding:30px 18px}
  .pf-root .mode-switch{width:34px;height:34px}
  .pf-root .mode-switch svg{width:16px;height:16px}
}
@media(max-width:380px){
  .pf-root .hframe img{object-fit:cover}
  .pf-root .cc[href^='mailto:']{padding-inline:4px;container-type:inline-size}
  .pf-root .cc[href^='mailto:'] p{white-space:nowrap;font-size:min(7.25cqw,11px);letter-spacing:-.015em}
  .pf-root .cc[href^='mailto:'] wbr{display:none}
  .pf-root .hero h1{font-size:1.68rem}
  .pf-root .typed{font-size:.9rem}
  .pf-root .hstats b{font-size:.92rem}
  .pf-root .hstats span{font-size:.54rem}
  .pf-root .hgrid{grid-template-columns:minmax(0,1fr) 92px;gap:0 12px}
}
@media(max-width:700px){
  .pf-root .mode-switch{color:var(--accent-text);background:color-mix(in srgb,var(--acc) 12%,var(--bg));border-radius:10px}
  .pf-root .mode-switch svg{width:19px;height:19px;stroke-width:1.8}
  .pf-root .hgrid{grid-template-columns:minmax(0,1fr) min(41vw,240px);column-gap:12px;grid-template-areas:"intro photo" "desc desc" "btns btns" "stats stats"}
  .pf-root .hintro{min-width:0;align-self:center}
  .pf-root .hphoto{align-self:start;width:100%}
  .pf-root .hphoto .himg{max-width:none}
  .pf-root .hphoto .hframe,.pf-root .hphoto .hfb{aspect-ratio:1;height:auto}
  .pf-root .hphoto .hframe img{height:100%;object-fit:cover;object-position:50% 42%}
  .pf-root .hero h1{font-size:clamp(1.65rem,7.25vw,2.35rem)}
  .pf-root .typed{line-height:1.3;min-height:2.6em;margin-bottom:6px}
  .pf-root .hero .hdesc{margin-bottom:0}
  .pf-root .hero .hbtns{margin-top:22px}
}
@media(min-width:701px) and (max-width:1180px){
  .pf-root .hero{min-height:auto;padding-block:calc(var(--nav-height,64px) + 54px) 54px}
  .pf-root .hgrid{
    grid-template-columns:minmax(0,1fr) 34%;
    grid-template-areas:"intro photo" "desc photo" "btns photo" "stats photo";
    grid-template-rows:1fr auto auto 1fr;
    gap:0 clamp(24px,4vw,48px);
  }
  .pf-root .hintro{align-self:end}
  .pf-root .hero h1{font-size:clamp(2rem,4.5vw,3rem)}
  .pf-root .typed{margin-bottom:12px;min-height:1.6em}
  .pf-root .hero p{max-width:43ch;line-height:1.6;margin-bottom:22px;text-wrap:pretty}
  .pf-root .hero .hbtns{margin:0;gap:12px}
  .pf-root .hero .hbtns .btn{flex:0 1 auto;min-width:0;padding-inline:18px}
  .pf-root .hstats{align-self:start;margin-top:24px;max-width:460px}
  .pf-root .himg{max-width:290px;margin-inline:auto}
}
@media(max-width:339px){
  .pf-root{--mobile-inset:16px}
  .pf-root .hgrid{column-gap:8px}
  .pf-root .htag{font-size:.62rem;padding:4px 6px;margin-bottom:10px}
  .pf-root .hero h1{font-size:clamp(1.1rem,7vw,1.5rem)}
  .pf-root .typed{font-size:.78rem;line-height:1.35;min-height:2.7em;margin-bottom:4px}
  .pf-root .hero p{font-size:.85rem;line-height:1.55;margin-bottom:0}
  .pf-root .hero .hbtns{display:grid;grid-template-columns:minmax(0,1fr);gap:8px}
  .pf-root .hstats{flex-direction:column}
  .pf-root .hstats div{display:flex;align-items:center;justify-content:center;gap:8px;flex:auto;padding:8px}
  .pf-root .hstats span{font-size:.72rem}
  .pf-root .cgrid{grid-template-columns:minmax(0,1fr)}
  .pf-root .logo{font-size:1rem}
  .pf-root .whatsapp{z-index:1002;top:15px;bottom:auto;right:calc(var(--mobile-inset) + 42px);width:34px;height:34px;font-size:1.2rem}
}
`;
