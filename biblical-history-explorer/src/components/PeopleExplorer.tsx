import { useEffect, useMemo, useState } from 'react'
import type { PublicRecord } from '../data/catalog'
import { EmptyState } from './EmptyState'
import { ArtworkPlaceholder } from './ArtworkPlaceholder'
import { Icon } from './Icon'
import { approvedClaim, approvedDateLabel, approvedRecordTitle, alternativeNames, personName } from '../people/personData'
import { buildFamilyGraph, childLinks, familyConnections, familyRelationOtherEndpoint, otherFamilyLinks, parentLinks, siblingLinks, spouseLinks, type FamilyGraph, type FamilyNode, type FamilyRelation } from '../people/familyGraph'
import { filterDirectoryPeople, groupPeopleByPeriod } from '../people/directory'
import { publicRecordsOnly } from '../timeline/chronology'

type PeopleExplorerProps = { records: PublicRecord[] }

function isCalendarValue(value: unknown): boolean {
  if (!value || typeof value !== 'object') return false
  const date = value as Record<string, unknown>
  return ['exact', 'approximate', 'range', 'regnal'].includes(String(date.kind))
}

function LifespanLabel({ person, records }: { person: PublicRecord; records: PublicRecord[] }) {
  const lifeStart = approvedClaim(person, 'life-start')
  let startLabel: string | null = null
  let startKind: string | undefined
  if (lifeStart?.valueType === 'text' && typeof lifeStart.value === 'string') startKind = lifeStart.value
  if (lifeStart?.valueType === 'entity-reference' && lifeStart.value && typeof lifeStart.value === 'object') {
    const eventId = (lifeStart.value as { entityId?: unknown }).entityId
    const event = typeof eventId === 'string' ? records.find((record) => record.kind === 'event' && record.id === eventId) : undefined
    const data = person.data as { lifeStart?: { kind?: string; eventId?: string } }
    if (event && data.lifeStart?.eventId === event.id && data.lifeStart.kind) {
      startKind = data.lifeStart.kind
      const dateClaim = event.approvedClaims.find((claim) => claim.valueType === 'date' && ['event-date', 'date'].includes(claim.predicate))
      if (dateClaim) startLabel = approvedDateLabel(dateClaim.value)
    }
  }

  const birth = approvedClaim(person, 'birth-date')
  const death = approvedClaim(person, 'death-date')
  const startDate = startLabel ?? (startKind === 'creation' || startKind === 'other' ? null : birth ? approvedDateLabel(birth.value) : null)
  const deathDate = death ? approvedDateLabel(death.value) : null
  const lifespan = approvedClaim(person, 'lifespan', 'age-at-death')
  let lifespanText: string | null = null
  if (lifespan?.valueType === 'number' && typeof lifespan.value === 'number') lifespanText = `${lifespan.value.toLocaleString('en-US')} years`
  if (lifespan?.valueType === 'structured' && lifespan.value && typeof lifespan.value === 'object') {
    const years = (lifespan.value as { years?: unknown }).years
    if (typeof years === 'number') lifespanText = `${years.toLocaleString('en-US')} years`
  }

  const parts = [startKind ? `${startKind === 'birth' ? 'Born' : startKind === 'creation' ? 'Created' : 'Life begins'}${startDate ? ` ${startDate}` : ''}` : startDate,
    deathDate ? `died ${deathDate}` : null,
    lifespanText ? `approved lifespan ${lifespanText}` : null].filter((value): value is string => Boolean(value))
  if (!parts.length) return <span className="person-card__dates">Dates not established in approved claims</span>
  const startClaim = startKind === 'creation' && lifeStart?.valueType === 'entity-reference' && lifeStart.value && typeof lifeStart.value === 'object'
    ? records.find((record) => record.kind === 'event' && record.id === (lifeStart.value as { entityId?: unknown }).entityId)?.approvedClaims.find((claim) => ['event-date', 'date'].includes(claim.predicate))
    : birth
  const uncertain = [startClaim, death, lifespan].filter((claim) => claim && claim.certainty !== 'established').map((claim) => claim!.certainty)
  return <span className="person-card__dates">{parts.join(' · ')}{uncertain.length > 0 && <em>{[...new Set(uncertain)].join(', ')}</em>}</span>
}

