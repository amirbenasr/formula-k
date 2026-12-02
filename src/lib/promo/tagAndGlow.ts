/**
 * Tag & Glow — the launch campaign.
 *
 * People tag friends under the Instagram post, DM "GLOW", and get a link to
 * /glow. There they enter their phone number and scratch a card: the server draws
 * a prize and issues one code tied to that phone. The code is used at checkout
 * with the same phone number.
 *
 * Everything here is pure (time and randomness are passed in) so it is unit-tested.
 * Dates are Tunisia time (UTC+1, no daylight saving).
 */

export const TAG_AND_GLOW = {
  slug: 'tag-and-glow',
  /** When the scratch card can be played. */
  claimOpens: new Date('2026-12-12T00:00:00+01:00'),
  claimCloses: new Date('2026-12-14T23:59:59+01:00'),
  /** When an issued code can be used at checkout. */
  validFrom: new Date('2026-12-15T00:00:00+01:00'),
  validUntil: new Date('2026-12-31T23:59:59+01:00'),
} as const

export type PrizeKey = 'pct10' | 'pct20' | 'freeMask'

type PrizeDefinition = {
  /** Relative odds while the prize is still available. */
  weight: number
  /** Most codes of this prize ever issued; undefined = unlimited. */
  cap?: number
  percentOff: number
  label: string
  /** Shown on the scratch card and at checkout. */
  shortLabel: string
}

/**
 * Odds and caps chosen by the founders on 2026-12-02: 70 / 20 / 10, with the
 * scarce prizes capped so stock and margin are protected however far the post spreads.
 */
export const PRIZES: Record<PrizeKey, PrizeDefinition> = {
  pct10: { weight: 70, percentOff: 10, label: '-10% sur votre commande', shortLabel: '-10%' },
  freeMask: {
    weight: 20,
    cap: 25,
    percentOff: 0,
    label: 'Un masque en tissu offert',
    shortLabel: 'Masque offert',
  },
  pct20: {
    weight: 10,
    cap: 15,
    percentOff: 20,
    label: '-20% sur votre commande',
    shortLabel: '-20%',
  },
}

/** Fallback when every capped prize is gone: always available. */
const FALLBACK_PRIZE: PrizeKey = 'pct10'

/**
 * Draws a prize. Capped prizes that are exhausted drop out and the odds are
 * spread over what remains. `random` is a number in [0, 1).
 */
export function pickPrize(issued: Partial<Record<PrizeKey, number>>, random: number): PrizeKey {
  const available = (Object.keys(PRIZES) as PrizeKey[]).filter((key) => {
    const { cap } = PRIZES[key]
    return cap === undefined || (issued[key] ?? 0) < cap
  })

  const total = available.reduce((sum, key) => sum + PRIZES[key].weight, 0)
  if (total <= 0) return FALLBACK_PRIZE

  let threshold = random * total
  for (const key of available) {
    threshold -= PRIZES[key].weight
    if (threshold < 0) return key
  }
  return available[available.length - 1] ?? FALLBACK_PRIZE
}

/**
 * Tunisian mobile numbers: 8 digits starting with 2, 4, 5 or 9, optionally
 * prefixed with +216 / 00216 / 216. Returns the 8 digits, or null.
 */
export function normalizeTunisianPhone(input: unknown): string | null {
  if (typeof input !== 'string') return null
  let digits = input.replace(/\D/g, '')
  if (digits.startsWith('00216')) digits = digits.slice(5)
  else if (digits.length === 11 && digits.startsWith('216')) digits = digits.slice(3)
  return /^[2459]\d{7}$/.test(digits) ? digits : null
}

/** No 0/O or 1/I: codes are read out loud and typed on phones. */
const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'

/** `randomInt(n)` returns an integer in [0, n). */
export function generateCode(randomInt: (max: number) => number): string {
  let suffix = ''
  for (let i = 0; i < 6; i++) suffix += CODE_ALPHABET[randomInt(CODE_ALPHABET.length)]
  return `GLOW-${suffix}`
}

export function normalizeCode(input: unknown): string | null {
  if (typeof input !== 'string') return null
  const code = input.trim().toUpperCase().replace(/\s+/g, '')
  return /^GLOW-[A-Z0-9]{6}$/.test(code) ? code : null
}

/** Discount in dinars, rounded to the millime. Never more than the subtotal. */
export function computeDiscount(prize: PrizeKey, subtotal: number): number {
  if (!(subtotal > 0)) return 0
  const raw = (subtotal * PRIZES[prize].percentOff) / 100
  return Math.min(subtotal, Math.round(raw * 1000) / 1000)
}

export type WindowState = 'before' | 'open' | 'after'

export function windowState(now: Date, opens: Date, closes: Date): WindowState {
  if (now < opens) return 'before'
  if (now > closes) return 'after'
  return 'open'
}

export function isPrizeKey(value: unknown): value is PrizeKey {
  return typeof value === 'string' && value in PRIZES
}
