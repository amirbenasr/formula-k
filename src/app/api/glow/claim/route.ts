import config from '@payload-config'
import { NextRequest, NextResponse } from 'next/server'
import { getPayload } from 'payload'

import { claimTagAndGlow, PromoError } from '@/lib/promo/server'

/** Tag & Glow scratch card: phone in, prize and one-use code out. */
export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => ({}))
  const payload = await getPayload({ config })

  try {
    const result = await claimTagAndGlow(payload, {
      instagram: body?.instagram,
      phone: body?.phone,
    })
    return NextResponse.json(result)
  } catch (error) {
    if (error instanceof PromoError) {
      return NextResponse.json({ error: error.message }, { status: error.status })
    }
    payload.logger.error({ err: error, msg: 'Tag & Glow claim failed' })
    return NextResponse.json({ error: 'Une erreur est survenue, réessayez.' }, { status: 500 })
  }
}
