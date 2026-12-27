'use client'

import { Price } from '@/components/Price'
import { Button } from '@/components/ui/button'
import { PIXEL_CURRENCY, trackPixel } from '@/lib/metaPixel'
import type { Product, Variant } from '@/payload-types'
import { cn } from '@/utilities/cn'

import { useCart } from '@payloadcms/plugin-ecommerce/client/react'
import { useSearchParams } from 'next/navigation'
import React, { useCallback, useEffect, useMemo, useState } from 'react'
import { toast } from 'sonner'

type Props = {
  product: Product
}

/** Stable empty array so the memo below keeps a constant identity. */
const NO_VARIANTS: (number | Variant)[] = []

/**
 * Phone-only add-to-cart bar. It slides in once the main buy button
 * (`#buy-panel`) has scrolled above the screen, so a shopper reading the
 * description or the steps never has to scroll back up to buy.
 */
export function StickyBuyBar({ product }: Props) {
  const { addItem, isLoading } = useCart()
  const searchParams = useSearchParams()
  const [visible, setVisible] = useState(false)
  const [pending, setPending] = useState(false)

  useEffect(() => {
    const target = document.getElementById('buy-panel')
    if (!target || typeof IntersectionObserver === 'undefined') return

    const observer = new IntersectionObserver(
      ([entry]) => {
        // Only once the panel is *above* the viewport, not before reaching it.
        setVisible(!entry.isIntersecting && entry.boundingClientRect.top < 0)
      },
      { threshold: 0 },
    )

    observer.observe(target)
    return () => observer.disconnect()
  }, [])

  const variants = product.variants?.docs || NO_VARIANTS

  const selectedVariant = useMemo<Variant | undefined>(() => {
    if (!product.enableVariants || !variants.length) return undefined
    const variantId = searchParams.get('variant')
    const match = variants.find(
      (variant) => typeof variant === 'object' && String(variant.id) === variantId,
    )
    return match && typeof match === 'object' ? match : undefined
  }, [product.enableVariants, searchParams, variants])

  const needsVariantChoice = Boolean(product.enableVariants && !selectedVariant)
  const available = product.enableVariants
    ? (selectedVariant?.inventory ?? 0)
    : (product.inventory ?? 0)
  const soldOut = !needsVariantChoice && available <= 0
  const price = selectedVariant?.priceInUSD ?? product.priceInUSD

  const onClick = useCallback(async () => {
    if (needsVariantChoice) {
      document.getElementById('buy-panel')?.scrollIntoView({ behavior: 'smooth', block: 'center' })
      return
    }
    if (pending || soldOut) return

    setPending(true)
    try {
      await addItem({ product: product.id, variant: selectedVariant?.id ?? undefined }, 1)
      trackPixel('AddToCart', {
        content_ids: [String(product.id)],
        content_name: product.title,
        content_type: 'product',
        currency: PIXEL_CURRENCY,
        value: price ?? 0,
      })
      window.dispatchEvent(new CustomEvent('fk:open-cart'))
    } catch {
      toast.error("Impossible d'ajouter ce produit", { description: 'Réessayez dans un instant.' })
    } finally {
      setPending(false)
    }
  }, [addItem, needsVariantChoice, pending, price, product.id, product.title, selectedVariant, soldOut])

  return (
    <div
      aria-hidden={!visible}
      className={cn(
        'fixed inset-x-0 bottom-0 z-40 border-t border-border bg-card/95 backdrop-blur transition-transform duration-300 lg:hidden',
        visible ? 'translate-y-0' : 'pointer-events-none translate-y-full',
      )}
    >
      <div className="container flex items-center gap-3 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        <div className="min-w-0 flex-1">
          <p className="truncate text-xs text-muted">{product.title}</p>
          {typeof price === 'number' ? (
            <Price amount={price} className="text-lg font-semibold" />
          ) : null}
        </div>
        <Button
          className="shrink-0"
          disabled={soldOut || pending || isLoading}
          onClick={onClick}
          size="lg"
          tabIndex={visible ? 0 : -1}
          type="button"
        >
          {soldOut ? 'Rupture de stock' : needsVariantChoice ? 'Choisir' : 'Ajouter au panier'}
        </Button>
      </div>
    </div>
  )
}
