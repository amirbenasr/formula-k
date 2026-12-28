import type { CollectionAfterChangeHook, CollectionAfterDeleteHook } from 'payload'

import { revalidatePath, revalidateTag } from 'next/cache'

import { STOREFRONT_CACHE_TAG } from '@/utilities/storefrontCache'

/**
 * Pages that cache product data (price, stock, photo).
 *
 * The homepage used to be static and kept serving the prices it was built with,
 * weeks after a product was repriced in the admin, while /shop (dynamic) showed
 * the new ones. Its data is now cached under STOREFRONT_CACHE_TAG.
 */
const STOREFRONT_PATHS = ['/', '/shop', '/brands']

function revalidateStorefront(slugs: (string | null | undefined)[]): void {
  try {
    for (const path of STOREFRONT_PATHS) revalidatePath(path)
    revalidatePath('/brands/[slug]', 'page')
    for (const slug of new Set(slugs.filter(Boolean))) revalidatePath(`/products/${slug}`)
    revalidateTag('categories')
    revalidateTag(STOREFRONT_CACHE_TAG)
  } catch {
    // Outside a Next.js request (seed scripts, migrations, CLI imports) there is
    // no cache to revalidate, and Next throws. Saving the product must not fail.
  }
}

export const revalidateProductAfterChange: CollectionAfterChangeHook = ({
  doc,
  previousDoc,
  req: { context },
}) => {
  if (context.disableRevalidate) return doc

  // Drafts and autosaves don't change what shoppers see unless the product was
  // or becomes published.
  if (doc?._status === 'published' || previousDoc?._status === 'published') {
    revalidateStorefront([doc?.slug, previousDoc?.slug])
  }

  return doc
}

export const revalidateProductAfterDelete: CollectionAfterDeleteHook = ({
  doc,
  req: { context },
}) => {
  if (!context.disableRevalidate) revalidateStorefront([doc?.slug])
  return doc
}
