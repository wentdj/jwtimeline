import { useEffect, useMemo, useState } from 'react'
import { AppShell } from './components/AppShell'
import { ArtworkPlaceholder } from './components/ArtworkPlaceholder'
import { EmptyState } from './components/EmptyState'
import { Icon } from './components/Icon'
import { RecordCard } from './components/RecordCard'
import { TimelineExplorer } from './components/TimelineExplorer'
import { FamilyTreeExplorer, PeopleDirectory, PersonProfile } from './components/PeopleExplorer'
import { displayValue, loadPublicCatalog, type PublicRecord } from './data/catalog'
import { personName } from './people/personData'

type CatalogState = {
  records: PublicRecord[]
  invalidCount: number
  loading: boolean
}

type SectionConfig = {
  path: string
  title: string
  eyebrow: string
  description: string
  kind: string
  emptyTitle: string
  emptyDescription: string
}

const sections: Record<string, SectionConfig> = {
  '/timeline': {
    path: '/timeline', title: 'Timeline', eyebrow: 'CHRONOLOGY', kind: 'event',
    description: 'A chronological view of published, source-linked research.',
    emptyTitle: 'The timeline is waiting for approved research',
    emptyDescription: 'No event records are approved for public display yet.',
  },
  '/people': {
    path: '/people', title: 'People', eyebrow: 'PROFILES', kind: 'person',
    description: 'Search and explore individual profiles built only from approved, source-linked claims.',
    emptyTitle: 'People profiles will appear here',
    emptyDescription: 'No person records are approved for public display yet.',
  },
  '/family-tree': {
    path: '/family-tree', title: 'Family Tree', eyebrow: 'RELATIONSHIPS', kind: 'relationship',
    description: 'Move through ancestors, descendants, spouses, siblings, and other explicitly identified family links.',
    emptyTitle: 'Family relationships are not published yet',
    emptyDescription: 'No relationship records are approved for public display yet.',
  },
  '/bible-books': {
    path: '/bible-books', title: 'Bible Books', eyebrow: 'CANON & CHRONOLOGY', kind: 'book',
    description: 'Canonical order, writing chronology, and historical coverage kept distinct.',
    emptyTitle: 'The book catalogue is being prepared',
    emptyDescription: 'No Bible book records are approved for public display yet.',
  },
  '/historical-periods': {
    path: '/historical-periods', title: 'Historical Periods', eyebrow: 'HISTORICAL CONTEXT', kind: 'period',
    description: 'Periods and their links to people, events, books, and places.',
    emptyTitle: 'Historical periods will appear here',
    emptyDescription: 'No period records are approved for public display yet.',
  },
  '/maps': {
    path: '/maps', title: 'Maps', eyebrow: 'PLACES & MOVEMENT', kind: 'place',
    description: 'A future map workspace for places connected to approved research.',
    emptyTitle: 'The map collection is not available yet',
    emptyDescription: 'No place records are approved for public display yet.',
  },
  '/prophecy': {
    path: '/prophecy', title: 'Prophecy', eyebrow: 'SEQUENCE & FULFILMENT', kind: 'prophecy',
    description: 'Published explanations and sequence relationships, with timing left undated when no date is established.',
    emptyTitle: 'Prophecy research will appear here',
    emptyDescription: 'No prophecy records are approved for public display yet.',
  },
}

function useHashPath() {
  const [path, setPath] = useState(() => window.location.hash.slice(1) || '/')

  useEffect(() => {
    const update = () => setPath(window.location.hash.slice(1) || '/')
    window.addEventListener('hashchange', update)
    return () => window.removeEventListener('hashchange', update)
  }, [])

  return path
}

function PageHeading({ eyebrow, title, description }: { eyebrow: string; title: string; description: string }) {
  return (
    <div className="page-heading">
      <div className="eyebrow"><span />{eyebrow}</div>
      <h1>{title}</h1>
      <p>{description}</p>
    </div>
  )
}