function PersonCard({ person, records, graph }: { person: PublicRecord; records: PublicRecord[]; graph: FamilyGraph }) {
  const name = personName(person)
  const aliases = alternativeNames(person)
  return <article className="person-card">
    <ArtworkPlaceholder label={`Portrait placeholder · ${name}`} className="person-card__portrait" />
    <div className="person-card__body">
      <div className="person-card__eyebrow">BIBLICAL PERSON <span>{familyConnections(graph, person.id).length > 0 ? 'FAMILY LINKS' : 'PROFILE'}</span></div>
      <h3><a href={`#/people/${person.id}`}>{name}</a></h3>
      {aliases.length > 0 && <p className="person-card__aliases">Also named {aliases.join(' · ')}</p>}
      <LifespanLabel person={person} records={records} />
      <div className="person-card__actions"><a href={`#/people/${person.id}`}>Open profile <Icon name="arrow" size={15} /></a><a href={`#/family-tree/${person.id}`}>Explore family <Icon name="family" size={15} /></a></div>
    </div>
  </article>
}

export function PeopleDirectory({ records }: PeopleExplorerProps) {
  const publicRecords = useMemo(() => publicRecordsOnly(records), [records])
  const people = useMemo(() => publicRecords.filter((record) => record.kind === 'person'), [publicRecords])
  const graph = useMemo(() => buildFamilyGraph(publicRecords), [publicRecords])
  const periods = useMemo(() => publicRecords.filter((record) => record.kind === 'period'), [publicRecords])
  const [query, setQuery] = useState('')
  const [sort, setSort] = useState<'name-asc' | 'name-desc'>('name-asc')
  const [filter, setFilter] = useState<'all' | 'family' | 'dates'>('all')
  const [groupByPeriod, setGroupByPeriod] = useState(false)
  const [pageSize, setPageSize] = useState(48)

  const filteredPeople = useMemo(() => filterDirectoryPeople(people, graph, query, filter, sort), [people, graph, query, filter, sort])

  if (!people.length) return <EmptyState title="No people are approved for public display yet" description="Person records and their individual claims must both be approved before names, dates, profiles, or family links appear here." />

  const visible = filteredPeople.slice(0, pageSize)
  const periodGroups = groupByPeriod ? groupPeopleByPeriod(visible, periods) : []

  return <section className="people-directory">
    <div className="people-directory__intro"><div><span className="eyebrow"><span />PROFILES &amp; FAMILY LINES</span><h2>People of the Biblical record</h2><p>Browse approved individual profiles and the relationships independently approved for each person.</p></div><div className="people-directory__count"><strong>{people.length.toLocaleString('en-US')}</strong><span>approved people</span></div></div>
    <div className="people-controls">
      <label className="people-search"><Icon name="search" size={17} /><span className="sr-only">Search names and alternative names</span><input value={query} onChange={(event) => { setQuery(event.target.value); setPageSize(48) }} placeholder="Search names and alternative names" /></label>
      <label><span>Show</span><select value={filter} onChange={(event) => { setFilter(event.target.value as typeof filter); setPageSize(48) }}><option value="all">All approved people</option><option value="family">With approved family links</option><option value="dates">With approved calendar dates</option></select></label>
      <label><span>Sort</span><select value={sort} onChange={(event) => setSort(event.target.value as typeof sort)}><option value="name-asc">Name A–Z</option><option value="name-desc">Name Z–A</option></select></label>
      <label className="people-group-toggle"><input type="checkbox" checked={groupByPeriod} onChange={(event) => setGroupByPeriod(event.target.checked)} /><span>Group by period</span></label>
    </div>
    <div className="people-directory__result-count">Showing {Math.min(pageSize, filteredPeople.length).toLocaleString('en-US')} of {filteredPeople.length.toLocaleString('en-US')} matching profiles</div>
    {!filteredPeople.length ? <EmptyState title="No matching approved profiles" description="Try a different name or change the selected filters." compact /> : groupByPeriod ? <div className="people-period-groups">
      {periodGroups.map((group) => <section className="people-period-group" key={group.id}><div className="people-period-group__heading"><h3>{group.title}</h3><span>{group.people.length} profiles</span></div><div className="people-grid">{group.people.map((person) => <PersonCard key={`${group.id}-${person.id}`} person={person} records={publicRecords} graph={graph} />)}</div></section>)}
    </div> : <div className="people-grid">{visible.map((person) => <PersonCard key={person.id} person={person} records={publicRecords} graph={graph} />)}</div>}
    {filteredPeople.length > pageSize && <button className="people-load-more" type="button" onClick={() => setPageSize((size) => size + 48)}>Load more profiles</button>}
  </section>
}

function EvidencePill({ relation }: { relation: FamilyRelation }) {
  const evidence = relation.evidenceType === 'biblical-statement' ? 'Direct Biblical statement'
    : relation.evidenceType === 'biblical-calculation' ? 'Biblical calculation/deduction'
      : relation.evidenceType === 'jw-explanation' ? 'Published explanation'
        : relation.evidenceType === 'editorial-inference' ? 'Editorial inference' : 'External historical evidence'
  return <span className={`relationship-evidence${relation.evidenceType === 'biblical-calculation' || relation.evidenceType === 'editorial-inference' ? ' relationship-evidence--deduced' : ''}`}>{evidence} · {relation.certainty}</span>
}

