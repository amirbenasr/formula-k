/**
 * Pure text helpers for the storefront search (no Payload imports, so they can be
 * unit-tested on their own).
 */

export function normalizeForSearch(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
}

/**
 * French words for the English terms in product names, so « masque », « crème »
 * or « nettoyant » find products whose names are in English. Only describes what
 * the product *is* (its name says so); skin claims belong in `searchKeywords`.
 */
const FRENCH_SEARCH_TERMS: [RegExp, string][] = [
  [/\bmask|sheet\b/, 'masque masques tissu'],
  [/\bcream\b/, 'creme hydratant'],
  [/\bserum|ampoule|essence|booster|shot\b/, 'serum'],
  [/\bfoam|cleans/, 'nettoyant mousse demaquillant visage'],
  [/\bpads?\b/, 'disques cotons exfoliant tonique'],
  [/\btoner\b/, 'tonique lotion'],
  [/\blotion\b/, 'lotion hydratant'],
  [/\bmist|spray\b/, 'brume spray'],
  [/\bsun|spf\b/, 'solaire ecran protection'],
  [/\bbrow\b/, 'sourcils maquillage'],
  [/\blip\b/, 'levres baume'],
  [/\bpatch|spot cover|pimple\b/, 'patch bouton boutons acne'],
  [/\bnose|pore\b/, 'pores points noirs nez'],
  [/dark spot|vitamin c|\bvita c\b/, 'taches eclat vitamine'],
  [/\bhyaluronic\b/, 'acide hyaluronique hydratation'],
  [/\bcollagen\b/, 'collagene'],
  [/\bsleeping\b/, 'nuit'],
]

export function frenchSearchTerms(text: string): string {
  const normalized = normalizeForSearch(text)
  return FRENCH_SEARCH_TERMS.filter(([pattern]) => pattern.test(normalized))
    .map(([, terms]) => terms)
    .join(' ')
}

