export type CalendarPoint = {
  year: number
  month?: number
  day?: number
  calendarSystem?: string
}

export type TimelineDate =
  | ({ kind: 'exact' } & CalendarPoint)
  | ({ kind: 'approximate'; basis: 'before' | 'after' | 'about'; toleranceYears?: number; originalExpression?: string } & CalendarPoint)
  | { kind: 'range'; start: CalendarPoint; end: CalendarPoint; originalExpression?: string }
  | { kind: 'unknown'; certainty: 'uncertain' | 'undetermined' }
  | { kind: 'relative'; sequenceId: string }
  | { kind: 'regnal'; kingId: string; regnalYear: number; countingSystem: string; calculationMethod: string; synchronisms: unknown[]; calculatedCalendarDate: TimelineDate; uncertainty: { certainty?: string; range?: { kind?: string; start?: CalendarPoint; end?: CalendarPoint } }; originalExpression: string }

export type DateInterval = { start: number; end: number; approximate: boolean; label: string }

function yearIndex(year: number): number {
  if (!Number.isInteger(year) || year === 0) throw new RangeError('Calendar years must be integers and cannot be zero.')
  return year < 0 ? year + 1 : year
}

export function yearFromIndex(index: number): number {
  return index <= 0 ? index - 1 : index
}

function pointPosition(point: CalendarPoint): number {
  const year = yearIndex(point.year)
  if (point.month === undefined) return year + 0.5
  const month = Math.min(12, Math.max(1, point.month))
  const day = point.day === undefined ? 0.5 : (Math.min(31, Math.max(1, point.day)) - 1) / 31
  return year + (month - 1 + day) / 12
}

function calendarLabel(point: CalendarPoint): string {
  const eraYear = Math.abs(point.year)
  const era = point.year < 0 ? 'BCE' : 'CE'
  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
  const date = point.month === undefined ? `${eraYear.toLocaleString('en-US')} ${era}`
    : point.day === undefined ? `${monthNames[point.month - 1]} ${eraYear.toLocaleString('en-US')} ${era}`
      : `${point.day} ${monthNames[point.month - 1]} ${eraYear.toLocaleString('en-US')} ${era}`
  return point.calendarSystem ? `${date} (${point.calendarSystem})` : date
}

export function dateInterval(value: TimelineDate): DateInterval | null {
  if (value.kind === 'unknown' || value.kind === 'relative') return null
  if (value.kind === 'regnal') {
    if (value.uncertainty?.range?.start && value.uncertainty.range.end) {
      return dateInterval({ kind: 'range', start: value.uncertainty.range.start, end: value.uncertainty.range.end })
    }
    return dateInterval(value.calculatedCalendarDate)
  }
  if (value.kind === 'range') {
    const start = pointPosition(value.start)
    const end = pointPosition(value.end)
    return {
      start: Math.min(start, end),
      end: Math.max(start, end),
      approximate: false,
      label: `${calendarLabel(value.start)} – ${calendarLabel(value.end)}`,
    }
  }

  const position = pointPosition(value)
  if (value.kind === 'approximate' && value.toleranceYears && value.toleranceYears > 0) {
    const centerIndex = yearIndex(value.year)
    const center = centerIndex + 0.5
    const start = value.basis === 'before' || value.basis === 'about' ? center - value.toleranceYears : center
    const end = value.basis === 'before' ? center : value.basis === 'after' || value.basis === 'about' ? center + value.toleranceYears : center
    return {
      start,
      end,
      approximate: true,
      label: value.originalExpression || `${value.basis === 'about' ? 'About' : value.basis === 'before' ? 'Before' : 'After'} ${calendarLabel(value)}`,
    }
  }
  return {
    start: position,
    end: position,
    approximate: value.kind === 'approximate',
    label: value.kind === 'approximate' ? value.originalExpression || `${value.basis === 'about' ? 'About' : value.basis === 'before' ? 'Before' : 'After'} ${calendarLabel(value)}` : calendarLabel(value),
  }
}

export function formatYearIndex(index: number): string {
  const year = yearFromIndex(Math.floor(index))
  return `${Math.abs(year).toLocaleString('en-US')} ${year < 0 ? 'BCE' : 'CE'}`
}

export function chooseTickStep(yearSpan: number): number {
  if (yearSpan <= 12) return 1
  if (yearSpan <= 40) return 5
  if (yearSpan <= 120) return 10
  if (yearSpan <= 500) return 50
  if (yearSpan <= 2000) return 100
  return 500
}

export function zoomLevel(current: number, direction: -1 | 1): number {
  return Math.min(8, Math.max(0.5, Number((current + direction * 0.5).toFixed(2))))
}

export function toggleMembership(current: ReadonlySet<string>, id: string): Set<string> {
  const next = new Set(current)
  if (next.has(id)) next.delete(id)
  else next.add(id)
  return next
}

export function preserveScrollCenter(scrollLeft: number, viewportWidth: number, oldContentWidth: number, newContentWidth: number): number {
  const centerRatio = oldContentWidth > 0 ? (scrollLeft + viewportWidth / 2) / oldContentWidth : 0.5
  return Math.max(0, Math.min(newContentWidth - viewportWidth, centerRatio * newContentWidth - viewportWidth / 2))
}

export function panScrollLeft(scrollLeft: number, delta: number, contentWidth: number, viewportWidth: number): number {
  return Math.max(0, Math.min(contentWidth - viewportWidth, scrollLeft + delta))
}

export function publicRecordsOnly<T extends { researchStatus: string; approvedClaims: { researchStatus: string }[] }>(records: T[]): T[] {
  return records.flatMap((record) => {
    if (record.researchStatus !== 'approved') return []
    const approvedClaims = record.approvedClaims.filter((claim) => claim.researchStatus === 'approved')
    return approvedClaims.length ? [{ ...record, approvedClaims } as T] : []
  })
}

