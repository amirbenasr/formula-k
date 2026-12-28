import { describe, expect, it } from 'vitest'

import { frenchSearchTerms, normalizeForSearch } from '../searchTerms'

describe('frenchSearchTerms', () => {
  it('lets French words find English product names', () => {
    expect(frenchSearchTerms('Biodance Bio Collagen Real Deep Mask (4 sheets)')).toContain('masque')
    expect(frenchSearchTerms('Dr. Althea 147 Barrier Cream')).toContain('creme')
    expect(frenchSearchTerms('Biore Speedy Micellar Cleansing Foam')).toContain('nettoyant')
    expect(frenchSearchTerms('Beauty of Joseon Relief Sun Aqua-fresh SPF50+')).toContain('solaire')
    expect(frenchSearchTerms('Care Plus Spot Cover Patch Calming 96ct')).toContain('acne')
    expect(frenchSearchTerms('MONY My Gyeol-Fit Tint Brow - Gray Brown')).toContain('sourcils')
  })

  it('does not tag unrelated products', () => {
    expect(frenchSearchTerms("d'Alba Vital Spray Serum")).not.toContain('taches')
    expect(frenchSearchTerms('Biore Speedy Micellar Cleansing Foam')).not.toContain('solaire')
    expect(frenchSearchTerms('Anua Heartleaf 70 Daily Lotion')).not.toContain('masque')
  })

  it('is accent-insensitive', () => {
    expect(normalizeForSearch('Crème Sérum')).toBe('creme serum')
  })
})
