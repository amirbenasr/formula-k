import { adminOnly } from '@/access/adminOnly'
import type { CollectionConfig } from 'payload'

/**
 * People who asked to hear from Formula K: the footer newsletter today, and the
 * launch campaigns that collect a phone number. Written only by our own route
 * handlers (local API, server-side), so public create stays closed.
 */
export const Subscribers: CollectionConfig = {
  slug: 'subscribers',
  access: {
    create: adminOnly,
    delete: adminOnly,
    read: adminOnly,
    update: adminOnly,
  },
  admin: {
    defaultColumns: ['email', 'phone', 'source', 'createdAt'],
    description: 'Newsletter and campaign sign-ups. Export these for email or WhatsApp campaigns.',
    group: 'Marketing',
    useAsTitle: 'email',
  },
  fields: [
    {
      name: 'email',
      type: 'email',
      index: true,
      unique: true,
    },
    {
      name: 'phone',
      type: 'text',
      admin: { description: 'Tunisian mobile, 8 digits.' },
      index: true,
      unique: true,
    },
    {
      name: 'source',
      type: 'select',
      defaultValue: 'footer',
      options: [
        { label: 'Footer newsletter', value: 'footer' },
        { label: 'Campaign', value: 'campaign' },
      ],
      required: true,
    },
  ],
  timestamps: true,
}
