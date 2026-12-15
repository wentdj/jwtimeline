import { useEffect, useMemo, useRef, useState } from 'react'
import { Icon } from './Icon'
import { EmptyState } from './EmptyState'
import type { PublicRecord, ResearchClaim } from '../data/catalog'
import { chooseTickStep, formatYearIndex, panScrollLeft, preserveScrollCenter, toggleMembership, zoomLevel } from '../timeline/chronology'
import { buildTimelineModel, periodChildren, type TimelineItem, type TimelineTrack } from '../timeline/model'

type TimelineExplorerProps = { records: PublicRecord[]; focusId?: string }

function displayDateValue(value: unknown): string {
  if (!value || typeof value !== 'object') return 'Date not established'
  const date = value as Record<string, unknown>
  if (date.kind === 'unknown') return 'Date not established'
  if (date.kind === 'relative') return 'Relative sequence'
  if (date.kind === 'regnal') return typeof date.originalExpression === 'string' ? date.originalExpression : 'Regnal chronology'
  if (date.kind === 'range' && date.start && date.end) {
    const normalized = `${displayDateValue({ kind: 'exact', ...(date.start as object) })} – ${displayDateValue({ kind: 'exact', ...(date.end as object) })}${typeof date.calendarSystem === 'string' ? ` (${date.calendarSystem})` : ''}`
    return typeof date.originalExpression === 'string' ? `${normalized} · ${date.originalExpression}` : normalized
  }
  if (typeof date.year === 'number' && date.year !== 0) {
    const yearLabel = `${Math.abs(date.year).toLocaleString('en-US')} ${date.year < 0 ? 'BCE' : 'CE'}`
    const prefix = date.kind === 'approximate'
      ? date.basis === 'before' ? 'Before ' : date.basis === 'after' ? 'After ' : 'About '
      : ''
    const calendarLabel = typeof date.calendarSystem === 'string' ? ` (${date.calendarSystem})` : ''
    const originalCalendar = typeof date.originalCalendarSystem === 'string' ? ` · originally ${date.originalCalendarSystem}` : ''
    if (typeof date.month === 'number') {
      const month = new Intl.DateTimeFormat('en', { month: 'short' }).format(new Date(Date.UTC(2000, date.month - 1, 1)))
      const normalized = `${prefix}${typeof date.day === 'number' ? `${date.day} ` : ''}${month} ${yearLabel}${calendarLabel}${originalCalendar}`
      return typeof date.originalExpression === 'string' ? `${normalized} · ${date.originalExpression}` : normalized
    }
    const normalized = `${prefix}${yearLabel}${calendarLabel}${originalCalendar}`
    return typeof date.originalExpression === 'string' ? `${normalized} · ${date.originalExpression}` : normalized
  }
  return 'Date not established'
}

function approvedClaimLabel(claim: ResearchClaim): string {
  const value = claim.value
  if (claim.valueType === 'date') return displayDateValue(value)
  if (claim.valueType === 'text' && typeof value === 'string') return value
  if (claim.valueType === 'number' && typeof value === 'number') return String(value)
  if (claim.valueType === 'boolean' && typeof value === 'boolean') return value ? 'Yes' : 'No'
  if (claim.valueType === 'entity-reference') return 'Linked approved record'
  return 'Structured approved claim'
}