function FamilyPersonLink({ node, action = 'profile' }: { node: FamilyNode; action?: 'profile' | 'tree' }) {
  if (node.anonymous || !node.personId) return <span className="family-person family-person--anonymous"><span className="family-person__seal">?</span><span><strong>{node.label}</strong><small>Identity is not specified</small></span></span>
  const href = action === 'tree' ? `#/family-tree/${node.personId}` : `#/people/${node.personId}`
  return <a className="family-person" href={href}><span className="family-person__seal"><Icon name="people" size={19} /></span><span><strong>{node.label}</strong><small>{action === 'tree' ? 'Focus family tree' : 'Open profile'}</small></span></a>
}

function relationLabelFor(relation: FamilyRelation, personId: string): string {
  if (relation.role === 'sibling') return relation.siblingDegree === 'full' ? 'Full sibling' : 'Half-sibling'
  if (relation.role === 'spouse') return 'Spouse'
  if (relation.role === 'other') return relation.label
  const isTo = relation.toId === personId
  if (relation.role === 'grandparent') {
    if (isTo) return relation.type === 'grandfather' || relation.type === 'grandmother' ? relation.label : 'Grandparent'
    return relation.type === 'grandson' || relation.type === 'granddaughter' ? relation.label : 'Grandchild'
  }
  if (relation.type === 'biological-son' || relation.type === 'biological-daughter') return isTo ? 'Biological parent' : relation.label
  if (isTo) return relation.label
  if (relation.type === 'adoptive-parent') return 'Adopted child'
  if (relation.type === 'adopted-child') return 'Adoptive parent'
  if (relation.type === 'guardian') return 'Ward'
  if (relation.type === 'ward') return 'Guardian'
  return 'Child'
}

function RelationshipCard({ relation, personId, records }: { relation: FamilyRelation; personId: string; records: PublicRecord[] }) {
  const other = familyRelationOtherEndpoint(relation, personId)
  if (!other) return null
  return <article className={`profile-relationship profile-relationship--${relation.role}${relation.siblingDegree ? ` profile-relationship--${relation.siblingDegree}` : ''}`}>
    <FamilyPersonLink node={other} />
    <div className="profile-relationship__details"><span>{relationLabelFor(relation, personId)}</span><small className="profile-relationship__recorded-type">Recorded type: {relation.label}</small><EvidencePill relation={relation} />{relation.note && <p>{relation.note}</p>}
      <CitationList claims={[relation.claim]} records={records} compact />
    </div>
  </article>
}

function CitationList({ claims, records, compact = false }: { claims: { sources: { sourceId: string; locator: Record<string, string | number> }[]; id: string }[]; records: PublicRecord[]; compact?: boolean }) {
  const citations = claims.flatMap((claim) => claim.sources.map((source, index) => ({ ...source, key: `${claim.id}-${index}` })))
  if (!citations.length) return null
  return <div className={`citation-list${compact ? ' citation-list--compact' : ''}`}>
    {!compact && <span className="citation-list__heading">Supporting source locations</span>}
    {citations.map((citation) => {
      const source = records.find((record) => record.kind === 'source' && record.id === citation.sourceId)
      const sourceTitle = source ? approvedRecordTitle(source) : `Source record ${citation.sourceId}`
      return <span className="citation-list__item" key={citation.key}><strong>{sourceTitle}</strong><small>{locatorText(citation.locator)}</small></span>
    })}
  </div>
}

function locatorText(locator: Record<string, string | number>): string {
  if (typeof locator.text === 'string') return locator.text
  if (typeof locator.book === 'string') return `${locator.book} ${locator.chapter ?? ''}:${locator.verseStart ?? ''}${locator.verseEnd ? `–${locator.verseEnd}` : ''}`
  if (typeof locator.articleTitle === 'string') return `${locator.articleTitle}${locator.paragraph ? `, paragraph ${locator.paragraph}` : ''}`
  if (typeof locator.publicationTitle === 'string') return `${locator.publicationTitle}${locator.section ? `, ${locator.section}` : ''}${locator.page ? `, page ${locator.page}` : ''}`
  if (typeof locator.timestamp === 'string') return locator.timestamp
  return 'Source locator recorded'
}

