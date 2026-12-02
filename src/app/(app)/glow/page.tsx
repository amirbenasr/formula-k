import type { Metadata } from 'next'
import React from 'react'

import { GlowScratchCard } from '@/components/glow/GlowScratchCard'
import { TAG_AND_GLOW, windowState } from '@/lib/promo/tagAndGlow'

export const metadata: Metadata = {
  title: 'Tag & Glow – Grattez votre carte | Formula K',
  description: 'Grattez votre carte Formula K et découvrez votre code cadeau.',
  // Reached from Instagram DMs only; not a page to rank.
  robots: { index: false, follow: false },
}

// The open/closed state depends on the clock, so never serve a cached copy.
export const dynamic = 'force-dynamic'

export default function GlowPage() {
  const state = windowState(new Date(), TAG_AND_GLOW.claimOpens, TAG_AND_GLOW.claimCloses)

  return (
    <section className="relative overflow-hidden bg-gradient-to-br from-primary/15 via-background to-accent/10">
      <div className="pointer-events-none absolute -left-16 top-10 h-56 w-56 rounded-full bg-primary/15 blur-3xl" />
      <div className="pointer-events-none absolute -right-10 bottom-0 h-64 w-64 rounded-full bg-accent/15 blur-3xl" />
      <div className="container relative flex justify-center py-10 lg:py-16">
        <div className="w-full max-w-md">
          <p className="badge-new mb-4">Tag &amp; Glow</p>
          <h1 className="font-serif text-3xl font-bold leading-tight text-foreground sm:text-4xl">
            Grattez votre carte ✨
          </h1>
          <p className="mt-3 text-sm text-muted sm:text-base">
            Merci d’avoir tagué vos amies ! Entrez votre numéro et découvrez votre code : -10%, -20%
            ou un masque offert, à utiliser du 15 au 31 décembre.
          </p>
          <div className="mt-8">
            <GlowScratchCard initialState={state} />
          </div>
        </div>
      </div>
    </section>
  )
}
