'use client'

import { useCart } from '@payloadcms/plugin-ecommerce/client/react'
import { Check, Loader2, Plus, X } from 'lucide-react'
import React, { useCallback, useState } from 'react'
import { toast } from 'sonner'

import { PIXEL_CURRENCY, trackPixel } from '@/lib/metaPixel'
import { cn } from '@/utilities/cn'

type Props = {
  /** Product id (numeric for this project) */
  productId: number
  /** Product title, used in the confirmation toast */
  title: string
  /** Product uses variants — the shopper must pick one on the product page */
  requiresVariant?: boolean
  /** Out of stock — button is rendered disabled */
  soldOut?: boolean
  className?: string
}

/**
 * One-tap add to cart for product grids and rails.
 * Deliberately a small client island so product listings can stay server-rendered.
 */
export function QuickAdd({ productId, title, requiresVariant, soldOut, className }: Props) {
  const { addItem, isLoading } = useCart()
  const [pending, setPending] = useState(false)
  const [justAdded, setJustAdded] = useState(false)

  const add = useCallback(
    async (event: React.MouseEvent<HTMLButtonElement>) => {
      // The card itself is a link — never navigate when adding to the cart.
      event.preventDefault()
      event.stopPropagation()

      if (pending || justAdded || soldOut) return

      setPending(true)

      try {
        await addItem({ product: productId })
        trackPixel('AddToCart', {
          content_ids: [String(productId)],
          content_name: title,
          content_type: 'product',
          currency: PIXEL_CURRENCY,
        })
        setJustAdded(true)
        // The cart drawer opening is the confirmation (no toast over its button).
        window.dispatchEvent(new CustomEvent('fk:open-cart'))
        window.setTimeout(() => setJustAdded(false), 2500)
      } catch {
        toast.error("Impossible d'ajouter ce produit", {
          description: 'Réessayez dans un instant.',
        })
      } finally {
        setPending(false)
      }
    },
    [addItem, justAdded, pending, productId, soldOut, title],
  )

  const label = soldOut
    ? 'Rupture de stock'
    : requiresVariant
      ? 'Voir les options'
      : 'Ajouter au panier'

  return (
    <button
      type="button"
      onClick={add}
      disabled={soldOut || pending || isLoading}
      aria-label={soldOut ? `${title} — rupture de stock` : `Ajouter ${title} au panier`}
      title={label}
      className={cn(
        'inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border transition-all duration-200',
        'focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-primary/40',
        soldOut
          ? 'cursor-not-allowed border-border bg-secondary/70 text-muted'
          : justAdded
            ? 'border-success bg-success/20 text-foreground'
            : 'border-transparent bg-primary text-primary-foreground shadow-soft hover:bg-primary/90 active:scale-95',
        className,
      )}
    >
      {soldOut ? (
        <X className="h-4 w-4" />
      ) : pending ? (
        <Loader2 className="h-4 w-4 animate-spin" />
      ) : justAdded ? (
        <Check className="h-4 w-4" />
      ) : (
        <Plus className="h-4 w-4" />
      )}
    </button>
  )
}