function DetailsPanel({ item, onClose }: { item: TimelineItem; onClose: () => void }) {
  const description = item.record.approvedClaims.find((claim) => ['description', 'summary'].includes(claim.predicate) && claim.valueType === 'text')
  const dateClaims = item.record.approvedClaims.filter((claim) => claim.valueType === 'date')
  const sources = item.record.approvedClaims.flatMap((claim) => claim.sources.map((source) => ({ claim, locator: source.locator })))

  return (
    <aside className="timeline-detail" aria-label={`${item.title} details`}>
      <button className="timeline-detail__close" type="button" onClick={onClose} aria-label="Close details"><Icon name="close" size={18} /></button>
      <div className="eyebrow"><span />APPROVED RESEARCH</div>
      <h3>{item.title}</h3>
      {description?.valueType === 'text' && typeof description.value === 'string' && <p className="timeline-detail__summary">{description.value}</p>}
      {item.record.kind === 'person' && item.lifeStartKind && <p className="timeline-detail__life-start">Life begins by {item.lifeStartKind}</p>}
      {dateClaims.length > 0 && <div className="timeline-detail__facts">
        {dateClaims.map((claim) => <div key={claim.id}><span>{claim.predicate.replaceAll('-', ' ')}</span><strong>{approvedClaimLabel(claim)}</strong></div>)}
      </div>}
      {sources.length > 0 && <div className="timeline-detail__sources">
        <span className="timeline-detail__label">Supporting locations</span>
        {sources.map(({ claim, locator }, index) => {
          const location = typeof locator.text === 'string' ? locator.text
            : typeof locator.book === 'string' ? `${locator.book} ${locator.chapter}:${locator.verseStart}${locator.verseEnd ? `–${locator.verseEnd}` : ''}`
              : typeof locator.articleTitle === 'string' ? `${locator.articleTitle}${locator.paragraph ? `, paragraph ${locator.paragraph}` : ''}`
                : typeof locator.publicationTitle === 'string' ? `${locator.publicationTitle}${locator.section ? `, ${locator.section}` : ''}${locator.page ? `, page ${locator.page}` : ''}`
                  : typeof locator.timestamp === 'string' ? locator.timestamp : 'Source locator recorded'
          return <span key={`${claim.id}-${index}`}>{location}</span>
        })}
      </div>}
      {item.record.kind === 'person' && <a className="timeline-detail__profile-link" href={`#/people/${item.record.id}`}>Open person profile <Icon name="arrow" size={16} /></a>}
      <p className="timeline-detail__id">Record: {item.record.id}</p>
    </aside>
  )
}

function Axis({ min, max, scale }: { min: number; max: number; scale: number }) {
  const span = Math.max(1, max - min)
  const step = chooseTickStep(span)
  const start = Math.ceil(min / step) * step
  const ticks: number[] = []
  for (let value = start; value <= max; value += step) ticks.push(value)
  if (!ticks.length) ticks.push(Math.floor((min + max) / 2))
  return <div className="timeline-axis" style={{ minWidth: `${Math.max(760, span * 92 * scale)}px` }}>
    <div className="timeline-axis__line" />
    {ticks.map((tick) => <div className="timeline-axis__tick" key={tick} style={{ left: `${((tick - min) / span) * 100}%` }}>
      <span>{formatYearIndex(tick)}</span>
    </div>)}
    {min < 1 && max >= 1 && <span className="timeline-axis__era-mark" style={{ left: `${((1 - min) / span) * 100}%` }}>1 CE</span>}
  </div>
}

function ItemMarker({ item, min, max, selected, onSelect, open, onToggleOpen }: {
  item: TimelineItem; min: number; max: number; selected: boolean; onSelect: () => void; open?: boolean; onToggleOpen?: () => void
}) {
  const span = Math.max(1, max - min)
  const interval = item.interval
  const end = item.endInterval
  const knownStart = interval?.start
  const knownEnd = end?.end ?? interval?.end
  const leftValue = item.startUnknown || item.startMissing ? min : knownStart ?? knownEnd ?? min
  const rightValue = item.endUnknown || item.endMissing ? max : knownEnd ?? knownStart ?? leftValue
  const left = ((Math.min(leftValue, rightValue) - min) / span) * 100
  const width = Math.max(0.35, ((Math.abs(rightValue - leftValue)) / span) * 100)
  const approx = interval?.approximate || end?.approximate
  const hasBand = (interval && interval.end > interval.start) || (end && end.end > end.start)
  const isPeriod = item.record.kind === 'period'

  return <div className={`timeline-item${selected ? ' timeline-item--selected' : ''}${isPeriod ? ' timeline-item--period' : ''}${hasBand ? ' timeline-item--range' : ''}${approx ? ' timeline-item--approximate' : ''}`} style={{ left: `${left}%`, width: `${width}%` }} data-record-id={item.record.id}>
    <button className={`timeline-item__hit${approx ? ' timeline-item__hit--approximate' : ''}${!interval && !end ? ' timeline-item__hit--unknown' : ''}`} type="button" onClick={onSelect} aria-label={`Select ${item.title}`} title={`${item.title} · ${interval?.label ?? end?.label ?? 'Date not established'}`}>
      <span className="timeline-item__dot" />
      <span className="timeline-item__label">{item.title}</span>
    </button>
    {item.record.kind === 'person' && <span className={`timeline-item__life-bar${item.startUnknown || item.startMissing ? ' timeline-item__life-bar--open-start' : ''}${item.endUnknown || item.endMissing ? ' timeline-item__life-bar--open-end' : ''}`} />}
    {isPeriod && onToggleOpen && <button className="timeline-item__expand" type="button" aria-expanded={open} onClick={onToggleOpen}>{open ? '−' : '+'}<span className="sr-only">{open ? 'Collapse' : 'Expand'} {item.title}</span></button>}
      {(item.startUnknown || item.startMissing) && item.record.kind === 'person' && <span className="timeline-item__unknown-start">{item.startUnknown ? 'life start not established' : 'no approved life-start date'}</span>}
      {(item.endUnknown || item.endMissing) && item.record.kind === 'person' && <span className="timeline-item__unknown-end">{item.endUnknown ? 'death date not established' : 'no approved death date'}</span>}
  </div>
}

