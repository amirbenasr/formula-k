import type { MetadataRoute } from 'next'

import { getServerSideURL } from '@/utilities/getURL'

export default function robots(): MetadataRoute.Robots {
  // Staging (dev.formula-k.tn) and every other preview deployment run on a copy
  // of the shop: keep them out of search results entirely.
  if (process.env.VERCEL_ENV === 'preview') {
    return { rules: [{ userAgent: '*', disallow: '/' }] }
  }

  const base = getServerSideURL().replace(/\/$/, '')

  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        // Private or transactional pages: nothing for a search engine there.
        disallow: ['/admin', '/api/', '/account', '/orders', '/checkout', '/glow'],
      },
    ],
    sitemap: `${base}/sitemap.xml`,
  }
}
