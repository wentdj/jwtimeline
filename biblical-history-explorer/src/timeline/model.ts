import { dateInterval, type DateInterval, type TimelineDate } from './chronology'
import type { PublicRecord, ResearchClaim } from '../data/catalog'
import { publicRecordsOnly } from './chronology'

export type TrackId = 'biblical-events' | 'people' | 'books' | 'periods' | 'world-history' | 'jw-history' | 'prophecy' | 'relative' | 'undated'

export type TimelineTrack = {
  id: TrackId
  title: string
  description: string
  items: TimelineItem[]
}

export type TimelineItem = {
  record: PublicRecord
  title: string
  trackId: TrackId
  date?: TimelineDate
  interval: DateInterval | null
  endDate?: TimelineDate
  endInterval?: DateInterval | null
  startUnknown?: boolean
  endUnknown?: boolean
  startMissing?: boolean
  endMissing?: boolean
  dateMissing?: boolean
  lifeStartKind?: string
}

export type RelativeSequence = {
  record: PublicRecord
  title: string
  orderedItems: TimelineItem[]
  unplacedItems: TimelineItem[]
}

export type TimelineModel = { tracks: TimelineTrack[]; relativeSequences: RelativeSequence[]; hasCalendarDates: boolean }

const trackDefinitions: Omit<TimelineTrack, 'items'>[] = [
  { id: 'biblical-events', title: 'Biblical events', description: 'Events placed by approved calendar dates.' },
  { id: 'people', title: 'People & lifespans', description: 'Life spans use only approved life-start, birth and death claims.' },
  { id: 'books', title: 'Bible books', description: 'Writing periods, separate from the historical events described.' },
  { id: 'periods', title: 'Historical periods', description: 'Broad periods can expand to show linked research.' },
  { id: 'world-history', title: 'World history', description: 'Historical records explicitly classified for this track.' },
  { id: 'jw-history', title: "Jehovah's Witness history", description: 'Historical records explicitly classified for this track.' },
  { id: 'prophecy', title: 'Prophecy', description: 'Approved dated prophecy records; undated sequences remain separate.' },
  { id: 'undated', title: 'Unplaced in calendar time', description: 'Explicitly unknown dates and records without an approved date claim; neither is assigned a calendar position.' },
]

function claim(record: PublicRecord, ...predicates: string[]): ResearchClaim | undefined {
  return record.approvedClaims.find((candidate) => predicates.includes(candidate.predicate))
}

function dateClaim(record: PublicRecord, ...predicates: string[]): { claim: ResearchClaim; value: TimelineDate } | undefined {
  const found = claim(record, ...predicates)
  if (!found || found.valueType !== 'date' || !found.value || typeof found.value !== 'object') return undefined
  return { claim: found, value: found.value as TimelineDate }
}

function itemTitle(record: PublicRecord): string {
  const title = claim(record, 'title', 'name')
  if (title?.valueType === 'text' && typeof title.value === 'string') return title.value
  const description = claim(record, 'description')
  if (description?.valueType === 'text' && typeof description.value === 'string') return description.value.slice(0, 90)
  return `Approved ${record.kind} record`
}

function eventTrack(record: PublicRecord): TrackId {
  const category = claim(record, 'timeline-track')
  if (category?.valueType === 'text' && category.value === 'world-history') return 'world-history'
  if (category?.valueType === 'text' && category.value === 'jw-history') return 'jw-history'
  return 'biblical-events'
}

function createItem(record: PublicRecord, trackId: TrackId, dateRecord?: { claim: ResearchClaim; value: TimelineDate }): TimelineItem {
  const date = dateRecord?.value
  const interval = date ? dateInterval(date) : null
  return {
    record,
    title: itemTitle(record),
    trackId,
    date,
    interval: interval && dateRecord?.claim.certainty !== 'established' ? { ...interval, approximate: true } : interval,
  }
}

function sequenceTitle(record: PublicRecord): string {
  const title = claim(record, 'title', 'name', 'sequence-title')
  return title?.valueType === 'text' && typeof title.value === 'string' ? title.value : `Relative sequence ${record.id}`
}

function orderSequence(sequence: PublicRecord, itemsById: Map<string, TimelineItem>): { orderedItems: TimelineItem[]; unplacedItems: TimelineItem[] } {
  const data = sequence.data as { edges?: { beforeId: string; afterId: string; claimId: string }[] }
  const approvedClaimIds = new Set(sequence.approvedClaims.map((item) => item.id))
  const edges = (data.edges ?? []).filter((edge) => approvedClaimIds.has(edge.claimId) && itemsById.has(edge.beforeId) && itemsById.has(edge.afterId))
  const sequenceItems = [...itemsById.values()].filter((item) => item.date?.kind === 'relative' && item.date.sequenceId === sequence.id)
  const nodes = new Set(edges.flatMap((edge) => [edge.beforeId, edge.afterId]))
  const incoming = new Map([...nodes].map((id) => [id, 0]))
  const outgoing = new Map<string, string[]>()
  for (const edge of edges) {
    outgoing.set(edge.beforeId, [...(outgoing.get(edge.beforeId) ?? []), edge.afterId])
    incoming.set(edge.afterId, (incoming.get(edge.afterId) ?? 0) + 1)
  }
  const queue = [...nodes].filter((id) => incoming.get(id) === 0).sort()
  const ordered: string[] = []
  while (queue.length) {
    const id = queue.shift()!
    ordered.push(id)
    for (const next of outgoing.get(id) ?? []) {
      incoming.set(next, (incoming.get(next) ?? 0) - 1)
      if (incoming.get(next) === 0) queue.push(next)
    }
    queue.sort()
  }
  const orderedIds = new Set(ordered)
  const orderedItems = ordered.map((id) => itemsById.get(id)!)
  const unplacedIds = new Set([...nodes].filter((id) => !orderedIds.has(id)))
  for (const item of sequenceItems) if (!orderedIds.has(item.record.id)) unplacedIds.add(item.record.id)
  return {
    orderedItems,
    unplacedItems: [...unplacedIds].map((id) => itemsById.get(id)!),
  }
}