function FamilySection({ title, relations, personId, records, emptyMessage }: { title: string; relations: FamilyRelation[]; personId: string; records: PublicRecord[]; emptyMessage: string }) {
  return <section className="profile-family-section"><div className="profile-section-heading"><h3>{title}</h3><span>{relations.length}</span></div>
    {relations.length ? <div className="profile-relationship-list">{relations.map((relation) => <RelationshipCard key={relation.id} relation={relation} personId={personId} records={records} />)}</div> : <p className="profile-no-fact">{emptyMessage}</p>}
  </section>
}

function linkedRecords(records: PublicRecord[], personId: string, kinds: string[], predicates: string[]): { record: PublicRecord; claimId: string }[] {
  const matches: { record: PublicRecord; claimId: string }[] = []
  for (const record of records) {
    if (!kinds.includes(record.kind)) continue
    for (const claim of record.approvedClaims) {
      if (!predicates.includes(claim.predicate) || claim.valueType !== 'entity-reference' || !claim.value || typeof claim.value !== 'object') continue
      if ((claim.value as { entityId?: unknown }).entityId === personId) matches.push({ record, claimId: claim.id })
    }
  }
  return [...new Map(matches.map((match) => [match.record.id, match])).values()]
}

function AssociationSection({ title, items, records }: { title: string; items: { record: PublicRecord; claimId: string }[]; records: PublicRecord[] }) {
  if (!items.length) return null
  return <section className="profile-associations"><div className="profile-section-heading"><h3>{title}</h3><span>{items.length}</span></div><div className="profile-association-grid">
    {items.map(({ record, claimId }) => {
      const claim = record.approvedClaims.find((item) => item.id === claimId)
      const content = <><span>{record.kind.replaceAll('-', ' ')}</span><strong>{approvedRecordTitle(record)}</strong><small>Approved linked record</small>{claim && <CitationList claims={[claim]} records={records} compact />}</>
      return record.kind === 'event'
        ? <a className="profile-association" key={record.id} href={`#/timeline/${record.id}`}>{content}</a>
        : <article className="profile-association" key={record.id}>{content}</article>
    })}
  </div></section>
}

function ProfileFact({ claim, records }: { claim: PublicRecord['approvedClaims'][number]; records: PublicRecord[] }) {
  let value: string | null = null
  if (claim.valueType === 'date') value = approvedDateLabel(claim.value)
  else if (claim.valueType === 'text' && typeof claim.value === 'string') value = claim.value
  else if (claim.valueType === 'number' && typeof claim.value === 'number') value = claim.value.toLocaleString('en-US')
  else if (claim.valueType === 'boolean' && typeof claim.value === 'boolean') value = claim.value ? 'Yes' : 'No'
  else if (claim.valueType === 'entity-reference' && claim.value && typeof claim.value === 'object') {
    const id = (claim.value as { entityId?: unknown }).entityId
    const target = typeof id === 'string' ? records.find((record) => record.id === id) : undefined
    value = target ? approvedRecordTitle(target) : null
  } else if (claim.valueType === 'structured' && claim.predicate === 'lifespan' && claim.value && typeof claim.value === 'object') {
    const years = (claim.value as { years?: unknown }).years
    if (typeof years === 'number') value = `${years.toLocaleString('en-US')} years`
  }
  if (!value) return null
  return <article className="profile-fact"><span>{claim.predicate.replaceAll('-', ' ')}</span><strong>{value}</strong><small>{claim.certainty} · {claim.evidenceType}</small><CitationList claims={[claim]} records={records} compact /></article>
}

function scriptureReferences(person: PublicRecord): string[] {
  const references = person.approvedClaims.flatMap((claim) => claim.sources.flatMap((source) => {
    const locator = source.locator
    if (locator.type !== 'scripture' || typeof locator.book !== 'string') return []
    return [`${locator.book} ${locator.chapter ?? ''}:${locator.verseStart ?? ''}${locator.verseEnd ? `–${locator.verseEnd}` : ''}`]
  }))
  return [...new Set(references)]
}

