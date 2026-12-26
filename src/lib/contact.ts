export const whatsappMessage = "Hello Ayesha, I would like to connect with you. Please let me know a convenient time to talk.";

export function isWhatsApp(item: { label: string; href?: string }) {
  return /whatsapp|wa\.me/i.test([item.label, item.href].join(" "));
}

export const defaultWhatsAppNumber = "03324681079";

export function whatsappLink(phone = defaultWhatsAppNumber) {
  const compact = String(phone ?? "").replace(/[()\s.-]/g, "");
  if (!/^(?:03\d{9}|(?:\+|00)?[1-9]\d{7,14})$/.test(compact)) return null;
  const digits = compact.replace(/^(?:\+|00)/, "").replace(/^0(?=3\d{9}$)/, "92");
  if (!/^[1-9]\d{7,14}$/.test(digits)) return null;
  if (digits.startsWith("92") && !/^923\d{9}$/.test(digits)) return null;
  return "https://wa.me/" + digits + "?text=" + encodeURIComponent(whatsappMessage);
}

export function isWhatsAppLink(href: string) {
  return href === "@whatsapp" || /^https?:\/\/(?:wa\.me|(?:api|web)\.whatsapp\.com)\//i.test(href);
}