export function buildTimelineModel(inputRecords: PublicRecord[]): TimelineModel {
  const records = publicRecordsOnly(inputRecords)
  const byId = new Map(records.map((record) => [record.id, record]))
  const tracks = trackDefinitions.map((track) => ({ ...track, items: [] as TimelineItem[] }))
  const trackMap = new Map(tracks.map((track) => [track.id, track]))
  const allItems = new Map<string, TimelineItem>()

  for (const record of records) {
    let trackId: TrackId | undefined
    let foundDate: { claim: ResearchClaim; value: TimelineDate } | undefined
    let endDate: { claim: ResearchClaim; value: TimelineDate } | undefined

    if (record.kind === 'event') {
      foundDate = dateClaim(record, 'event-date', 'date', 'start-date')
      trackId = foundDate?.value.kind === 'relative' ? 'relative' : eventTrack(record)
    } else if (record.kind === 'person') {
      const birth = dateClaim(record, 'birth-date', 'life-start-date')
      const death = dateClaim(record, 'death-date')
      const startClaim = claim(record, 'life-start')
      const startEventId = startClaim?.valueType === 'entity-reference' && startClaim.value && typeof startClaim.value === 'object'
        ? (startClaim.value as { entityId?: string }).entityId
        : undefined
      const startEvent = startEventId ? byId.get(startEventId) : undefined
      const startEventDate = startEvent ? dateClaim(startEvent, 'event-date', 'date') : undefined
      const lifeStartData = (record.data as { lifeStart?: { kind?: string; eventId?: string } }).lifeStart
      const lifeStartKind = startClaim && startEventId && lifeStartData?.eventId === startEventId ? lifeStartData.kind : undefined
      foundDate = lifeStartKind === 'creation' || lifeStartKind === 'other' ? startEventDate : birth ?? startEventDate
      endDate = death
      const personItem = createItem(record, 'people', foundDate)
      personItem.endDate = death?.value
      const deathInterval = death ? dateInterval(death.value) : null
      personItem.endInterval = deathInterval && death?.claim.certainty !== 'established' ? { ...deathInterval, approximate: true } : deathInterval
      personItem.startUnknown = foundDate?.value.kind === 'unknown'
      personItem.endUnknown = death?.value.kind === 'unknown'
      personItem.startMissing = !foundDate
      personItem.endMissing = !death
      personItem.dateMissing = !foundDate && !death
      personItem.lifeStartKind = lifeStartKind
      allItems.set(record.id, personItem)
      if (foundDate?.value.kind === 'relative') {
        // A relative life start belongs only to its undated sequence, even if a separate endpoint has a calendar date.
      } else if ((!foundDate || foundDate.value.kind === 'unknown') && (!death || death.value.kind === 'unknown')) {
        if (foundDate?.value.kind === 'unknown' || death?.value.kind === 'unknown' || (!foundDate && !death)) trackMap.get('undated')?.items.push(personItem)
      } else trackMap.get('people')?.items.push(personItem)
      continue
    } else if (record.kind === 'book') {
      foundDate = dateClaim(record, 'writing-date', 'writing-period')
      trackId = 'books'
    } else if (record.kind === 'period') {
      foundDate = dateClaim(record, 'start-date', 'period-start', 'date')
      endDate = dateClaim(record, 'end-date', 'period-end')
      trackId = 'periods'
    } else if (record.kind === 'prophecy') {
      foundDate = dateClaim(record, 'event-date', 'date')
      trackId = foundDate?.value.kind === 'relative' ? 'relative' : 'prophecy'
    } else if (['nation', 'empire', 'ruler', 'polity'].includes(record.kind)) {
      foundDate = dateClaim(record, 'start-date', 'date')
      endDate = dateClaim(record, 'end-date')
      trackId = eventTrack(record)
    }

    if (!trackId) continue
    const item = createItem(record, trackId, foundDate)
    item.endDate = endDate?.value
    item.dateMissing = !foundDate
    const endInterval = endDate ? dateInterval(endDate.value) : null
    item.endInterval = endInterval && endDate?.claim.certainty !== 'established' ? { ...endInterval, approximate: true } : endInterval
    allItems.set(record.id, item)
    if (trackId !== 'relative') {
      if (foundDate?.value.kind === 'unknown' || (!foundDate && !endDate)) trackMap.get('undated')?.items.push(item)
      else trackMap.get(trackId)?.items.push(item)
    }
  }

  const relativeSequences = records.filter((record) => record.kind === 'sequence').map((record) => ({
    record,
    title: sequenceTitle(record),
    ...orderSequence(record, allItems),
  }))
  const hasCalendarDates = tracks.some((track) => track.items.some((item) => item.interval !== null))
  return { tracks, relativeSequences, hasCalendarDates }
}

export function periodChildren(period: TimelineItem, items: TimelineItem[]): TimelineItem[] {
  return items.filter((item) => item.record.approvedClaims.some((itemClaim) =>
    ['historical-period', 'timeline-period', 'period'].includes(itemClaim.predicate) &&
    itemClaim.valueType === 'entity-reference' &&
    !!itemClaim.value && typeof itemClaim.value === 'object' &&
    (itemClaim.value as { entityId?: string }).entityId === period.record.id,
  ))
}

