import config from '@payload-config'
import { NextRequest, NextResponse } from 'next/server'
import { getPayload } from 'payload'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

/** Footer newsletter sign-up. Idempotent: signing up twice is a success, not an error. */
export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => ({}))
  const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : ''

  if (!EMAIL_RE.test(email) || email.length > 254) {
    return NextResponse.json({ error: 'Adresse e-mail invalide.' }, { status: 400 })
  }

  const payload = await getPayload({ config })

  const existing = await payload.find({
    collection: 'subscribers',
    limit: 1,
    where: { email: { equals: email } },
  })

  if (existing.totalDocs === 0) {
    await payload.create({
      collection: 'subscribers',
      data: { email, source: 'footer' },
    })
  }

  return NextResponse.json({ ok: true })
}
