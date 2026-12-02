'use client'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import type { WindowState } from '@/lib/promo/tagAndGlow'
import { Check, Copy, Gift } from 'lucide-react'
import Link from 'next/link'
import React, { useCallback, useEffect, useRef, useState } from 'react'

type Claim = {
  code: string
  label: string
  shortLabel: string
  validUntil: string
  alreadyClaimed: boolean
}

/** Share of the card that must be scratched before it reveals itself. */
const REVEAL_AT = 0.45
const BRUSH = 22

export function GlowScratchCard({ initialState }: { initialState: WindowState }) {
  const [claim, setClaim] = useState<Claim | null>(null)
  const [phone, setPhone] = useState('')
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    setPending(true)
    setError('')
    try {
      const res = await fetch('/api/glow/claim', {
        body: JSON.stringify({ instagram: form.get('instagram'), phone: form.get('phone') }),
        headers: { 'Content-Type': 'application/json' },
        method: 'POST',
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(data?.error || 'Une erreur est survenue, réessayez.')
      setPhone(String(form.get('phone') ?? ''))
      setClaim(data)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Une erreur est survenue, réessayez.')
    } finally {
      setPending(false)
    }
  }

  if (claim) return <Reveal claim={claim} phone={phone} />

  return (
    <form className="surface surface-pad flex flex-col gap-4" onSubmit={onSubmit}>
      {initialState === 'before' ? (
        <p className="rounded-xl bg-secondary/50 p-3 text-sm text-muted">
          Le jeu ouvre le 12 décembre. Revenez très vite !
        </p>
      ) : null}
      {initialState === 'after' ? (
        <p className="rounded-xl bg-secondary/50 p-3 text-sm text-muted">
          Le jeu est terminé, merci pour votre participation ✨ Vous avez déjà gratté ? Entrez votre
          numéro pour retrouver votre code.
        </p>
      ) : null}

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="glow-phone">Votre numéro de téléphone</Label>
        <Input
          autoComplete="tel"
          id="glow-phone"
          inputMode="tel"
          name="phone"
          placeholder="22 123 456"
          required
          type="tel"
        />
        <p className="text-xs text-muted">
          Votre code ne marchera qu’avec ce numéro : utilisez le même à la commande.
        </p>
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="glow-instagram">Votre compte Instagram</Label>
        <Input
          autoCapitalize="none"
          autoComplete="off"
          id="glow-instagram"
          name="instagram"
          placeholder="@votre.compte"
        />
      </div>

      {error ? (
        <p className="text-sm text-destructive" role="alert">
          {error}
        </p>
      ) : null}

      <Button disabled={pending} size="lg" type="submit">
        {pending ? 'Un instant…' : 'Gratter ma carte'}
      </Button>

      <p className="text-[11px] leading-relaxed text-muted">
        Une carte par numéro. En jouant, vous acceptez que Formula K vous contacte au sujet de votre
        code et de ses offres. Vous pouvez demander la suppression de votre numéro à tout moment.
      </p>
    </form>
  )
}

function Reveal({ claim, phone }: { claim: Claim; phone: string }) {
  const [revealed, setRevealed] = useState(claim.alreadyClaimed)
  const [copied, setCopied] = useState(false)

  const validUntil = new Date(claim.validUntil).toLocaleDateString('fr-TN', {
    day: 'numeric',
    month: 'long',
  })

  async function copy() {
    try {
      await navigator.clipboard.writeText(claim.code)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2000)
    } catch {
      // Clipboard can be blocked in in-app browsers; the code is on screen anyway.
    }
  }

  return (
    <div className="flex flex-col gap-5">
      {claim.alreadyClaimed ? (
        <p className="text-sm text-muted">Vous avez déjà gratté votre carte, voici votre code :</p>
      ) : (
        <p className="text-sm text-muted">Grattez la carte avec le doigt 👇</p>
      )}

      <div className="relative aspect-[16/10] w-full overflow-hidden rounded-3xl border border-primary/30 bg-card shadow-sm">
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 p-6 text-center">
          <Gift className="h-8 w-8 text-primary-ink" />
          <p className="font-serif text-4xl font-bold text-foreground">{claim.shortLabel}</p>
          <p className="text-sm text-muted">{claim.label}</p>
        </div>
        {revealed ? null : <ScratchLayer onReveal={() => setRevealed(true)} />}
      </div>

      {revealed ? (
        <div className="surface surface-pad flex flex-col gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-muted">Votre code</p>
            <div className="mt-2 flex items-center gap-2">
              <code className="flex-1 rounded-xl bg-secondary/50 px-4 py-3 text-center font-mono text-xl font-semibold tracking-wider text-foreground">
                {claim.code}
              </code>
              <Button aria-label="Copier le code" onClick={copy} size="icon" variant="outline">
                {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
              </Button>
            </div>
          </div>
          <ul className="flex flex-col gap-1.5 text-sm text-muted">
            <li>📅 Valable du 15 décembre au {validUntil}.</li>
            <li>📱 Uniquement avec le numéro {phone || 'utilisé ici'}.</li>
            <li>🎁 En plus du cadeau offert avec chaque commande (mini LANEIGE ou patchs).</li>
          </ul>
          <p className="text-xs text-muted">
            Faites une capture d’écran pour ne pas perdre votre code.
          </p>
          <Button asChild size="lg">
            <Link href="/shop">Découvrir la boutique</Link>
          </Button>
        </div>
      ) : (
        <button
          className="self-center text-xs text-muted underline underline-offset-4"
          onClick={() => setRevealed(true)}
          type="button"
        >
          Révéler sans gratter
        </button>
      )}
    </div>
  )
}

/** A canvas foil that erases under the pointer and reveals itself past REVEAL_AT. */
function ScratchLayer({ onReveal }: { onReveal: () => void }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const drawing = useRef(false)
  const moves = useRef(0)
  const done = useRef(false)

  useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d', { willReadFrequently: true })
    if (!canvas || !ctx) return

    const ratio = window.devicePixelRatio || 1
    const { width, height } = canvas.getBoundingClientRect()
    canvas.width = width * ratio
    canvas.height = height * ratio
    ctx.scale(ratio, ratio)

    const gradient = ctx.createLinearGradient(0, 0, width, height)
    gradient.addColorStop(0, '#e8b4bc')
    gradient.addColorStop(0.5, '#f6d6c8')
    gradient.addColorStop(1, '#d9a5b3')
    ctx.fillStyle = gradient
    ctx.fillRect(0, 0, width, height)

    ctx.fillStyle = 'rgba(255,255,255,0.9)'
    ctx.font = '600 20px system-ui, sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText('✨ Grattez ici ✨', width / 2, height / 2)
  }, [])

  const clearedShare = useCallback((): number => {
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d', { willReadFrequently: true })
    if (!canvas || !ctx) return 0
    const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height)
    let cleared = 0
    let sampled = 0
    // Every 32nd pixel is plenty to estimate the share.
    for (let i = 3; i < data.length; i += 4 * 32) {
      sampled++
      if ((data[i] ?? 255) < 128) cleared++
    }
    return sampled ? cleared / sampled : 0
  }, [])

  const scratch = useCallback(
    (event: React.PointerEvent<HTMLCanvasElement>) => {
      // A mouse drag that started just outside the card (e.g. its rounded corner) counts too.
      if (done.current || !(drawing.current || event.buttons === 1)) return
      const canvas = canvasRef.current
      const ctx = canvas?.getContext('2d', { willReadFrequently: true })
      if (!canvas || !ctx) return
      const rect = canvas.getBoundingClientRect()
      // destination-out erases by the brush's alpha: it must be fully opaque,
      // or the foil only fades and never counts as scratched.
      ctx.globalCompositeOperation = 'destination-out'
      ctx.fillStyle = '#000'
      ctx.beginPath()
      ctx.arc(event.clientX - rect.left, event.clientY - rect.top, BRUSH, 0, Math.PI * 2)
      ctx.fill()

      moves.current++
      if (moves.current % 8 === 0 && clearedShare() >= REVEAL_AT) {
        done.current = true
        onReveal()
      }
    },
    [clearedShare, onReveal],
  )

  return (
    <canvas
      aria-label="Carte à gratter"
      className="absolute inset-0 h-full w-full cursor-pointer touch-none"
      onPointerDown={(event) => {
        drawing.current = true
        event.currentTarget.setPointerCapture(event.pointerId)
        scratch(event)
      }}
      onPointerMove={scratch}
      onPointerUp={() => {
        drawing.current = false
      }}
      ref={canvasRef}
    />
  )
}
