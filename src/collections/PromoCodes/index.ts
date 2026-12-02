import { adminOnly } from '@/access/adminOnly'
import { PRIZES } from '@/lib/promo/tagAndGlow'
import type { CollectionConfig } from 'payload'

/**
 * One-use promo codes, each tied to a phone number. Issued by /api/glow/claim
 * (the Tag & Glow scratch card) and redeemed by the cash-on-delivery checkout.
 * Only our route handlers write here; the admin can read, void or hand-issue.
 */
export const PromoCodes: CollectionConfig = {
  slug: 'promo-codes',
  access: {
    create: adminOnly,
    delete: adminOnly,
    read: adminOnly,
    update: adminOnly,
  },
  admin: {
    defaultColumns: ['code', 'prize', 'phone', 'instagram', 'status', 'createdAt'],
    description:
      'Codes won on the Tag & Glow scratch card. A code only works with the phone number it was issued to.',
    group: 'Marketing',
    useAsTitle: 'code',
  },
  /** One code per phone per campaign: a second scratch returns the first code. */
  indexes: [{ fields: ['phone', 'campaign'], unique: true }],
  fields: [
    { name: 'code', type: 'text', index: true, required: true, unique: true },
    {
      name: 'prize',
      type: 'select',
      index: true,
      options: Object.entries(PRIZES).map(([value, prize]) => ({ label: prize.label, value })),
      required: true,
    },
    {
      name: 'phone',
      type: 'text',
      admin: { description: '8 digits, Tunisian mobile.' },
      required: true,
    },
    {
      name: 'instagram',
      type: 'text',
      admin: { description: 'Handle they gave when scratching, to cross-check the post comments.' },
    },
    { name: 'campaign', type: 'text', defaultValue: 'tag-and-glow', index: true, required: true },
    {
      name: 'status',
      type: 'select',
      defaultValue: 'issued',
      index: true,
      options: [
        { label: 'Issued', value: 'issued' },
        { label: 'Redeemed', value: 'redeemed' },
        { label: 'Void', value: 'void' },
      ],
      required: true,
    },
    { name: 'validFrom', type: 'date', required: true },
    { name: 'validUntil', type: 'date', required: true },
    { name: 'order', type: 'relationship', admin: { readOnly: true }, relationTo: 'orders' },
    { name: 'redeemedAt', type: 'date', admin: { readOnly: true } },
  ],
  timestamps: true,
}