function hasTimelinePosition(person: PublicRecord, records: PublicRecord[]): boolean {
  const lifeStart = approvedClaim(person, 'life-start')
  const lifeStartData = (person.data as { lifeStart?: { kind?: string; eventId?: string } }).lifeStart
  const eventId = lifeStart?.valueType === 'entity-reference' && lifeStart.value && typeof lifeStart.value === 'object'
    ? (lifeStart.value as { entityId?: unknown }).entityId : undefined
  const lifeStartKind = lifeStart?.valueType === 'text' && typeof lifeStart.value === 'string'
    ? lifeStart.value
    : typeof eventId === 'string' && lifeStartData?.eventId === eventId ? lifeStartData.kind : undefined
  if (!(lifeStartKind === 'creation' || lifeStartKind === 'other') && person.approvedClaims.some((claim) => claim.predicate === 'birth-date' && claim.valueType === 'date' && isCalendarValue(claim.value))) return true
  if (person.approvedClaims.some((claim) => claim.predicate === 'death-date' && claim.valueType === 'date' && isCalendarValue(claim.value))) return true
  if (lifeStart?.valueType === 'entity-reference' && lifeStart.value && typeof lifeStart.value === 'object') {
    const event = typeof eventId === 'string' ? records.find((record) => record.kind === 'event' && record.id === eventId) : undefined
    return Boolean(event?.approvedClaims.some((claim) => ['event-date', 'date'].includes(claim.predicate) && claim.valueType === 'date' && isCalendarValue(claim.value)))
  }
  return false
}

