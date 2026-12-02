import type { MetadataRoute } from 'next'

import config from '@payload-config'
import { getPayload } from 'payload'

import { getServerSideURL } from '@/utilities/getURL'

/** Regenerated at most hourly: new products reach Google without a redeploy. */
export const revalidate = 3600

type Entry = MetadataRoute.Sitemap[number]

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = getServerSideURL().replace(/\/$/, '')
  const payload = await getPayload({ config })

  const [products, brands, pages] = await Promise.all([
    payload.find({
      collection: 'products',
      draft: false,
      limit: 1000,
      overrideAccess: false,
      pagination: false,
      select: { slug: true, updatedAt: true },
      where: { _status: { equals: 'published' } },
    }),
    payload.find({
      collection: 'brands',
      limit: 200,
      overrideAccess: false,
      pagination: false,
      select: { slug: true, updatedAt: true },
    }),
    payload.find({
      collection: 'pages',
      draft: false,
      limit: 200,
      overrideAccess: false,
      pagination: false,
      select: { slug: true, updatedAt: true },
      where: { _status: { equals: 'published' } },
    }),
  ])

  const staticRoutes: Entry[] = ['', '/shop', '/brands', '/rewards'].map((path) => ({
    url: `${base}${path}`,
    changeFrequency: 'daily',
    priority: path === '' ? 1 : 0.8,
  }))

  const toEntries = (
    docs: { slug?: string | null; updatedAt?: string | null }[],
    prefix: string,
    priority: number,
  ): Entry[] =>
    docs
      .filter((doc) => doc.slug && doc.slug !== 'home')
      .map((doc) => ({
        url: `${base}${prefix}/${doc.slug}`,
        lastModified: doc.updatedAt ?? undefined,
        priority,
      }))

  return [
    ...staticRoutes,
    ...toEntries(products.docs, '/products', 0.7),
    ...toEntries(brands.docs, '/brands', 0.6),
    ...toEntries(pages.docs, '', 0.5),
  ]
}
