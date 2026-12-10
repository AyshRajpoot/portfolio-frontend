const DEFAULT_FAVICON_COLOR = "#4d9fff";

function safeColor(value?: string) {
  return /^#[0-9a-f]{6}$/i.test(value || "") ? value! : DEFAULT_FAVICON_COLOR;
}

/** Generates the branded favicon without requiring an uploaded image or URL. */
export function faviconDataUrl(color?: string) {
  const fill = safeColor(color);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="16" fill="${fill}"/><path d="M16 49 28.8 15h6.4L48 49h-7.2l-2.7-7.8H25.8L23.2 49H16Zm12-14h8l-4-12-4 12Z" fill="#fff"/></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

export function applyFaviconColor(color?: string) {
  if (typeof document === "undefined") return;
  const href = faviconDataUrl(color);
  const links = document.querySelectorAll<HTMLLinkElement>(
    'link[rel="icon"], link[rel="shortcut icon"], link[rel="apple-touch-icon"]'
  );
  if (links.length) {
    links.forEach((link) => {
      link.href = href;
      if (link.rel.toLowerCase().split(/\s+/).includes("icon")) {
        link.type = "image/svg+xml";
      }
    });
    return;
  }
  const link = document.createElement("link");
  link.rel = "icon";
  link.type = "image/svg+xml";
  link.href = href;
  document.head.appendChild(link);
}