function CalendarTrack({ track, allItems, min, max, scale, selectedId, setSelected, expandedIds, toggleExpanded }: {
  track: TimelineTrack; allItems: TimelineItem[]; min: number; max: number; scale: number; selectedId?: string; setSelected: (item: TimelineItem) => void; expandedIds: Set<string>; toggleExpanded: (id: string) => void
}) {
  const visibleItems = track.items.filter((item) => item.interval || item.endInterval)
  const unknownItems = track.id === 'undated' ? track.items : []
  return <section className="timeline-track">
    <div className="timeline-track__heading"><strong>{track.title}</strong><span>{visibleItems.length || unknownItems.length}</span><p>{track.description}</p></div>
    <div className="timeline-track__plot" style={{ minWidth: `${Math.max(760, (max - min) * 92 * scale)}px` }}>
      <div className="timeline-track__rule" />
      {visibleItems.map((item) => <div className="timeline-track__item" key={item.record.id}>
        <ItemMarker item={item} min={min} max={max} selected={selectedId === item.record.id} onSelect={() => setSelected(item)}
          open={expandedIds.has(item.record.id)} onToggleOpen={track.id === 'periods' ? () => toggleExpanded(item.record.id) : undefined} />
        {track.id === 'periods' && expandedIds.has(item.record.id) && periodChildren(item, allItems).length > 0 && <div className="timeline-period-children">
          {periodChildren(item, allItems).map((child) => <button type="button" key={child.record.id} onClick={() => setSelected(child)}>{child.title}</button>)}
        </div>}
      </div>)}
      {track.id === 'people' && track.items.filter((item) => item.startUnknown && item.interval === null).map((item) => <button className="timeline-unplaced-person" key={item.record.id} onClick={() => setSelected(item)}>{item.title} · birth/life start unknown</button>)}
      {!visibleItems.length && !unknownItems.length && <span className="timeline-track__empty">No approved dated records in this track.</span>}
      {unknownItems.map((item) => <button className="timeline-undated-chip" key={item.record.id} onClick={() => setSelected(item)}>{item.title} <span>{item.dateMissing ? 'no approved date claim' : 'date not established'}</span></button>)}
    </div>
  </section>
}

function RelativeSequenceList({ sequences, onSelect }: { sequences: ReturnType<typeof buildTimelineModel>['relativeSequences']; onSelect: (item: TimelineItem) => void }) {
  if (!sequences.length) return null
  return <section className="relative-sequences">
    <div className="relative-sequences__heading"><span className="eyebrow"><span />ORDER WITHOUT CALENDAR DATES</span><h3>Relative sequences</h3><p>These sequences show order only; they are not positioned on the BCE/CE axis.</p></div>
    {sequences.map((sequence) => <div className="relative-sequence" key={sequence.record.id}><h4>{sequence.title}</h4><div className="relative-sequence__steps">
      {sequence.orderedItems.map((item, index) => <div className="relative-sequence__step" key={item.record.id}><button type="button" onClick={() => onSelect(item)}>{item.title}</button>{index < sequence.orderedItems.length - 1 && <span aria-hidden="true">→</span>}</div>)}
    </div>{sequence.unplacedItems.length > 0 && <div className="relative-sequence__unplaced"><span>Unordered sequence members</span>{sequence.unplacedItems.map((item) => <button type="button" key={item.record.id} onClick={() => onSelect(item)}>{item.title}</button>)}</div>}</div>)}
  </section>
}