export function PersonProfile({ person, records }: { person: PublicRecord; records: PublicRecord[] }) {
  const graph = useMemo(() => buildFamilyGraph(records), [records])
  const name = personName(person)
  const aliases = alternativeNames(person)
  const description = approvedClaim(person, 'description')
  const family = familyConnections(graph, person.id)
  const relativesByRole = (role: string) => family.filter((relation) => relation.role === role)
  const parents = family.filter((relation) => relation.role === 'parent-child' && relation.toId === person.id)
  const children = family.filter((relation) => relation.role === 'parent-child' && relation.fromId === person.id)
  const grandparents = family.filter((relation) => relation.role === 'grandparent' && relation.toId === person.id)
  const grandchildren = family.filter((relation) => relation.role === 'grandparent' && relation.fromId === person.id)
  const spouses = relativesByRole('spouse')
  const siblings = relativesByRole('sibling')
  const others = relativesByRole('other')
  const lifeStart = approvedClaim(person, 'life-start')
  const lifeStartType = lifeStart?.valueType === 'text' && typeof lifeStart.value === 'string' ? lifeStart.value : undefined
  const events = linkedRecords(records, person.id, ['event'], ['person', 'person-reference', 'related-person', 'participant', 'associated-person'])
  const books = linkedRecords(records, person.id, ['book'], ['writer', 'author', 'person', 'associated-person'])
  const places = linkedRecords(records, person.id, ['place'], ['person', 'associated-person', 'located-person'])
  const periods = linkedRecords(records, person.id, ['period'], ['historical-person', 'person', 'associated-person'])
  const references = scriptureReferences(person)
  const knownFactPredicates = new Set(['name', 'title', 'description', 'alternative-name', 'alternate-name', 'alias', 'also-known-as', 'alternative-names', 'aliases', 'life-start', 'birth-date', 'death-date', 'lifespan', 'age-at-death'])
  const otherClaims = person.approvedClaims.filter((claim) => !knownFactPredicates.has(claim.predicate))
  const creationEventId = lifeStart?.valueType === 'entity-reference' && lifeStart.value && typeof lifeStart.value === 'object' ? (lifeStart.value as { entityId?: string }).entityId : undefined
  const creationEvent = creationEventId ? records.find((record) => record.kind === 'event' && record.id === creationEventId) : undefined
  const lifeStartData = (person.data as { lifeStart?: { kind?: string; eventId?: string } }).lifeStart
  const verifiedLifeStartKind = creationEvent && lifeStartData?.eventId === creationEvent.id ? lifeStartData.kind : lifeStartType
  const suppressedBirth = verifiedLifeStartKind === 'creation' || verifiedLifeStartKind === 'other'
  const profileClaims = person.approvedClaims.filter((claim) => !['name', 'title', 'description', 'alternative-name', 'alternate-name', 'alias', 'also-known-as', 'alternative-names', 'aliases'].includes(claim.predicate))
  const visibleProfileClaims = profileClaims.filter((claim) => !(suppressedBirth && claim.predicate === 'birth-date') && (claim.predicate !== 'life-start' || !creationEvent))
  const lifeStartDateClaim = creationEvent?.approvedClaims.find((claim) => ['event-date', 'date'].includes(claim.predicate))

  return <article className="person-profile">
    <div className="person-profile__hero">
      <ArtworkPlaceholder label={`Portrait placeholder · ${name}`} className="person-profile__art" />
      <div className="person-profile__identity"><span className="eyebrow"><span />APPROVED PERSON PROFILE</span><h2>{name}</h2>
        {aliases.length > 0 && <p className="person-profile__aliases"><span>Also known as</span>{aliases.map((alias) => <i key={alias}>{alias}</i>)}</p>}
        {description?.valueType === 'text' && typeof description.value === 'string' && <p className="person-profile__summary">{description.value}</p>}
        {verifiedLifeStartKind && <p className="person-profile__life-start">Life start: <strong>{verifiedLifeStartKind === 'creation' ? 'Creation' : verifiedLifeStartKind === 'birth' ? 'Birth' : verifiedLifeStartKind}</strong>{creationEvent && <span> · {approvedRecordTitle(creationEvent)}</span>}</p>}
        <div className="person-profile__actions">
          <a className="button button--gold" href={`#/family-tree/${person.id}`}><Icon name="family" size={17} />Explore family</a>
          {hasTimelinePosition(person, records) && <a className="person-timeline-link" href={`#/timeline/${person.id}`}><Icon name="timeline" size={17} />View on timeline</a>}
        </div>
      </div>
    </div>
    <div className="person-profile__body">
      {(visibleProfileClaims.length > 0 || lifeStartDateClaim) && <section className="profile-facts-section"><div className="profile-section-heading"><h3>Approved life and identity facts</h3><span>{visibleProfileClaims.length + (lifeStartDateClaim ? 1 : 0)}</span></div><div className="profile-facts-grid">{lifeStartDateClaim && <ProfileFact key={lifeStartDateClaim.id} claim={{ ...lifeStartDateClaim, predicate: 'creation-date' }} records={records} />}{visibleProfileClaims.map((claim) => <ProfileFact key={claim.id} claim={claim} records={records} />)}</div></section>}
      <div className="profile-family-grid">
        <FamilySection title="Parents and guardians" relations={parents} personId={person.id} records={records} emptyMessage="No parent or guardian relationship is approved for public display." />
        <FamilySection title="Grandparents" relations={grandparents} personId={person.id} records={records} emptyMessage="No grandparent relationship is approved for public display." />
        <FamilySection title="Spouses" relations={spouses} personId={person.id} records={records} emptyMessage="No spouse relationship is approved for public display." />
        <FamilySection title="Siblings" relations={siblings} personId={person.id} records={records} emptyMessage="No sibling relationship is approved for public display." />
        <FamilySection title="Children" relations={children} personId={person.id} records={records} emptyMessage="No child relationship is approved for public display." />
        <FamilySection title="Grandchildren" relations={grandchildren} personId={person.id} records={records} emptyMessage="No grandchild relationship is approved for public display." />
        {others.length > 0 && <FamilySection title="Other identified relationships" relations={others} personId={person.id} records={records} emptyMessage="" />}
      </div>
      <div className="profile-association-sections">
        <AssociationSection title="Associated events" items={events} records={records} />
        <AssociationSection title="Associated Bible books" items={books} records={records} />
        <AssociationSection title="Historical periods" items={periods} records={records} />
        <AssociationSection title="Places and locations" items={places} records={records} />
        {references.length > 0 && <section className="profile-associations"><div className="profile-section-heading"><h3>Scripture references in approved claims</h3><span>{references.length}</span></div><div className="scripture-reference-list">{references.map((reference) => <span key={reference}>{reference}</span>)}</div></section>}
      </div>
      {otherClaims.length > 0 && <section className="profile-facts-section"><div className="profile-section-heading"><h3>Other approved claims</h3><span>{otherClaims.length}</span></div><div className="profile-facts-grid">{otherClaims.map((claim) => <ProfileFact key={claim.id} claim={claim} records={records} />)}</div></section>}
      <section className="profile-legend"><span className="profile-legend__heading">Relationship evidence</span><EvidencePill relation={{ evidenceType: 'biblical-statement', certainty: 'established' } as FamilyRelation} /><EvidencePill relation={{ evidenceType: 'biblical-calculation', certainty: 'approximate' } as FamilyRelation} /><p>Each displayed connection comes from its own approved relationship record and approved relationship claim.</p></section>
      {graph.warnings.length > 0 && <div className="family-integrity-warning" role="status"><strong>Some approved relationship records are hidden pending review.</strong><span>Conflicting sibling degrees or biological parent roles were detected. No one relationship was selected automatically.</span></div>}
    </div>
  </article>
}

function familyTypeClass(relation: FamilyRelation): string {
  if (relation.role === 'sibling') return relation.siblingDegree === 'full' ? 'full-sibling' : 'half-sibling'
  if (relation.role === 'spouse') return 'spouse'
  if (relation.type === 'adoptive-parent' || relation.type === 'adopted-child') return 'adoptive'
  if (relation.type === 'guardian' || relation.type === 'ward') return 'guardian'
  if (relation.role === 'grandparent') return 'grandparent'
  if (relation.role === 'parent-child') return 'parent'
  return 'other'
}

