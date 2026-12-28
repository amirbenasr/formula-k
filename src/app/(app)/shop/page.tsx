import { ProductCard, type ProductCardProduct } from '@/components/ProductCard'
import { ProductPagination } from '@/components/ProductCard/Pagination'
import { ProductGrid } from '@/components/ProductCard/ProductGrid'
import { searchProductCatalog } from '@/utilities/storefront'
import configPromise from '@payload-config'
import type { Metadata } from 'next'
import { getPayload } from 'payload'
import React from 'react'

export const metadata: Metadata = {
  description:
    'Tous les soins coréens Formula K : sérums, crèmes, nettoyants, essences, solaires. Livraison 24-48h partout en Tunisie, paiement à la livraison.',
  title: 'Tous les produits | Formula K',
}

/** Products per page — three full rows of the 4-column grid. */
const PAGE_SIZE = 12

type SearchParams = { [key: string]: string | string[] | undefined }

type Props = {
  searchParams: Promise<SearchParams>
}

/** Search params can repeat; the storefront only ever uses the first value. */
function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value
}

export default async function ShopPage({ searchParams }: Props) {
  const params = await searchParams
  const searchValue = first(params.q)
  const sort = first(params.sort)
  const category = first(params.category)
  const showSoldOut = first(params.stock) === 'all'

  const requestedPage = Number.parseInt(first(params.page) ?? '1', 10)
  const page = Number.isFinite(requestedPage) && requestedPage > 0 ? requestedPage : 1

  const payload = await getPayload({ config: configPromise })

  const products = await payload.find({
    collection: 'products',
    draft: false,
    overrideAccess: false,
    limit: PAGE_SIZE,
    page,
    select: {
      title: true,
      slug: true,
      brand: true,
      gallery: true,
      categories: true,
      priceInUSD: true,
      inventory: true,
      enableVariants: true,
      variants: true,
      createdAt: true,
      tagline: true,
    },
    ...(sort ? { sort } : { sort: 'title' }),
    where: {
      and: [
        {
          _status: {
            equals: 'published',
          },
        },
        // Browsing shows only what can be bought; a search still finds sold-out
        // products so someone looking for one sees it exists (and can come back).
        ...(searchValue || showSoldOut
          ? []
          : [{ or: [{ inventory: { greater_than: 0 } }, { enableVariants: { equals: true } }] }]),
        ...(searchValue
          ? [
              {
                // `description` is richText (jsonb): `like` on it is invalid
                // SQL on Postgres and made every search fail silently.
                or: [
                  {
                    title: {
                      like: searchValue,
                    },
                  },
                  {
                    'brand.title': {
                      like: searchValue,
                    },
                  },
                  // French words shoppers type (« masque », « acné ») live here,
                  // not in the English product names.
                  { tagline: { like: searchValue } },
                  { searchKeywords: { like: searchValue } },
                ],
              },
            ]
          : []),
        ...(category
          ? [
              {
                categories: {
                  contains: category,
                },
              },
            ]
          : []),
      ],
    },
  })

  let docs = products.docs as ProductCardProduct[]
  let totalDocs = products.totalDocs
  let currentPage = page

  // `like` in Postgres is accent-sensitive, so "creme" never matched "Crème".
  // Fall back to the normalised catalogue search when the SQL query finds nothing.
  if (searchValue && products.docs.length === 0 && page === 1) {
    const fallback = await searchProductCatalog(payload, searchValue, 60)

    if (sort) {
      const direction = sort.startsWith('-') ? -1 : 1
      const field = sort.replace(/^-/, '')

      fallback.sort((a, b) => {
        if (field === 'priceInUSD') return ((a.priceInUSD ?? 0) - (b.priceInUSD ?? 0)) * direction
        if (field === 'createdAt') {
          const aTime = a.createdAt ? new Date(a.createdAt).getTime() : 0
          const bTime = b.createdAt ? new Date(b.createdAt).getTime() : 0
          return (aTime - bTime) * direction
        }
        return a.title.localeCompare(b.title, 'fr') * direction
      })
    }

    totalDocs = fallback.length
    docs = fallback.slice(0, PAGE_SIZE)
    currentPage = 1
  }

  const totalPages = Math.max(1, Math.ceil(totalDocs / PAGE_SIZE))
  const countLabel = `${totalDocs} ${totalDocs > 1 ? 'produits' : 'produit'}`

  const buildPageHref = (target: number) => {
    const next = new URLSearchParams()

    if (searchValue) next.set('q', searchValue)
    if (sort) next.set('sort', sort)
    if (category) next.set('category', category)
    if (target > 1) next.set('page', String(target))

    const query = next.toString()

    return query ? `/shop?${query}` : '/shop'
  }

  return (
    <div>
      <header className="mb-6">
        <h1 className="font-serif text-2xl font-medium text-foreground sm:text-3xl">
          Tous les produits
        </h1>
        <p className="mt-2 text-sm text-muted">
          {searchValue ? `${countLabel} pour « ${searchValue} »` : countLabel}
        </p>
      </header>

      {totalDocs === 0 ? (
        <div className="surface surface-pad border-dashed text-center">
          <p className="text-muted">
            {searchValue
              ? 'Aucun produit ne correspond à cette recherche.'
              : 'Aucun produit disponible pour le moment.'}
          </p>
        </div>
      ) : (
        <>
          <ProductGrid>
            {docs.map((product) => {
              return (
                <ProductCard
                  key={product.id}
                  product={product}
                  imageSizes="(min-width: 1024px) 22vw, 45vw"
                />
              )
            })}
          </ProductGrid>

          <ProductPagination
            hrefForPage={buildPageHref}
            page={currentPage}
            totalPages={totalPages}
          />
        </>
      )}
    </div>
  )
}
