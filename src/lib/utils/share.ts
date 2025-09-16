/**
 * WhatsApp deep-link helper.
 * Build a link to open WhatsApp with pre-filled text.
 */
export function buildWhatsAppLink(message: string) {
  const encoded = encodeURIComponent(message);
  return `https://wa.me/?text=${encoded}`;
}

/**
 * Convenience to open WhatsApp in a new tab/window.
 */
export function openWhatsApp(message: string) {
  const url = buildWhatsAppLink(message);
  window.open(url, '_blank', 'noopener,noreferrer');
}
