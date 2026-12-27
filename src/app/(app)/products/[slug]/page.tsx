import type { Media, Product } from '@/payload-types'

import { RenderBlocks } from '@/blocks/RenderBlocks'
import { ProductCard, type ProductCardProduct } from '@/components/ProductCard'
import { productCardSelect } from '@/utilities/storefront'
import { Gallery } from '@/components/product/Gallery'
import { ProductDescription } from '@/components/product/ProductDescription'
import { ProductVideos } from '@/components/product/ProductVideos'
import configPromise from '@payload-config'
import { getPayload, type Where } from 'payload'
import { draftMode } from 'next/headers'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import React, { Suspense } from 'react'
import { ChevronLeftIcon } from 'lucide-react'
import { Metadata } from 'next'

type Args = {
  params: Promise<{
    slug: string
  }>
}

export async function generateMetadata({ params }: Args): Promise<Metadata> {
  const { slug } = await params
  const product = await queryProductBySlug({ slug })

  if (!product) return notFound()

  const gallery = product.gallery?.filter((item) => typeof item.image === 'object') || []

  const metaImage = typeof product.meta?.image === 'object' ? product.meta?.image : undefined
  const canIndex = product._status === 'published'

  const seoImage = metaImage || (gallery.length ? (gallery[0]?.image as Media) : undefined)

  return {
    description: product.meta?.description || '',
    openGraph: seoImage?.url
      ? {
          images: [
            {
              alt: seoImage?.alt,
              height: seoImage.height!,
              url: seoImage?.url,
              width: seoImage.width!,
            },
          ],
        }
      : null,
    robots: {
      follow: canIndex,
      googleBot: {
        follow: canIndex,
        index: canIndex,
      },
      index: canIndex,
    },
    title: product.meta?.title || product.title,
  }
}

export default async function ProductPage({ params }: Args) {
  const { slug } = await params
  const product = await queryProductBySlug({ slug })

  if (!product) return notFound()

  const gallery =
    product.gallery
      ?.filter((item) => typeof item.image === 'object')
      .map((item) => ({
        ...item,
        image: item.image as Media,
      })) || []

  const metaImage = typeof product.meta?.image === 'object' ? product.meta?.image : undefined
  const hasStock = product.enableVariants
    ? product?.variants?.docs?.some((variant) => {
        if (typeof variant !== 'object') return false
        return variant.inventory && variant?.inventory > 0
      })
    : product.inventory! > 0

  let price = product.priceInUSD

  if (product.enableVariants && product?.variants?.docs?.length) {
    price = product?.variants?.docs?.reduce((acc, variant) => {
      if (typeof variant === 'object' && variant?.priceInUSD && acc && variant?.priceInUSD > acc) {
        return variant.priceInUSD
      }
      return acc
    }, price)
  }

  const productJsonLd = {
    name: product.title,
    '@context': 'https://schema.org',
    '@type': 'Product',
    description: product.description,
    image: metaImage?.url,
    offers: {
      '@type': 'AggregateOffer',
      availability: hasStock ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
      price: price,
      priceCurrency: 'TND',
    },
  }

  const relatedProducts = await getRelatedProducts(product)

  return (
    <React.Fragment>
      <script
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(productJsonLd),
        }}
        type="application/ld+json"
      />
      <div className="container pt-8 pb-8">
        <Link
          className="mb-4 inline-flex min-h-6 items-center gap-1 text-sm text-muted transition-colors hover:text-primary-ink"
          href="/shop"
        >
          <ChevronLeftIcon className="h-4 w-4" />
          Tous les produits
        </Link>

        <div className="surface surface-pad flex flex-col gap-8 lg:flex-row lg:items-start lg:gap-10">
          <div className="w-full basis-full lg:basis-1/2">
            <Suspense
              fallback={
                <div className="relative mx-auto mb-6 aspect-square w-full max-w-[550px] overflow-hidden rounded-2xl bg-secondary/30" />
              }
            >
              {Boolean(gallery?.length) && <Gallery gallery={gallery} />}
            </Suspense>
          </div>

          <div className="basis-full lg:basis-1/2">
            <ProductDescription product={product} />
          </div>
        </div>
      </div>

      {/* Product Videos Section */}
      {product.videos && product.videos.length > 0 && (
        <div className="container scroll-mt-24" id="tutoriel">
          <ProductVideos videos={product.videos} productTitle={product.title} />
        </div>
      )}

      {product.layout?.length ? <RenderBlocks blocks={product.layout} /> : <></>}

      {relatedProducts.length ? (
        <div className="container">
          <RelatedProducts products={relatedProducts} />
        </div>
      ) : (
        <></>
      )}

      {/* Room for the phone-only sticky add-to-cart bar, so it never hides the footer. */}
      <div aria-hidden className="h-20 lg:hidden" />
    </React.Fragment>
  )
}

