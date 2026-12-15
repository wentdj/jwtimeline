export type ResearchStatus = 'draft' | 'reviewed' | 'approved'

export type ResearchClaim = {
  id: string
  subject: string
  predicate: string
  valueType: 'text' | 'number' | 'boolean' | 'date' | 'entity-reference' | 'structured'
  value: unknown
  certainty: 'established' | 'approximate' | 'uncertain' | 'undetermined'
  evidenceType: string
  researchStatus: ResearchStatus
  note?: string
  sources: { sourceId: string; locator: Record<string, string | number> }[]
  approval?: { reviewer: string; date: string; rationale?: string }
}

export type ResearchRecord = {
  schemaVersion: '1.0.0'
  kind: string
  id: string
  researchStatus: ResearchStatus
  claims: ResearchClaim[]
  data: Record<string, unknown>
}

export type PublicRecord = ResearchRecord & { approvedClaims: ResearchClaim[] }

export type CatalogResult = {
  records: PublicRecord[]
  invalidCount: number
}

const dataModules = import.meta.glob<unknown>(
  '../../data/{artwork,books,empires,events,media,nations,people,periods,places,polities,prophecies,relationships,rulers,sequences,sources}/**/*.json',
)

function isStatus(value: unknown): value is ResearchStatus {
  return value === 'draft' || value === 'reviewed' || value === 'approved'
}

function isApproval(value: unknown): boolean {
  if (!value || typeof value !== 'object') return false
  const approval = value as Record<string, unknown>
  return typeof approval.reviewer === 'string' && typeof approval.date === 'string'
}

function isClaim(value: unknown): value is ResearchClaim {
  if (!value || typeof value !== 'object') return false
  const claim = value as Record<string, unknown>
  const valid = (
    typeof claim.id === 'string' &&
    typeof claim.subject === 'string' &&
    typeof claim.predicate === 'string' &&
    ['text', 'number', 'boolean', 'date', 'entity-reference', 'structured'].includes(String(claim.valueType)) &&
    'value' in claim &&
    ['established', 'approximate', 'uncertain', 'undetermined'].includes(String(claim.certainty)) &&
    ['biblical-statement', 'biblical-calculation', 'jw-explanation', 'external-historical-evidence', 'editorial-inference'].includes(String(claim.evidenceType)) &&
    isStatus(claim.researchStatus) &&
    Array.isArray(claim.sources) && claim.sources.length > 0 &&
    claim.sources.every((source) => !!source && typeof source === 'object' &&
      typeof (source as Record<string, unknown>).sourceId === 'string' &&
      !!(source as Record<string, unknown>).locator && typeof (source as Record<string, unknown>).locator === 'object')
  )
  if (!valid) return false
  return claim.researchStatus !== 'approved' || isApproval(claim.approval)
}

function isRecord(value: unknown): value is ResearchRecord {
  if (!value || typeof value !== 'object') return false
  const record = value as Record<string, unknown>
  const valid = (
    record.schemaVersion === '1.0.0' &&
    ['person', 'relationship', 'event', 'book', 'place', 'period', 'nation', 'empire', 'ruler', 'polity', 'prophecy', 'source', 'sequence', 'artwork', 'media'].includes(String(record.kind)) &&
    typeof record.id === 'string' &&
    isStatus(record.researchStatus) &&
    Array.isArray(record.claims) &&
    record.claims.every(isClaim) &&
    !!record.data &&
    typeof record.data === 'object' &&
    !Array.isArray(record.data)
  )
  if (!valid) return false
  return record.researchStatus !== 'approved' || isApproval(record.approval)
}

export async function loadPublicCatalog(): Promise<CatalogResult> {
  let invalidCount = 0
  const rawRecords: ResearchRecord[] = []

  for (const [path, loadModule] of Object.entries(dataModules)) {
    try {
      const module = await loadModule()
      const values = Array.isArray(module) ? module : [module]

      for (const value of values) {
        if (!isRecord(value)) {
          invalidCount += 1
          continue
        }

        rawRecords.push(value)
      }
    } catch (error) {
      console.error(`Could not load research file ${path}`, error)
      invalidCount += 1
    }
  }

  const idCounts = new Map<string, number>()
  for (const record of rawRecords) idCounts.set(record.id, (idCounts.get(record.id) ?? 0) + 1)
  for (const record of rawRecords) if (idCounts.get(record.id) !== 1) invalidCount += 1
  const sourceIds = new Set(rawRecords.filter((record) => record.kind === 'source').map((record) => record.id))
  const records: PublicRecord[] = []

  for (const record of rawRecords) {
    if (idCounts.get(record.id) !== 1 || record.researchStatus !== 'approved') continue
    const approvedClaims = record.claims.filter((claim) =>
      claim.researchStatus === 'approved' &&
      Array.isArray((claim as unknown as { sources?: unknown }).sources) &&
      (claim as unknown as { sources: { sourceId: string }[] }).sources.every((source) => sourceIds.has(source.sourceId)),
    )
    if (approvedClaims.length) records.push({ ...record, approvedClaims })
  }

  return { records, invalidCount }
}

export function displayValue(value: unknown, valueType: ResearchClaim['valueType']): string | null {
  if (valueType === 'text' && typeof value === 'string') return value
  if (valueType === 'number' && typeof value === 'number') return String(value)
  if (valueType === 'boolean' && typeof value === 'boolean') return value ? 'Yes' : 'No'
  if (valueType !== 'date' || !value || typeof value !== 'object') return null

  const date = value as Record<string, unknown>
  if (date.kind === 'unknown') return 'Date not established'
  if (date.kind === 'relative') return 'Relative sequence'
  if (date.kind === 'regnal') return 'Regnal chronology'
  if (typeof date.year === 'number' && date.year !== 0) {
    const year = date.year < 0 ? `${Math.abs(date.year)} BCE` : `${date.year} CE`
    if (date.kind === 'approximate') return `About ${year}`
    return year
  }
  if (date.kind === 'range') return 'Date range'
  return null
}

export function titleFor(record: PublicRecord): string {
  for (const predicate of ['title', 'name']) {
    const match = record.approvedClaims.find((claim) => claim.predicate === predicate)
    const value = match && displayValue(match.value, match.valueType)
    if (value) return value
  }

  const description = record.approvedClaims.find((claim) => claim.predicate === 'description')
  const summary = description && displayValue(description.value, description.valueType)
  if (summary) return summary.length > 90 ? `${summary.slice(0, 87).trimEnd()}…` : summary
  return 'Approved research record'
}

export function summaryFor(record: PublicRecord): string | null {
  const claim = record.approvedClaims.find(
    (item) => item.predicate === 'description' && item.valueType === 'text',
  )
  const summary = claim && displayValue(claim.value, claim.valueType)
  return summary && summary !== titleFor(record) ? summary : null
}
