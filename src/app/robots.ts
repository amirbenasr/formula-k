import type { MetadataRoute } from 'next'

import { getServerSideURL } from '@/utilities/getURL'

export default function robots(): MetadataRoute.Robots {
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
