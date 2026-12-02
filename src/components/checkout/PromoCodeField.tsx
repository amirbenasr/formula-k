'use client'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import type { PrizeKey } from '@/lib/promo/tagAndGlow'
import { Tag, X } from 'lucide-react'
import React, { useState } from 'react'

export type AppliedPromoCode = {
  code: string
  prize: PrizeKey
  label: string
  shortLabel: string
}

type Props = {
  applied: AppliedPromoCode | null
  onApply: (promo: AppliedPromoCode) => void
  onRemove: () => void
  /** Phone on the delivery address: a code only works with the number it was won with. */
  phone?: string | null
  subtotal: number
}

export function PromoCodeField({ applied, onApply, onRemove, phone, subtotal }: Props) {
  const [code, setCode] = useState('')
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)

  if (applied) {
    return (
      <div className="flex items-center justify-between gap-3 rounded-xl border border-primary/30 bg-primary/10 px-3 py-2 text-sm">
        <span className="flex min-w-0 items-center gap-2">
          <Tag className="h-4 w-4 shrink-0 text-primary-ink" />
          <span className="truncate font-medium text-foreground">{applied.code}</span>
          <span className="shrink-0 text-muted">· {applied.shortLabel}</span>
        </span>
        <button
          aria-label="Retirer le code"
          className="rounded-full p-1 text-muted hover:bg-card hover:text-foreground"
          onClick={onRemove}
          type="button"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    )
  }

  async function apply() {
    if (!code.trim()) return
    setPending(true)
    setError('')
    try {
      const res = await fetch('/api/glow/validate', {
        body: JSON.stringify({ code, phone, subtotal }),
        headers: { 'Content-Type': 'application/json' },
        method: 'POST',
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(data?.error || 'Code invalide.')
      onApply({
        code: data.code,
        label: data.label,
        prize: data.prize,
        shortLabel: data.shortLabel,
      })
      setCode('')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Code invalide.')
    } finally {
      setPending(false)
    }
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="flex gap-2">
        <Input
          aria-label="Code promo"
          autoCapitalize="characters"
          className="flex-1 uppercase placeholder:normal-case"
          onChange={(event) => setCode(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter') {
              event.preventDefault()
              void apply()
            }
          }}
          placeholder="Code promo"
          value={code}
        />
        <Button
          disabled={pending || !code.trim()}
          onClick={() => void apply()}
          type="button"
          variant="outline"
        >
          {pending ? '…' : 'Appliquer'}
        </Button>
      </div>
      {error ? (
        <p className="text-xs text-destructive" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  )
}
