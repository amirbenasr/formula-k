/**
 * WhatsApp, international format without "+". NEXT_PUBLIC_WHATSAPP_NUMBER
 * overrides the default; an empty value hides every WhatsApp link.
 */
export const WHATSAPP_NUMBER = (process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ?? '21654041337').replace(
  /\D/g,
  '',
)

/** wa.me link, optionally with a prefilled message. Empty when WhatsApp is off. */
export function whatsappLink(message?: string): string {
  if (!WHATSAPP_NUMBER) return ''
  const text = message ? `?text=${encodeURIComponent(message)}` : ''
  return `https://wa.me/${WHATSAPP_NUMBER}${text}`
}
