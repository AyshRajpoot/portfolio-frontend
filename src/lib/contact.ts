export const whatsappMessage = "Hello Ayesha, I would like to connect with you. Please let me know a convenient time to talk.";

export function isWhatsApp(item: { label: string; href?: string }) {
  return /whatsapp|wa\.me/i.test([item.label, item.href].join(" "));
}