function HomePage({ records, loading }: { records: PublicRecord[]; loading: boolean }) {
  const metricKinds = [
    { kind: 'event', label: 'Events' },
    { kind: 'person', label: 'People' },
    { kind: 'book', label: 'Bible books' },
    { kind: 'prophecy', label: 'Prophecies' },
  ]

  return (
    <>
      <section className="hero-panel">
        <div className="hero-panel__content">
          <div className="eyebrow eyebrow--light"><span />A SOURCE-LED HISTORY ARCHIVE</div>
          <h1>Explore the story<br />through <em>time.</em></h1>
          <p className="hero-panel__intro">A growing visual encyclopaedia connecting people, events, places, and the Biblical record.</p>
          <a className="button button--gold" href="#/timeline">Enter the timeline <Icon name="arrow" size={17} /></a>
          <div className="hero-panel__footnote"><span className="hero-panel__line" />Built from cited sources. Published with care.</div>
        </div>
        <ArtworkPlaceholder label="Opening artwork" className="hero-panel__art" />
        <div className="hero-panel__index" aria-hidden="true">01 <span>—</span> ARCHIVE</div>
      </section>

      <section className="overview-section">
        <div className="section-heading">
          <div>
            <div className="eyebrow"><span />THE ARCHIVE</div>
            <h2>A connected view of history</h2>
          </div>
          <p>Follow a timeline, explore family relationships, or trace a Bible book through the events it describes.</p>
        </div>

        <div className="metric-grid">
          {metricKinds.map(({ kind, label }) => (
            <div className="metric-card" key={kind}>
              <span className="metric-card__label">{label}</span>
              <strong>{loading ? '—' : records.filter((record) => record.kind === kind).length.toString().padStart(2, '0')}</strong>
              <span className="metric-card__caption">approved records</span>
            </div>
          ))}
        </div>

        {!loading && records.length === 0 && (
          <EmptyState
            title="The public archive is being prepared"
            description="There is no approved research to display yet. Draft and reviewed material stays out of public pages until its record and claims are approved."
            compact
          />
        )}
      </section>

      <section className="pathway-grid" aria-label="Explore the archive">
        <a className="pathway-card pathway-card--wide" href="#/people">
          <span className="pathway-card__number">01</span>
          <Icon name="people" size={21} />
          <span className="pathway-card__title">People &amp; families</span>
          <span className="pathway-card__copy">Meet the people connected across the record.</span>
          <Icon name="arrow" size={18} className="pathway-card__arrow" />
        </a>
        <a className="pathway-card" href="#/bible-books">
          <span className="pathway-card__number">02</span>
          <Icon name="book" size={21} />
          <span className="pathway-card__title">Bible books</span>
          <span className="pathway-card__copy">Explore writing and historical chronology.</span>
          <Icon name="arrow" size={18} className="pathway-card__arrow" />
        </a>
        <a className="pathway-card" href="#/prophecy">
          <span className="pathway-card__number">03</span>
          <Icon name="prophecy" size={21} />
          <span className="pathway-card__title">Prophecy</span>
          <span className="pathway-card__copy">Follow sourced sequence without invented dates.</span>
          <Icon name="arrow" size={18} className="pathway-card__arrow" />
        </a>
      </section>
    </>
  )
}

function SectionPage({ section, records, loading, timelineFocusId }: { section: SectionConfig; records: PublicRecord[]; loading: boolean; timelineFocusId?: string }) {
  const content = records.filter((record) => record.kind === section.kind)

  if (section.path === '/timeline') return <>
    <PageHeading eyebrow={section.eyebrow} title={section.title} description={section.description} />
    {loading ? <div className="loading-panel" role="status">Loading the approved archive…</div> : <TimelineExplorer records={records} focusId={timelineFocusId} />}
  </>

  if (section.path === '/people') return <>
    <PageHeading eyebrow={section.eyebrow} title={section.title} description={section.description} />
    {loading ? <div className="loading-panel" role="status">Loading the approved archive…</div> : <PeopleDirectory records={records} />}
  </>

  if (section.path === '/family-tree') return <>
    <PageHeading eyebrow={section.eyebrow} title={section.title} description={section.description} />
    {loading ? <div className="loading-panel" role="status">Loading the approved archive…</div> : <FamilyTreeExplorer records={records} initialPersonId={undefined} />}
  </>

  return (
    <>
      <PageHeading eyebrow={section.eyebrow} title={section.title} description={section.description} />
      <div className="section-toolbar">
        <span>{loading ? 'Loading approved archive…' : `${content.length.toString().padStart(2, '0')} approved ${content.length === 1 ? 'record' : 'records'}`}</span>
        <span className="section-toolbar__rule" />
        <span className="section-toolbar__note">Only approved claims appear here</span>
      </div>
      {loading ? (
        <div className="loading-panel" role="status">Loading the approved archive…</div>
      ) : content.length ? (
        <div className="record-grid">{content.map((record) => <RecordCard record={record} key={record.id} />)}</div>
      ) : (
        <EmptyState title={section.emptyTitle} description={section.emptyDescription} />
      )}
      {section.path === '/maps' && <ArtworkPlaceholder label="Map workspace" className="map-placeholder" />}
    </>
  )
}

