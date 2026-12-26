// ─── Site data types shared between server, portfolio & admin ───

export interface ThemeConfig {
  acc: string;
  accD: string;
  bg: string;
  bg2: string;
  card: string;
  card2: string;
  txt: string;
  mut: string;
  fontHeading: string;
  fontBody: string;
  cursor: boolean;
  animations: boolean;
  faviconColor?: string;
  headingWeight?: number;
  headingSize?: number;
  bodySize?: number;
  bodyLineHeight?: number;
  headingLineHeight?: number;
  sectionSpacing?: number;
  contentWidth?: number;
  componentSpacing?: number;
  navGap?: number;
  navHeight?: number;
  cardRadius?: number;
  shadows?: boolean;
  sectionVisibility?: Record<string, boolean>;
}

// ─── Admin panel ka apna theme ───
export interface AdminTheme {
  accent: string;
  accentDark: string;
  preset: string;
}

// ─── SMTP mail configuration (admin panel > Settings) ───
export interface SmtpConfig {
  host: string;
  port: number;
  secure: boolean;
  user: string;
  pass: string;
  fromName: string;
  fromEmail: string;
  notifyEmail: string;
}

export interface NavLink { label: string; href: string }
export interface ActionButton { label: string; href: string; icon: string; variant: "primary" | "outline" }
export interface StatItem { value: string; label: string }
export interface ChipItem { icon: string; label: string }
export interface ChipWithAlts extends ChipItem { alts: ChipItem[] }

export interface HeroConfig {
  badge: string;
  greeting: string;
  name: string;
  roles: string[];
  description: string;
  buttons: ActionButton[];
  stats: StatItem[];
  photoUrl: string;
  photoTitle: string;
  photoSubtitle: string;
  chips: ChipWithAlts[];
}

export interface SectionHead {
  label: string;
  title: string;
  titleHighlight: string;
  description: string;
}

export interface LinkItem { label: string; href: string; icon: string }
export interface TagItem { icon: string; label: string }
export interface SlideImage { url: string; caption: string }

export interface AboutConfig extends SectionHead {
  heading: string;
  headingIcon: string;
  paragraphs: string[];
}

export interface ContactItem { icon: string; label: string; value: string; href: string }
export interface ContactConfig extends SectionHead {
  whatsappNumber?: string;
  items: ContactItem[];
  ctaTitle: string;
  ctaText: string;
  buttons: ActionButton[];
}

export interface FooterConfig {
  socials: { icon: string; href: string }[];
  text: string;
}

export interface NavbarConfig {
  logoText: string;
  logoSuffix: string;
  links: NavLink[];
  ctaLabel: string;
  ctaHref: string;
  showCta: boolean;
}

export interface SiteData {
  seo: { title: string; description: string; ogImage?: string; canonicalUrl?: string; robots?: string };
  theme: ThemeConfig;
  navbar: NavbarConfig;
  hero: HeroConfig;
  projectsHead: SectionHead;
  skillsHead: SectionHead;
  about: AboutConfig;
  contact: ContactConfig;
  footer: FooterConfig;
}

export interface ProjectData {
  id: string;
  divider: string;
  badge: string;
  badgeIcon: string;
  icon: string;
  title: string;
  subtitle: string;
  description: string;
  links: LinkItem[];
  tags: TagItem[];
  images: SlideImage[];
  visible?: boolean;
  order: number;
}

export interface SkillData {
  id: string;
  icon: string;
  title: string;
  tags: TagItem[];
  order: number;
}

// ─── CV (single-page, /cv route) ───

export interface CvContact {
  email: string;
  phone: string;
  location: string;
  nationality: string;
  religion: string;
  gender: string;
  dob: string;
  maritalStatus: string;
}

export interface CvEducation { institute: string; degree: string; year: string; score: string }
export interface CvExperience { company: string; period: string; role: string; description: string }
export interface CvProject { name: string; description: string }

export interface CvData {
  name: string;
  role: string;
  photoUrl?: string;
  objective: string;
  contact: CvContact;
  education: CvEducation[];
  experience: CvExperience[];
  projects: CvProject[];
  skills: string[];
  achievements: string[];
  languages: string[];
  interests: string[];
  activities: string[];
}

// ─── Contact form message (inbox) ───

export interface MessageData {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  read: boolean;
  mailed: boolean;
  createdAt: string;
}

// ─── Public site payload ───

export interface SitePayload {
  config: SiteData;
  adminTheme: AdminTheme;
  projects: ProjectData[];
  skills: SkillData[];
  updatedAt: string;
}

// ─── Font options offered in the admin panel ───
export const FONT_OPTIONS = [
  "Sora", "Inter", "Poppins", "Montserrat", "Space Grotesk",
  "Outfit", "Manrope", "DM Sans", "Plus Jakarta Sans", "Playfair Display",
] as const;

