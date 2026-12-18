/**
 * Pure helpers of the connection's "Additional attributes" (profile
 * extraAttributes): attribute names requested next to `*` and `+` whenever
 * an entry is opened. Mirrors ldap.ValidAttributeDescription /
 * NormalizeExtraAttributes in Go. No React, no stores (tests/extraattrs.test.ts).
 */

/** Same cap as ldap.MaxExtraAttributes. */
export const MAX_EXTRA_ATTRIBUTES = 100

const NAME = /^[A-Za-z][A-Za-z0-9-]*$/
const OID = /^[0-9]+(\.[0-9]+)*$/
const OPTION = /^[A-Za-z0-9-]+$/

/** An attribute description: a name or numeric OID, optionally with ;options. "*", "+" and "1.1" are not. */
export function isValidAttributeDescription(s: string): boolean {
  if (!s || s.length > 128 || s === '1.1') return false
  const [base, ...opts] = s.split(';')
  if (!NAME.test(base) && !OID.test(base)) return false
  return opts.every((o) => OPTION.test(o))
}

/** Trimmed, valid, de-duplicated (case-insensitive) names in the order given, at most MAX_EXTRA_ATTRIBUTES. */
export function normalizeExtraAttributes(list: readonly string[] | undefined | null): string[] {
  const out: string[] = []
  const seen = new Set<string>()
  for (const raw of list ?? []) {
    const a = raw.trim()
    const key = a.toLowerCase()
    if (!isValidAttributeDescription(a) || seen.has(key)) continue
    seen.add(key)
    out.push(a)
    if (out.length === MAX_EXTRA_ATTRIBUTES) break
  }
  return out
}

/** Splits typed text at commas and whitespace; returns the valid names and the rejected pieces. */
export function parseAttributeNames(text: string): { names: string[]; invalid: string[] } {
  const pieces = text.split(/[\s,]+/).filter(Boolean)
  const names: string[] = []
  const invalid: string[] = []
  for (const p of pieces) (isValidAttributeDescription(p) ? names : invalid).push(p)
  return { names, invalid }
}

/** `list` plus the new names (those already in it, case-insensitive, are skipped). */
export function addExtraAttributes(list: readonly string[] | undefined, add: readonly string[]): string[] {
  return normalizeExtraAttributes([...(list ?? []), ...add])
}

/** One row of the attribute picker. */
export interface AttributeSuggestion {
  name: string
  /** The schema's USAGE is not userApplications (returned for "+" or only when named). */
  operational: boolean
  /** Not a schema attribute: the typed text offered as "Add …". */
  custom?: boolean
}

interface SchemaAttributeLike {
  name: string
  usage?: string
}

/**
 * Picker rows for the typed text `query`: schema attribute types that contain
 * it (exact match first, then prefix, then the rest; operational ones before
 * user attributes, then alphabetical), without the ones already selected, at
 * most `limit`. A name that is not in the schema is offered last as a custom
 * row when it is a valid attribute description, so names a server accepts but
 * its schema does not list can still be added.
 */
export function suggestAttributes(
  attrs: readonly SchemaAttributeLike[],
  query: string,
  selected: readonly string[],
  limit = 50,
): AttributeSuggestion[] {
  const q = query.trim().toLowerCase()
  const have = new Set(selected.map((a) => a.toLowerCase()))
  const rank = (n: string) => (n === q ? 0 : n.startsWith(q) ? 1 : 2)
  const rows: { s: AttributeSuggestion; r: number }[] = []
  let exact = false
  for (const a of attrs) {
    const lower = a.name.toLowerCase()
    if (!a.name || (q && !lower.includes(q))) continue
    if (lower === q) exact = true
    if (have.has(lower)) continue
    const operational = !!a.usage && a.usage.toLowerCase() !== 'userapplications'
    rows.push({ s: { name: a.name, operational }, r: q ? rank(lower) : 0 })
  }
  rows.sort((x, y) => x.r - y.r || Number(y.s.operational) - Number(x.s.operational) || x.s.name.localeCompare(y.s.name, undefined, { sensitivity: 'base' }))
  const out = rows.slice(0, limit).map((x) => x.s)
  const typed = query.trim()
  if (typed && !exact && !have.has(q) && isValidAttributeDescription(typed)) out.push({ name: typed, operational: false, custom: true })
  return out
}