function RelatedProducts({ products }: { products: ProductCardProduct[] }) {
  if (!products.length) return null

  return (
    <section className="py-8">
      <h2 className="mb-4 font-serif text-2xl font-medium">Vous aimerez aussi</h2>
      <ul className="-mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:grid-cols-3 sm:gap-4 sm:overflow-visible sm:px-0 lg:grid-cols-4">
        {products.map((related) => (
          <li className="w-[44%] flex-none snap-start sm:w-auto" key={related.id}>
            <ProductCard
              imageSizes="(min-width: 1024px) 23vw, (min-width: 640px) 31vw, 44vw"
              product={related}
              variant="compact"
            />
          </li>
        ))}
      </ul>
    </section>
  )
}

/**
 * Products hand-picked in the admin first, then buyable products from the same
 * categories or brand, so a product page never ends in a dead end.
 */
async function getRelatedProducts(product: Product): Promise<ProductCardProduct[]> {
  const LIMIT = 8
  const payload = await getPayload({ config: configPromise })

  const picked = (product.relatedProducts ?? [])
    .map((related) => (typeof related === 'object' ? related.id : related))
    .filter((id): id is number => typeof id === 'number')

  const categoryIDs = (product.categories ?? [])
    .map((category) => (typeof category === 'object' && category ? category.id : category))
    .filter((id): id is number => typeof id === 'number')
  const brandID = typeof product.brand === 'object' && product.brand ? product.brand.id : product.brand

  const similar: Where[] = [
    ...(picked.length ? [{ id: { in: picked } }] : []),
    ...(categoryIDs.length ? [{ categories: { in: categoryIDs } }] : []),
    ...(brandID ? [{ brand: { equals: brandID } }] : []),
  ]
  if (!similar.length) return []

  const { docs } = await payload.find({
    collection: 'products',
    draft: false,
    overrideAccess: false,
    depth: 1,
    limit: 30,
    pagination: false,
    select: productCardSelect,
    where: {
      and: [
        { _status: { equals: 'published' } },
        { id: { not_equals: product.id } },
        { or: [{ inventory: { greater_than: 0 } }, { enableVariants: { equals: true } }] },
        { or: similar },
      ],
    },
  })

  const rank = (doc: ProductCardProduct) => (picked.includes(doc.id) ? 0 : 1)
  return (docs as ProductCardProduct[])
    .filter((doc) => doc.gallery?.length)
    .sort((a, b) => rank(a) - rank(b))
    .slice(0, LIMIT)
}

const queryProductBySlug = async ({ slug }: { slug: string }) => {
  const { isEnabled: draft } = await draftMode()

  const payload = await getPayload({ config: configPromise })

  const result = await payload.find({
    collection: 'products',
    depth: 3,
    draft,
    limit: 1,
    overrideAccess: draft,
    pagination: false,
    where: {
      and: [
        {
          slug: {
            equals: slug,
          },
        },
        ...(draft ? [] : [{ _status: { equals: 'published' } }]),
      ],
    },
    populate: {
      variants: {
        title: true,
        priceInUSD: true,
        inventory: true,
        options: true,
      },
    },
  })

  return result.docs?.[0] || null
}