// ─── Icon palette for quick-pick in admin forms ───
export const ICON_PALETTE: string[] = [
  "fa-solid fa-fire", "fa-solid fa-globe", "fa-solid fa-palette", "fa-solid fa-gauge-high",
  "fa-solid fa-heart-pulse", "fa-solid fa-cart-shopping", "fa-solid fa-store", "fa-solid fa-hand",
  "fa-solid fa-robot", "fa-solid fa-server", "fa-solid fa-database", "fa-solid fa-code",
  "fa-solid fa-rocket", "fa-solid fa-star", "fa-solid fa-bolt", "fa-solid fa-cube",
  "fa-solid fa-cloud", "fa-solid fa-key", "fa-solid fa-plug", "fa-solid fa-chart-line",
  "fa-solid fa-envelope", "fa-solid fa-phone", "fa-solid fa-location-dot", "fa-solid fa-user",
  "fa-solid fa-graduation-cap", "fa-solid fa-briefcase", "fa-solid fa-mobile-screen-button",
  "fa-solid fa-microphone-lines", "fa-solid fa-eye", "fa-solid fa-wand-magic-sparkles",
  "fa-brands fa-node-js", "fa-brands fa-react", "fa-brands fa-python", "fa-brands fa-stripe-s",
  "fa-brands fa-html5", "fa-brands fa-css3-alt", "fa-brands fa-js", "fa-brands fa-git-alt",
  "fa-brands fa-linkedin-in", "fa-brands fa-github", "fa-brands fa-npm",
  "fa-brands fa-docker", "fa-brands fa-aws", "fa-brands fa-google",
  "fa-brands fa-microsoft", "fa-brands fa-figma", "fa-brands fa-bootstrap",
  "fa-brands fa-vuejs", "fa-brands fa-angular", "fa-brands fa-php",
  "fa-brands fa-java", "fa-brands fa-laravel", "fa-brands fa-sass",
  "fa-brands fa-shopify", "fa-brands fa-paypal", "fa-brands fa-whatsapp",
  "fa-brands fa-discord", "fa-brands fa-telegram", "fa-brands fa-apple",
  "fa-brands fa-android", "fa-solid fa-leaf", "fa-solid fa-truck-fast",
];

// ─── Theme presets offered in the admin panel ───
export interface ThemePreset {
  name: string;
  theme: Pick<ThemeConfig, "acc" | "accD" | "bg" | "bg2" | "card" | "card2" | "txt" | "mut">;
}

export const THEME_PRESETS: ThemePreset[] = [
  { name: "Ocean Blue",  theme: { acc: "#4d9fff", accD: "#3682e8", bg: "#07111f", bg2: "#0d1b2d", card: "#11243a", card2: "#172f49", txt: "#eef4fb", mut: "#9fb2c8" } },
  { name: "Royal Purple", theme: { acc: "#a78bfa", accD: "#8b5cf6", bg: "#0d0a16", bg2: "#120e1d", card: "#171226", card2: "#1d1730", txt: "#f2eefb", mut: "#b3a8cc" } },
  { name: "Emerald",     theme: { acc: "#34d399", accD: "#10b981", bg: "#071410", bg2: "#0a1a14", card: "#0f241b", card2: "#143023", txt: "#ecfbf3", mut: "#93bfae" } },
  { name: "Rose",        theme: { acc: "#fb7185", accD: "#f43f5e", bg: "#160a0f", bg2: "#1c0e14", card: "#241219", card2: "#2d1720", txt: "#fbeef1", mut: "#c9a0ac" } },
  { name: "Amber",       theme: { acc: "#fbbf24", accD: "#d97706", bg: "#14100a", bg2: "#1a150d", card: "#221b10", card2: "#2b2214", txt: "#fbf5ea", mut: "#c4b391" } },
  { name: "Cyan",        theme: { acc: "#22d3ee", accD: "#0891b2", bg: "#081118", bg2: "#0b1720", card: "#101f2b", card2: "#152836", txt: "#eaf7fb", mut: "#9dbbc8" } },
];

// ─── Admin panel UI accent presets ───
export const ADMIN_THEME_PRESETS: { name: string; accent: string; accentDark: string }[] = [
  { name: "Violet",  accent: "#7c5cff", accentDark: "#6244e0" },
  { name: "Emerald", accent: "#10b981", accentDark: "#059669" },
  { name: "Rose",    accent: "#f43f5e", accentDark: "#e11d48" },
  { name: "Amber",   accent: "#f59e0b", accentDark: "#d97706" },
  { name: "Cyan",    accent: "#06b6d4", accentDark: "#0891b2" },
  { name: "Pink",    accent: "#ec4899", accentDark: "#db2777" },
];
