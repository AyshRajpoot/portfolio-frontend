export function renderBold(text: string): React.ReactNode[] {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((p, i) =>
    p.startsWith("**") && p.endsWith("**") ? <b key={i}>{p.slice(2, -2)}</b> : p
  );
}

export function projectText(text = "") {
  return String(text ?? "").replace(/\b(?:zeolit|zoelit)\b/gi, "ZOELIT");
}

export function portfolioFonts(savedTheme: { fontHeading?: string; fontBody?: string }) {
  const legacyFonts = savedTheme.fontHeading === "Outfit" && savedTheme.fontBody === "Plus Jakarta Sans";
  const fontHeading = legacyFonts ? "Manrope" : (savedTheme.fontHeading || "").trim() || "Manrope";
  const fontBody = legacyFonts ? "Inter" : (savedTheme.fontBody || "").trim() || "Inter";
  return { fontHeading, fontBody };
}
