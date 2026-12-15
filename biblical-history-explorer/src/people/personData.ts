import type { PublicRecord, ResearchClaim } from '../data/catalog'

export function approvedClaim(record: PublicRecord, ...predicates: string[]): ResearchClaim | undefined {
  return record.approvedClaims.find((claim) => predicates.includes(claim.predicate) && claim.researchStatus === 'approved')
}

function stringValues(value: unknown): string[] {
  if (typeof value === 'string' && value.trim()) return [value.trim()]
  if (Array.isArray(value)) return value.flatMap((item) => typeof item === 'string' && item.trim() ? [item.trim()] : [])
  return []
}

export function approvedTextValues(record: PublicRecord, predicates: string[]): string[] {
  return record.approvedClaims.flatMap((claim) => predicates.includes(claim.predicate) && ['text', 'structured'].includes(claim.valueType) ? stringValues(claim.value) : [])
}

export function personName(record: PublicRecord): string {
  const primary = approvedClaim(record, 'name', 'title')
  if (primary?.valueType === 'text' && typeof primary.value === 'string' && primary.value.trim()) return primary.value.trim()
  const alternatives = approvedTextValues(record, ['alternative-name', 'alternate-name', 'alias', 'also-known-as', 'alternative-names', 'aliases'])
  return alternatives[0] ?? 'Approved individual'
}

export function alternativeNames(record: PublicRecord): string[] {
  const primary = personName(record).toLocaleLowerCase()
  return [...new Set(approvedTextValues(record, ['alternative-name', 'alternate-name', 'alias', 'also-known-as', 'alternative-names', 'aliases'])
    .filter((value) => value.toLocaleLowerCase() !== primary))]
}

export function approvedRecordTitle(record: PublicRecord): string {
  const title = approvedClaim(record, 'title', 'name', 'book-title')
  if (title?.valueType === 'text' && typeof title.value === 'string' && title.value.trim()) return title.value.trim()
  const description = approvedClaim(record, 'description')
  if (description?.valueType === 'text' && typeof description.value === 'string' && description.value.trim()) return description.value.trim().slice(0, 90)
  return `Approved ${record.kind} record`
}

export function approvedEntityIds(record: PublicRecord, predicates: string[]): string[] {
  return record.approvedClaims.flatMap((claim) => {
    if (!predicates.includes(claim.predicate) || claim.valueType !== 'entity-reference' || !claim.value || typeof claim.value !== 'object') return []
    const id = (claim.value as { entityId?: unknown }).entityId
    return typeof id === 'string' ? [id] : []
  })
}

function pointLabel(value: Record<string, unknown>): string {
  const year = value.year
  if (typeof year !== 'number' || !Number.isInteger(year) || year === 0) return 'Date not established'
  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
  const era = `${Math.abs(year).toLocaleString('en-US')} ${year < 0 ? 'BCE' : 'CE'}`
  const month = typeof value.month === 'number' && value.month >= 1 && value.month <= 12 ? monthNames[value.month - 1] : undefined
  const day = typeof value.day === 'number' ? value.day : undefined
  const calendar = typeof value.calendarSystem === 'string' ? ` (${value.calendarSystem})` : ''
  return `${day ? `${day} ` : ''}${month ? `${month} ` : ''}${era}${calendar}`
}

export function approvedDateLabel(value: unknown): string | null {
  if (!value || typeof value !== 'object') return null
  const date = value as Record<string, unknown>
  if (date.kind === 'unknown') return 'Date not established'
  if (date.kind === 'relative') return 'Relative sequence'
  if (date.kind === 'regnal') return typeof date.originalExpression === 'string' ? date.originalExpression : 'Regnal chronology'
  if (date.kind === 'range' && date.start && typeof date.start === 'object' && date.end && typeof date.end === 'object') {
    const normalized = `${pointLabel(date.start as Record<string, unknown>)} – ${pointLabel(date.end as Record<string, unknown>)}`
    return typeof date.originalExpression === 'string' ? `${normalized} · ${date.originalExpression}` : normalized
  }
  if (date.kind === 'exact' || date.kind === 'approximate') {
    const basis = date.kind === 'approximate'
      ? date.basis === 'before' ? 'Before ' : date.basis === 'after' ? 'After ' : 'About '
      : ''
    const normalized = `${basis}${pointLabel(date)}${typeof date.originalCalendarSystem === 'string' ? ` · originally ${date.originalCalendarSystem}` : ''}`
    return typeof date.originalExpression === 'string' ? `${normalized} · ${date.originalExpression}` : normalized
  }
  return null
}

export function claimValueLabel(claim: ResearchClaim, records: PublicRecord[]): string | null {
  if (claim.valueType === 'date') return approvedDateLabel(claim.value)
  if (claim.valueType === 'text' && typeof claim.value === 'string') return claim.value
  if (claim.valueType === 'number' && typeof claim.value === 'number') return String(claim.value)
  if (claim.valueType === 'boolean' && typeof claim.value === 'boolean') return claim.value ? 'Yes' : 'No'
  if (claim.valueType === 'entity-reference' && claim.value && typeof claim.value === 'object') {
    const id = (claim.value as { entityId?: unknown }).entityId
    const linked = typeof id === 'string' ? records.find((record) => record.id === id) : undefined
    return linked ? approvedRecordTitle(linked) : null
  }
  if (claim.valueType === 'structured' && claim.predicate === 'lifespan' && claim.value && typeof claim.value === 'object') {
    const years = (claim.value as { years?: unknown }).years
    return typeof years === 'number' ? `${years.toLocaleString('en-US')} years` : null
  }
  return null
}

export function locatorLabel(locator: Record<string, string | number>): string {
  if (typeof locator.text === 'string') return locator.text
  if (typeof locator.book === 'string') return `${locator.book} ${locator.chapter ?? ''}:${locator.verseStart ?? ''}${locator.verseEnd ? `–${locator.verseEnd}` : ''}`
  if (typeof locator.articleTitle === 'string') return `${locator.articleTitle}${locator.paragraph ? `, paragraph ${locator.paragraph}` : ''}`
  if (typeof locator.publicationTitle === 'string') return `${locator.publicationTitle}${locator.section ? `, ${locator.section}` : ''}${locator.page ? `, page ${locator.page}` : ''}`
  if (typeof locator.timestamp === 'string') return locator.timestamp
  return 'Source locator recorded'
}
