import { randomInt } from 'node:crypto'
import type { Payload } from 'payload'

import type { PromoCode } from '@/payload-types'

import {
  computeDiscount,
  generateCode,
  normalizeCode,
  normalizeTunisianPhone,
  pickPrize,
  PRIZES,
  type PrizeKey,
  TAG_AND_GLOW,
  windowState,
} from './tagAndGlow'

/** A failure the customer can read, with the HTTP status to answer with. */
export class PromoError extends Error {
  constructor(
    message: string,
    readonly status = 400,
  ) {
    super(message)
  }
}

/**
 * Phones (8 digits, comma-separated) allowed to scratch and redeem outside the
 * campaign dates, so the founders can test the whole flow on the live site
 * before 12 December without opening it to everyone.
 */
function isPreviewPhone(phone: string): boolean {
  return (process.env.GLOW_PREVIEW_PHONES ?? '')
    .split(',')
    .map((value) => normalizeTunisianPhone(value.trim()))
    .includes(phone)
}

export type ClaimResult = {
  code: string
  prize: PrizeKey
  label: string
  shortLabel: string
  validFrom: string
  validUntil: string
  alreadyClaimed: boolean
}

function toClaimResult(doc: PromoCode, alreadyClaimed: boolean): ClaimResult {
  return {
    code: doc.code,
    prize: doc.prize,
    label: PRIZES[doc.prize].label,
    shortLabel: PRIZES[doc.prize].shortLabel,
    validFrom: doc.validFrom,
    validUntil: doc.validUntil,
    alreadyClaimed,
  }
}

async function findByPhone(payload: Payload, phone: string): Promise<PromoCode | undefined> {
  const { docs } = await payload.find({
    collection: 'promo-codes',
    limit: 1,
    where: {
      and: [{ phone: { equals: phone } }, { campaign: { equals: TAG_AND_GLOW.slug } }],
    },
  })
  return docs[0]
}

/**
 * Scratch the card. Idempotent per phone: scratching again shows the prize
 * already won, so nobody can re-roll for a better one.
 */
export async function claimTagAndGlow(
  payload: Payload,
  input: { phone: unknown; instagram: unknown },
  now = new Date(),
): Promise<ClaimResult> {
  const phone = normalizeTunisianPhone(input.phone)
  if (!phone) throw new PromoError('Numéro invalide : 8 chiffres, ex. 22 123 456.')

  const instagram =
    typeof input.instagram === 'string'
      ? input.instagram.trim().replace(/^@/, '').slice(0, 60) || undefined
      : undefined

  // Someone who already played can always get their code back, even after the
  // game closed (lost screenshot). The code only works with this phone anyway.
  const existing = await findByPhone(payload, phone)
  if (existing) return toClaimResult(existing, true)

  const state = windowState(now, TAG_AND_GLOW.claimOpens, TAG_AND_GLOW.claimCloses)
  if (state !== 'open' && !isPreviewPhone(phone)) {
    throw new PromoError(
      state === 'before' ? 'Le jeu n’a pas encore commencé.' : 'Le jeu est terminé, merci ✨',
      403,
    )
  }

  const issued: Partial<Record<PrizeKey, number>> = {}
  for (const key of Object.keys(PRIZES) as PrizeKey[]) {
    if (PRIZES[key].cap === undefined) continue
    const { totalDocs } = await payload.count({
      collection: 'promo-codes',
      where: {
        and: [{ prize: { equals: key } }, { campaign: { equals: TAG_AND_GLOW.slug } }],
      },
    })
    issued[key] = totalDocs
  }

  // randomInt is uniform on integers; scale to [0, 1) for the weighted draw.
  const prize = pickPrize(issued, randomInt(1_000_000) / 1_000_000)

  // A code collision is astronomically rare; a second claim racing on the same
  // phone hits the unique (phone, campaign) index and returns the first code.
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const doc = await payload.create({
        collection: 'promo-codes',
        data: {
          campaign: TAG_AND_GLOW.slug,
          code: generateCode(randomInt),
          instagram,
          phone,
          prize,
          status: 'issued',
          validFrom: TAG_AND_GLOW.validFrom.toISOString(),
          validUntil: TAG_AND_GLOW.validUntil.toISOString(),
        },
      })
      await saveSubscriber(payload, phone)
      return toClaimResult(doc, false)
    } catch (error) {
      const raced = await findByPhone(payload, phone)
      if (raced) return toClaimResult(raced, true)
      if (attempt === 2) throw error
    }
  }

  throw new PromoError('Une erreur est survenue, réessayez.', 500)
}

/** Campaign players become WhatsApp contacts; a failure here never blocks the prize. */
async function saveSubscriber(payload: Payload, phone: string): Promise<void> {
  try {
    const { totalDocs } = await payload.count({
      collection: 'subscribers',
      where: { phone: { equals: phone } },
    })
    if (totalDocs === 0) {
      await payload.create({ collection: 'subscribers', data: { phone, source: 'campaign' } })
    }
  } catch (error) {
    payload.logger.warn({ err: error, msg: 'Could not save campaign subscriber' })
  }
}

export type AppliedPromo = {
  doc: PromoCode
  code: string
  prize: PrizeKey
  label: string
  shortLabel: string
  discount: number
}

/**
 * Checks a code against the phone on the order. Used for the checkout preview
 * and again, authoritatively, when the order is placed.
 */
export async function resolvePromo(
  payload: Payload,
  input: { code: unknown; phone: unknown; subtotal: number },
  now = new Date(),
): Promise<AppliedPromo> {
  const code = normalizeCode(input.code)
  if (!code) throw new PromoError('Code invalide.')

  const phone = normalizeTunisianPhone(input.phone)
  if (!phone) {
    throw new PromoError('Ajoutez d’abord votre numéro de téléphone dans l’adresse de livraison.')
  }

  const { docs } = await payload.find({
    collection: 'promo-codes',
    limit: 1,
    where: { code: { equals: code } },
  })
  const doc = docs[0]

  // Same message for "no such code" and "someone else's code": don't confirm
  // to a guesser that a code exists.
  if (!doc || doc.phone !== phone) {
    throw new PromoError('Ce code ne correspond pas à ce numéro de téléphone.')
  }
  if (doc.status === 'redeemed') throw new PromoError('Ce code a déjà été utilisé.')
  if (doc.status !== 'issued') throw new PromoError('Ce code n’est plus valable.')

  const state = windowState(now, new Date(doc.validFrom), new Date(doc.validUntil))
  if (state !== 'open' && !isPreviewPhone(phone)) {
    throw new PromoError(
      state === 'before' ? 'Ce code sera utilisable à partir du 15 décembre.' : 'Ce code a expiré.',
    )
  }

  return {
    doc,
    code,
    prize: doc.prize,
    label: PRIZES[doc.prize].label,
    shortLabel: PRIZES[doc.prize].shortLabel,
    discount: computeDiscount(doc.prize, input.subtotal),
  }
}

/** Marks a code used by an order. */
export async function redeemPromo(
  payload: Payload,
  promo: AppliedPromo,
  orderId: number | string,
): Promise<void> {
  await payload.update({
    collection: 'promo-codes',
    id: promo.doc.id,
    data: {
      order: typeof orderId === 'number' ? orderId : Number(orderId),
      redeemedAt: new Date().toISOString(),
      status: 'redeemed',
    },
  })
}