export function TimelineExplorer({ records, focusId }: TimelineExplorerProps) {
  const model = useMemo(() => buildTimelineModel(records), [records])
  const [zoom, setZoom] = useState(1)
  const [collapsed, setCollapsed] = useState<Set<string>>(() => new Set())
  const [expanded, setExpanded] = useState<Set<string>>(() => new Set())
  const [selected, setSelected] = useState<TimelineItem>()
  const [activeTracks, setActiveTracks] = useState<Set<string>>(() => new Set(model.tracks.map((track) => track.id)))
  const viewportRef = useRef<HTMLDivElement>(null)
  const allItems = useMemo(() => model.tracks.flatMap((track) => track.items), [model])
  const calendarItems = model.tracks.flatMap((track) => track.items).filter((item) => item.interval || item.endInterval)
  const allBounds = calendarItems.flatMap((item) => [item.interval?.start, item.interval?.end, item.endInterval?.start, item.endInterval?.end]).filter((value): value is number => value !== undefined)
  const minBound = allBounds.length ? Math.min(...allBounds) : 0
  const maxBound = allBounds.length ? Math.max(...allBounds) : 1
  const padding = Math.max(1, (maxBound - minBound) * 0.08)
  const min = minBound - padding
  const max = maxBound + padding
  const yearSpan = max - min

  useEffect(() => {
    if (!focusId) return
    const item = allItems.find((candidate) => candidate.record.id === focusId)
    if (!item) return
    setSelected(item)
    requestAnimationFrame(() => {
      const viewport = viewportRef.current
      const marker = viewport ? [...viewport.querySelectorAll<HTMLElement>('[data-record-id]')].find((element) => element.dataset.recordId === focusId) : undefined
      marker?.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' })
    })
  }, [focusId, allItems])

  const changeZoom = (direction: -1 | 1) => {
    const element = viewportRef.current
    if (!element) { setZoom((current) => zoomLevel(current, direction)); return }
    const oldWidth = element.scrollWidth
    const oldScrollLeft = element.scrollLeft
    const viewportWidth = element.clientWidth
    setZoom((current) => zoomLevel(current, direction))
    requestAnimationFrame(() => {
      const next = viewportRef.current
      if (next) next.scrollLeft = preserveScrollCenter(oldScrollLeft, viewportWidth, oldWidth, next.scrollWidth)
    })
  }

  const toggleTrack = (id: string) => setCollapsed((current) => toggleMembership(current, id))
  const toggleTrackFilter = (id: string) => setActiveTracks((current) => toggleMembership(current, id))
  const togglePeriod = (id: string) => setExpanded((current) => toggleMembership(current, id))

  const panViewport = (direction: -1 | 1) => {
    const viewport = viewportRef.current
    if (!viewport) return
    viewport.scrollTo({ left: panScrollLeft(viewport.scrollLeft, direction * 560, viewport.scrollWidth, viewport.clientWidth), behavior: 'smooth' })
  }

  if (records.length === 0) return <section className="timeline-explorer">
    <div className="timeline-toolbar timeline-toolbar--empty">
      <div><span className="eyebrow"><span />CHRONOLOGY WORKSPACE</span><h2>Time, with its uncertainties preserved</h2></div>
      <div className="timeline-controls" aria-label="Timeline controls">
        <button type="button" disabled aria-label="Zoom out"><Icon name="zoom-out" /></button>
        <span>—</span>
        <button type="button" disabled aria-label="Zoom in"><Icon name="zoom-in" /></button>
      </div>
    </div>
    <div className="timeline-empty-axis" aria-hidden="true"><span>BCE</span><i /><span>CE</span></div>
    <EmptyState title="The timeline is waiting for approved research" description="No records and claims are approved for public display yet. Calendar dates, relative sequences, and unknown dates will be shown in distinct lanes when approved research is available." />
    <div className="timeline-track-list" aria-label="Timeline track plan">
      {model.tracks.filter((track) => track.id !== 'undated').map((track) => <div className="timeline-track-preview" key={track.id}><Icon name="timeline" size={17} /><span>{track.title}</span><small>ready for approved content</small></div>)}
    </div>
  </section>

  if (!model.hasCalendarDates) return <section className="timeline-explorer">
    <div className="timeline-toolbar timeline-toolbar--empty">
      <div><span className="eyebrow"><span />CHRONOLOGY WORKSPACE</span><h2>Calendar positions are not established</h2><p>Records without calendar dates are kept away from the BCE/CE axis.</p></div>
    </div>
    <EmptyState title="No approved calendar-dated records yet" description="Relative sequences remain in their own order-only view. Records with explicitly unknown dates are listed without calendar positions." />
    {model.tracks.find((track) => track.id === 'undated')?.items.length ? <div className="timeline-undated-list"><h3>Dates not established</h3>{model.tracks.find((track) => track.id === 'undated')!.items.map((item) => <button type="button" key={item.record.id} onClick={() => setSelected(item)}>{item.title}<small>{item.record.kind}</small></button>)}</div> : null}
    <RelativeSequenceList sequences={model.relativeSequences} onSelect={setSelected} />
    {selected && <DetailsPanel item={selected} onClose={() => setSelected(undefined)} />}
  </section>

  return <section className="timeline-explorer">
    <div className="timeline-toolbar">
      <div><span className="eyebrow"><span />CHRONOLOGY WORKSPACE</span><h2>Time, with its uncertainties preserved</h2><p>Calendar chronology and relative order remain separate.</p></div>
      <div className="timeline-controls" aria-label="Timeline controls">
        <button type="button" onClick={() => changeZoom(-1)} aria-label="Zoom out"><Icon name="zoom-out" /></button>
        <span>{zoom.toFixed(1)}×</span>
        <button type="button" onClick={() => changeZoom(1)} aria-label="Zoom in"><Icon name="zoom-in" /></button>
        <button type="button" onClick={() => { setZoom(1); if (viewportRef.current) viewportRef.current.scrollLeft = 0 }}>Fit</button>
        <button type="button" onClick={() => panViewport(-1)} aria-label="Scroll timeline left"><Icon name="chevron-left" /></button>
        <button type="button" onClick={() => panViewport(1)} aria-label="Scroll timeline right"><Icon name="chevron-right" /></button>
      </div>
    </div>
    <div className="timeline-track-filters" aria-label="Visible timeline tracks">
      {model.tracks.map((track) => <button key={track.id} className={activeTracks.has(track.id) ? 'is-active' : ''} type="button" aria-pressed={activeTracks.has(track.id)} onClick={() => toggleTrackFilter(track.id)}>{track.title}</button>)}
    </div>
    <div className="timeline-viewport" ref={viewportRef} tabIndex={0} aria-label="Scrollable historical timeline">
      {model.hasCalendarDates && <Axis min={min} max={max} scale={zoom} />}
      {model.tracks.filter((track) => activeTracks.has(track.id)).map((track) => <div className={`timeline-track-wrap${collapsed.has(track.id) ? ' timeline-track-wrap--collapsed' : ''}`} key={track.id}>
        <button className="timeline-track-toggle" type="button" aria-expanded={!collapsed.has(track.id)} onClick={() => toggleTrack(track.id)}><span>{collapsed.has(track.id) ? '+' : '−'}</span>{track.title}<small>{track.items.length} records</small></button>
        {!collapsed.has(track.id) && <CalendarTrack track={track} allItems={allItems} min={min} max={max} scale={zoom} selectedId={selected?.record.id} setSelected={setSelected} expandedIds={expanded} toggleExpanded={togglePeriod} />}
      </div>)}
    </div>
    <RelativeSequenceList sequences={model.relativeSequences} onSelect={setSelected} />
    {selected && <DetailsPanel item={selected} onClose={() => setSelected(undefined)} />}
    <div className="timeline-legend"><span><i className="legend-dot" />Calendar date</span><span><i className="legend-range" />Date range</span><span><i className="legend-approx" />Approximate date</span><span><i className="legend-life" />Lifespan</span><span><i className="legend-unknown" />Unknown date (unplaced)</span></div>
    <span className="sr-only">Calendar axis spans approximately {Math.round(yearSpan).toLocaleString('en-US')} years.</span>
  </section>
}