function SearchPage({ records, loading }: { records: PublicRecord[]; loading: boolean }) {
  const [query, setQuery] = useState('')
  const matches = useMemo(() => {
    const normalized = query.trim().toLocaleLowerCase()
    if (!normalized) return []
    return records.filter((record) => record.approvedClaims.some((claim) => {
      const value = displayValue(claim.value, claim.valueType)
      return value?.toLocaleLowerCase().includes(normalized)
    }))
  }, [query, records])

  return (
    <>
      <PageHeading eyebrow="DISCOVERY" title="Search the archive" description="Search approved claims. Draft and reviewed research is never included in results." />
      <label className="search-field">
        <Icon name="search" size={21} />
        <span className="sr-only">Search approved research</span>
        <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search people, events, places…" />
      </label>
      {loading ? <div className="loading-panel" role="status">Loading the approved archive…</div> : query.trim() ? (
        matches.length ? <div className="record-grid search-results">{matches.map((record) => <RecordCard record={record} key={record.id} />)}</div> :
          <EmptyState title="No matches in approved research" description="Try another term, or return when more claims have been approved." compact />
      ) : (
        <div className="search-hint"><Icon name="spark" size={17} /><span>Search only includes claims cleared for public display.</span></div>
      )}
    </>
  )
}

function NotFoundPage() {
  return <EmptyState title="This section is not available" description="Choose a destination from the main navigation." />
}

export default function App() {
  const path = useHashPath()
  const [catalog, setCatalog] = useState<CatalogState>({ records: [], invalidCount: 0, loading: true })

  useEffect(() => {
    let active = true
    loadPublicCatalog()
      .then((result) => { if (active) setCatalog({ ...result, loading: false }) })
      .catch((error: unknown) => {
        console.error('The research catalog could not be loaded.', error)
        if (active) setCatalog({ records: [], invalidCount: 1, loading: false })
      })
    return () => { active = false }
  }, [])

  const timelineFocusId = path.startsWith('/timeline/') ? decodeURIComponent(path.slice('/timeline/'.length)) : undefined
  const personId = path.startsWith('/people/') ? decodeURIComponent(path.slice('/people/'.length)) : undefined
  const familyRootId = path.startsWith('/family-tree/') ? decodeURIComponent(path.slice('/family-tree/'.length)) : undefined
  const routeSection = path.startsWith('/timeline/') ? sections['/timeline']
    : path.startsWith('/family-tree/') ? sections['/family-tree']
      : sections[path]

  const page = path === '/' ? <HomePage records={catalog.records} loading={catalog.loading} />
    : path === '/search' ? <SearchPage records={catalog.records} loading={catalog.loading} />
      : personId && !catalog.loading ? (() => {
        const person = catalog.records.find((record) => record.kind === 'person' && record.id === personId)
        return person ? <><PageHeading eyebrow="PERSON PROFILE" title={personName(person)} description="Approved identity facts, life information, family connections, and supporting source locations." /><PersonProfile person={person} records={catalog.records} /></> : <NotFoundPage />
      })()
      : routeSection && !catalog.loading && familyRootId ? <><PageHeading eyebrow="FAMILY TREE" title="Family connections" description="Explore approved relationships around this individual." /><FamilyTreeExplorer records={catalog.records} initialPersonId={familyRootId} /></>
        : routeSection ? <SectionPage section={routeSection} records={catalog.records} loading={catalog.loading} timelineFocusId={timelineFocusId} />
        : <NotFoundPage />

  return (
    <AppShell path={path}>
      {catalog.invalidCount > 0 && (
        <div className="data-warning" role="status">
          <span className="data-warning__mark">!</span>
          <span>Some research files could not be read. Invalid content has been excluded from public pages.</span>
        </div>
      )}
      {page}
    </AppShell>
  )
}