function FamilyNodeCard({ node, relation, personId, focus }: { node: FamilyNode; relation: FamilyRelation; personId: string; focus: (id: string) => void }) {
  return <article className={`tree-node tree-node--${familyTypeClass(relation)}${node.anonymous ? ' tree-node--anonymous' : ''}`}>
    <FamilyPersonLink node={node} />
    <span className="tree-node__relation">{relationLabelFor(relation, personId)}</span>
    <EvidencePill relation={relation} />
    {node.personId && <button type="button" className="tree-node__focus" onClick={() => focus(node.personId!)}>Center tree here</button>}
  </article>
}

function TreeGroup({ graph, title, relations, personId, direction, focus, expanded, toggle, depth = 0 }: {
  graph: FamilyGraph; title: string; relations: FamilyRelation[]; personId: string; direction: 'parent' | 'child' | 'none'; focus: (id: string) => void; expanded: Set<string>; toggle: (id: string) => void; depth?: number
}) {
  const [limit, setLimit] = useState(40)
  if (!relations.length) return null
  const visible = relations.slice(0, limit)
  return <section className={`tree-branch tree-branch--${direction}`}>
    <h4>{title}<span>{relations.length}</span></h4>
    <div className="tree-branch__nodes">{visible.map((relation) => {
      const node = familyRelationOtherEndpoint(relation, personId)
      if (!node) return null
      return <div className="tree-branch__item" key={relation.id}>
        <FamilyNodeCard node={node} relation={relation} personId={personId} focus={focus} />
        {direction !== 'none' && !node.anonymous && node.personId && depth < 4 && <>
          <button className="tree-node__expand" type="button" aria-expanded={expanded.has(node.personId)} onClick={() => toggle(node.personId!)}>{expanded.has(node.personId) ? '− Collapse branch' : direction === 'parent' ? '＋ Expand ancestors' : '＋ Expand descendants'}</button>
          {expanded.has(node.personId) && <TreeGroup graph={graph} title={direction === 'parent' ? `Ancestors of ${node.label}` : `Descendants of ${node.label}`} relations={direction === 'parent' ? parentLinks(graph, node.personId) : childLinks(graph, node.personId)} personId={node.personId} direction={direction} focus={focus} expanded={expanded} toggle={toggle} depth={depth + 1} />}
        </>}
      </div>
    })}</div>
    {relations.length > limit && <button type="button" className="tree-show-more" onClick={() => setLimit((value) => value + 40)}>Show 40 more ({relations.length - limit} remaining)</button>}
  </section>
}

