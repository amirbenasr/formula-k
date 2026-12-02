import { describe, expect, it } from 'vitest'

import {
  computeDiscount,
  generateCode,
  normalizeCode,
  normalizeTunisianPhone,
  pickPrize,
  windowState,
} from '../tagAndGlow'

describe('pickPrize', () => {
  it('follows the 70 / 20 / 10 odds while nothing is capped', () => {
    expect(pickPrize({}, 0)).toBe('pct10')
    expect(pickPrize({}, 0.69)).toBe('pct10')
    expect(pickPrize({}, 0.7)).toBe('freeMask')
    expect(pickPrize({}, 0.89)).toBe('freeMask')
    expect(pickPrize({}, 0.9)).toBe('pct20')
    expect(pickPrize({}, 0.9999)).toBe('pct20')
  })

  it('never issues a capped prize past its cap', () => {
    for (let r = 0; r < 1; r += 0.01) {
      expect(pickPrize({ pct20: 15 }, r)).not.toBe('pct20')
      expect(pickPrize({ freeMask: 25 }, r)).not.toBe('freeMask')
    }
  })

  it('falls back to -10% once both scarce prizes are gone', () => {
    expect(pickPrize({ freeMask: 25, pct20: 15 }, 0.95)).toBe('pct10')
  })
})

describe('normalizeTunisianPhone', () => {
  it.each([
    ['22 123 456', '22123456'],
    ['+216 98 765 432', '98765432'],
    ['0021655111222', '55111222'],
    ['216 41 000 000', '41000000'],
  ])('accepts %s', (input, expected) => {
    expect(normalizeTunisianPhone(input)).toBe(expected)
  })

  it.each(['71 123 456', '1234567', '221234567', '', null, 22123456])('rejects %s', (input) => {
    expect(normalizeTunisianPhone(input)).toBeNull()
  })
})

describe('codes', () => {
  it('generates GLOW- plus six unambiguous characters', () => {
    const code = generateCode(() => 0)
    expect(code).toBe('GLOW-AAAAAA')
    expect(normalizeCode(code)).toBe(code)
  })

  it('normalises what a customer types', () => {
    expect(normalizeCode('  glow-ab12cd ')).toBe('GLOW-AB12CD')
    expect(normalizeCode('GLOW-ABC')).toBeNull()
  })
})

describe('computeDiscount', () => {
  it('takes the percentage off, to the millime', () => {
    expect(computeDiscount('pct10', 59)).toBe(5.9)
    expect(computeDiscount('pct20', 89.9)).toBe(17.98)
  })

  it('gives no money off for the free mask', () => {
    expect(computeDiscount('freeMask', 120)).toBe(0)
  })

  it('is zero on an empty or invalid subtotal', () => {
    expect(computeDiscount('pct20', 0)).toBe(0)
    expect(computeDiscount('pct20', Number.NaN)).toBe(0)
  })
})

describe('windowState', () => {
  const opens = new Date('2026-12-15T00:00:00+01:00')
  const closes = new Date('2026-12-31T23:59:59+01:00')

  it('is before, open, then after', () => {
    expect(windowState(new Date('2026-12-14T23:59:59+01:00'), opens, closes)).toBe('before')
    expect(windowState(new Date('2026-12-15T00:00:00+01:00'), opens, closes)).toBe('open')
    expect(windowState(new Date('2027-01-01T00:00:00+01:00'), opens, closes)).toBe('after')
  })
})
