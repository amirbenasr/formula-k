import config from '@payload-config'
import { NextRequest, NextResponse } from 'next/server'
import { getPayload } from 'payload'

import { PromoError, resolvePromo } from '@/lib/promo/server'

/**
 * Checkout preview of a promo code. The order route re-checks everything when
 * the order is placed, so nothing here is trusted later.
 */
export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => ({}))
  const payload = await getPayload({ config })
  const subtotal = Number(body?.subtotal)

  try {
    const promo = await resolvePromo(payload, {
      code: body?.code,
      phone: body?.phone,
      subtotal: Number.isFinite(subtotal) ? subtotal : 0,
    })
    return NextResponse.json({
      code: promo.code,
      discount: promo.discount,
      label: promo.label,
      prize: promo.prize,
      shortLabel: promo.shortLabel,
    })
  } catch (error) {
    if (error instanceof PromoError) {
      return NextResponse.json({ error: error.message }, { status: error.status })
    }
    payload.logger.error({ err: error, msg: 'Promo validation failed' })
    return NextResponse.json({ error: 'Une erreur est survenue, réessayez.' }, { status: 500 })
  }
}
