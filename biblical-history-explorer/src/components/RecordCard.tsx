import type { PublicRecord } from '../data/catalog'
import { summaryFor, titleFor } from '../data/catalog'
import { Icon } from './Icon'

const kindLabels: Record<string, string> = {
  event: 'Event',
  person: 'Person',
  relationship: 'Relationship',
  book: 'Bible book',
  period: 'Historical period',
  place: 'Place',
  prophecy: 'Prophecy',
  sequence: 'Sequence',
}

export function RecordCard({ record }: { record: PublicRecord }) {
  const summary = summaryFor(record)

  return (
    <article className="record-card">
      <div className="record-card__topline">
        <span className="record-card__kind">{kindLabels[record.kind] ?? 'Research'}</span>
        <span className="record-card__mark"><Icon name="arrow" size={16} /></span>
      </div>
      <h3>{titleFor(record)}</h3>
      {summary && <p>{summary}</p>}
    </article>
  )
}
