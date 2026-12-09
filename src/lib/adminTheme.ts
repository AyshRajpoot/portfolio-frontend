// ─── Admin theme tokens — SINGLE SOURCE OF TRUTH: config.theme.acc ───
// Sidebar "Theme Colors" picker se jo color aata hai, poori admin UI
// (top bar + sidebar + primary buttons) isi se colored hoti hai.

export interface AdminTokens {
  accent: string;      // selected color
  accentDark: string;  // ~16% darker (sidebar gradient bottom + hover states)
  fg: string;          // text/icon color on top of accent (WCAG 4.5:1 auto white/dark)
  fgMuted: string;     // fg @ 65%
  fgSoft: string;      // fg @ 88%
  hover: string;       // fg @ 12% (item hover + logo badge base)
  active: string;      // fg @ 20% (active item)
  badge: string;       // fg @ 22% (logo badge, outlined button border)
}

type RGB = { r: number; g: number; b: number };

function hexToRgb(hex: string): RGB {
  let h = (hex || "#7c5cff").replace("#", "");
  if (h.length === 3) h = h.split("").map((c) => c + c).join("");
  const n = parseInt(h, 16);
  if (isNaN(n)) return { r: 124, g: 92, b: 255 };
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
}

function rgbToHsl({ r, g, b }: RGB): [number, number, number] {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  let s = 0;
  let h = 0;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h *= 60;
  }
  return [h, s * 100, l * 100];
}

function hslToHex(h: number, s: number, l: number): string {
  s /= 100; l /= 100;
  const k = (n: number) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n: number) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  const to = (x: number) => Math.round(255 * x).toString(16).padStart(2, "0");
  return `#${to(f(0))}${to(f(8))}${to(f(4))}`;
}

function rgba({ r, g, b }: RGB, a: number): string {
  return `rgba(${r},${g},${b},${a})`;
}

/** WCAG relative luminance */
function relLuminance(c: RGB): number {
  const f = (v: number) => {
    v /= 255;
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b);
}

/** WCAG contrast ratio (1..21) */
function contrast(a: string, b: string): number {
  const la = relLuminance(hexToRgb(a));
  const lb = relLuminance(hexToRgb(b));
  const hi = Math.max(la, lb);
  const lo = Math.min(la, lb);
  return (hi + 0.05) / (lo + 0.05);
}

/**
 * Foreground for the admin shell (top bar + sidebar). Its background comes from
 * the separate `header`/`sidebar` settings, NOT from the accent color — so it
 * needs its own contrast check. Picks the option with the best worst-case
 * contrast on both surfaces.
 */
export function getShellTokens(backgrounds: string[]) {
  const surfaces = (backgrounds.length ? backgrounds : ["#0d1b3b"]).filter(Boolean);
  const dark = "#16181d";
  const white = "#ffffff";
  const worst = (fg: string) =>
    surfaces.reduce(
      (min, bg) => Math.min(min, contrast(fg, bg)),
      Number.POSITIVE_INFINITY
    );
  // Prefer white when both options are equally readable (avoids dark-on-dark).
  const fg = worst(white) >= worst(dark) ? white : dark;
  const fgRgb = hexToRgb(fg);
  return {
    fg,
    fgMuted: rgba(fgRgb, 0.65),
    fgSoft: rgba(fgRgb, 0.88),
    hover: rgba(fgRgb, 0.12),
    active: rgba(fgRgb, 0.2),
    badge: rgba(fgRgb, 0.22),
  };
}

/**
 * Kisi bhi hex ke liye admin tokens banata hai:
 * - accentDark: lightness ~16% darker (sidebar gradient + hovers)
 * - fg: white ya near-black — accent AUR accentDark dono pe 4.5:1 contrast,
 *   warna jo better ho (very light colors pe dark text, dark pe white).
 * - mode "dark": bohot bright accent ko ~12% darken karta hai (glare fix).
 */
export function getAdminTokens(hex: string, mode: "light" | "dark" = "light"): AdminTokens {
  const [h, s, l0] = rgbToHsl(hexToRgb(hex));
  let l = l0;
  if (mode === "dark" && l > 55) l = Math.max(38, l - 12);

  const accent = hslToHex(h, s, l);
  const accentDark = hslToHex(h, s, Math.max(8, l - 16));

  const candidates = ["#ffffff", "#16181d"];
  let fg = candidates[0];
  const okWhite = contrast("#ffffff", accent) >= 4.5 && contrast("#ffffff", accentDark) >= 4.5;
  const okDark = contrast("#16181d", accent) >= 4.5 && contrast("#16181d", accentDark) >= 4.5;
  if (okWhite) fg = "#ffffff";
  else if (okDark) fg = "#16181d";
  else {
    // koi bhi 4.5 pass nahi karta — jo zyada readable ho
    fg =
      contrast("#ffffff", accent) >= contrast("#16181d", accent)
        ? "#ffffff"
        : "#16181d";
  }

  const fgRgb = hexToRgb(fg);
  return {
    accent,
    accentDark,
    fg,
    fgMuted: rgba(fgRgb, 0.65),
    fgSoft: rgba(fgRgb, 0.88),
    hover: rgba(fgRgb, 0.12),
    active: rgba(fgRgb, 0.2),
    badge: rgba(fgRgb, 0.22),
  };
}

/** Tokens → CSS custom properties (admin root/documentElement pe set hote hain). */
export function adminCssVars(t: AdminTokens): Record<string, string> {
  return {
    "--admin-accent": t.accent,
    "--admin-accent-dark": t.accentDark,
    "--admin-accent-fg": t.fg,
    // Buttons/active tabs always use white text — never flip to black,
    // even on light accent colors (user preference).
    "--admin-on-primary": "#ffffff",
    "--admin-fg-muted": t.fgMuted,
    "--admin-fg-soft": t.fgSoft,
    "--admin-hover": t.hover,
    "--admin-active": t.active,
    "--admin-badge": t.badge,
    // content-area primary buttons bhi isi theme se chalen
    "--primary": t.accent,
    "--primary-foreground": "#ffffff",
    "--ring": t.accent,
  };
}

/** localStorage cache — reload/new session pe purane color ka flash na ho. */
const TOKENS_KEY = "pf-admin-tokens";

export function persistTokens(t: AdminTokens) {
  try {
    localStorage.setItem(TOKENS_KEY, JSON.stringify(t));
  } catch {
    /* ignore */
  }
}

export function applyTokensToDom(t: AdminTokens) {
  const vars = adminCssVars(t);
  const style = document.documentElement.style;
  for (const [k, v] of Object.entries(vars)) style.setProperty(k, v);
}
