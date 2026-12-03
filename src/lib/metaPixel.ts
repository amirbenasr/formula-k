/**
 * Thin wrapper over Meta's `fbq`. Every call is a no-op when the pixel is not
 * configured (no NEXT_PUBLIC_META_PIXEL_ID) or was blocked, so call sites never
 * need to guard.
 *
 * Values are in TND: the catalogue stores dinars in the template's `priceInUSD`
 * field, so the number is right and only the field name is misleading.
 */
type FbqParams = Record<string, unknown>

declare global {
  interface Window {
    fbq?: (...args: unknown[]) => void
  }
}

/**
 * Formula K's pixel. A pixel ID is public (it ships in every page's HTML), so the
 * production default lives here. It is on only for Vercel's Production deployment:
 * staging, PR previews and local builds never send test traffic to Ads Manager.
 * NEXT_PUBLIC_META_PIXEL_ID overrides it anywhere (set it to an empty string to
 * switch the pixel off). NEXT_PUBLIC_VERCEL_ENV is inlined by next.config.js.
 */
const DEFAULT_PIXEL_ID = '1402078441814519'

export const META_PIXEL_ID =
  process.env.NEXT_PUBLIC_META_PIXEL_ID ??
  (process.env.NEXT_PUBLIC_VERCEL_ENV === 'production' ? DEFAULT_PIXEL_ID : undefined)

export const PIXEL_CURRENCY = 'TND'

export function trackPixel(event: string, params?: FbqParams, eventID?: string): void {
  if (typeof window === 'undefined' || !META_PIXEL_ID || typeof window.fbq !== 'function') return
  window.fbq('track', event, params ?? {}, eventID ? { eventID } : undefined)
}