export function FamilyTreeExplorer({ records, initialPersonId }: { records: PublicRecord[]; initialPersonId?: string }) {
  const graph = useMemo(() => buildFamilyGraph(records), [records])
  const [selectedId, setSelectedId] = useState(initialPersonId && graph.nodes.has(initialPersonId) ? initialPersonId : '')
  const [search, setSearch] = useState('')
  const [expandedAncestors, setExpandedAncestors] = useState<Set<string>>(() => new Set())
  const [expandedDescendants, setExpandedDescendants] = useState<Set<string>>(() => new Set())
  const [visibleCount, setVisibleCount] = useState(40)
  const [trail, setTrail] = useState<string[]>(() => initialPersonId && graph.nodes.has(initialPersonId) ? [initialPersonId] : [])
  const personOptions = graph.people.filter((person) => personName(person).toLocaleLowerCase().includes(search.trim().toLocaleLowerCase())).slice(0, visibleCount)
  const selected = graph.people.find((person) => person.id === selectedId)

  useEffect(() => {
    const nextId = initialPersonId && graph.nodes.has(initialPersonId) ? initialPersonId : ''
    setSelectedId(nextId)
    setTrail((current) => !nextId ? [] : current.at(-1) === nextId ? current : [...current, nextId])
    setExpandedAncestors(new Set())
    setExpandedDescendants(new Set())
  }, [initialPersonId, graph])

  const focus = (id: string) => {
    if (!graph.nodes.has(id) || !graph.nodes.get(id)?.personId) return
    setSelectedId(id)
    setTrail((current) => current.includes(id) ? current.slice(0, current.indexOf(id) + 1) : [...current, id])
    setExpandedAncestors(new Set())
    setExpandedDescendants(new Set())
    setSearch('')
    window.location.hash = `#/family-tree/${encodeURIComponent(id)}`
  }
  const toggleAncestor = (id: string) => setExpandedAncestors((current) => { const next = new Set(current); if (next.has(id)) next.delete(id); else next.add(id); return next })
  const toggleDescendant = (id: string) => setExpandedDescendants((current) => { const next = new Set(current); if (next.has(id)) next.delete(id); else next.add(id); return next })

  if (!graph.people.length) return <EmptyState title="No family tree is approved for public display yet" description="The tree uses only people and relationship records that are independently approved, with an approved relationship claim on every connection." />

  return <section className="family-tree-explorer">
    <div className="family-tree-toolbar"><div><span className="eyebrow"><span />RELATIONSHIPS BY SOURCE</span><h2>Family connections</h2><p>Connections are shown only when supported by their own approved relationship record.</p></div>
      <label className="family-tree-select"><span>Start with a person</span><input value={search || (selected ? personName(selected) : '')} onChange={(event) => { setSearch(event.target.value); setVisibleCount(40) }} placeholder="Search approved people" />
        {search && <div className="family-tree-select__options">{personOptions.map((person) => <button type="button" key={person.id} onClick={() => focus(person.id)}>{personName(person)}</button>)}{graph.people.length > personOptions.length && <button type="button" onClick={() => setVisibleCount((count) => count + 40)}>Load more matches</button>}</div>}
      </label>
    </div>
    {!selected ? <EmptyState title="Choose an approved person to begin" description="Search the directory above to open their supported parents, spouses, siblings, children, and other relationships." /> : <>
      <div className="family-tree-orientation"><a href="#/people">People directory</a>{trail.filter((id) => graph.people.some((person) => person.id === id)).map((id, index) => { const person = graph.people.find((item) => item.id === id)!; return <span className="family-tree-orientation__crumb" key={`${id}-${index}`}><span>›</span><button type="button" onClick={() => focus(id)}>{personName(person)}</button></span> })}<a href={`#/people/${selected.id}`}>Open profile</a></div>
      {graph.warnings.length > 0 && <div className="family-integrity-warning" role="status"><strong>Some approved relationships are hidden due to conflicting claims.</strong><span>Conflicts are left for human review; the explorer does not choose which relationship is correct.</span></div>}
      <div className="family-tree-canvas" tabIndex={0} aria-label={`Interactive family tree centered on ${personName(selected)}`}>
        <div className="family-tree-level family-tree-level--ancestors">
          <TreeGroup graph={graph} title="Parents, guardians & ancestors" relations={parentLinks(graph, selected.id)} personId={selected.id} direction="parent" focus={focus} expanded={expandedAncestors} toggle={toggleAncestor} />
        </div>
        <div className="family-tree-level family-tree-level--focus">
          <div className="family-tree-focus-card"><span className="eyebrow"><span />CURRENT FOCUS</span><FamilyPersonLink node={{ id: selected.id, personId: selected.id, label: personName(selected) }} /><a href={`#/people/${selected.id}`}>Open full profile <Icon name="arrow" size={15} /></a></div>
          <div className="family-tree-peer-grid">
            <TreeGroup graph={graph} title="Spouses" relations={spouseLinks(graph, selected.id)} personId={selected.id} direction="parent" focus={focus} expanded={expandedAncestors} toggle={toggleAncestor} />
            <TreeGroup graph={graph} title="Full and half siblings" relations={siblingLinks(graph, selected.id)} personId={selected.id} direction="parent" focus={focus} expanded={expandedAncestors} toggle={toggleAncestor} />
          </div>
        </div>
        <div className="family-tree-level family-tree-level--descendants">
          <TreeGroup graph={graph} title="Children & descendants" relations={childLinks(graph, selected.id)} personId={selected.id} direction="child" focus={focus} expanded={expandedDescendants} toggle={toggleDescendant} />
        </div>
        {otherFamilyLinks(graph, selected.id).length > 0 && <div className="family-tree-other"><TreeGroup graph={graph} title="Other explicit relationships" relations={otherFamilyLinks(graph, selected.id)} personId={selected.id} direction="none" focus={focus} expanded={expandedDescendants} toggle={toggleDescendant} /></div>}
      </div>
      <div className="family-tree-legend"><span className="family-tree-legend__heading">Relationship key</span><i className="legend-rel legend-rel--parent" />Biological parent/child <i className="legend-rel legend-rel--adoptive" />Adoptive/guardian <i className="legend-rel legend-rel--grandparent" />Grandparent/descendant <i className="legend-rel legend-rel--spouse" />Spouse <i className="legend-rel legend-rel--full" />Full sibling <i className="legend-rel legend-rel--half" />Half-sibling <i className="legend-rel legend-rel--other" />Other explicit
        <EvidencePill relation={{ evidenceType: 'biblical-statement', certainty: 'established' } as FamilyRelation} /><EvidencePill relation={{ evidenceType: 'biblical-calculation', certainty: 'uncertain' } as FamilyRelation} />
      </div>
    </>}
  </section>
}
