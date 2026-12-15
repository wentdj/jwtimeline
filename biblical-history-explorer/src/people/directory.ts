import type { PublicRecord } from '../data/catalog'
import { familyConnections, type FamilyGraph } from './familyGraph'
import { alternativeNames, personName, approvedRecordTitle } from './personData'

export type PeopleFilter = 'all' | 'family' | 'dates'
export type PeopleSort = 'name-asc' | 'name-desc'

function hasCalendarDate(person: PublicRecord): boolean {
  return person.approvedClaims.some((claim) => {
    if (claim.valueType !== 'date' || !claim.value || typeof claim.value !== 'object') return false
    return ['exact', 'approximate', 'range', 'regnal'].includes(String((claim.value as Record<string, unknown>).kind))
  })
}

export function filterDirectoryPeople(people: PublicRecord[], graph: FamilyGraph, query = '', filter: PeopleFilter = 'all', sort: PeopleSort = 'name-asc'): PublicRecord[] {
  const normalized = query.trim().toLocaleLowerCase()
  return people.filter((person) => {
    const names = [personName(person), ...alternativeNames(person)].join(' ').toLocaleLowerCase()
    if (normalized && !names.includes(normalized)) return false
    if (filter === 'family' && familyConnections(graph, person.id).length === 0) return false
    if (filter === 'dates' && !hasCalendarDate(person)) return false
    return true
  }).sort((a, b) => {
    const order = personName(a).localeCompare(personName(b), undefined, { sensitivity: 'base' })
    return sort === 'name-asc' ? order : -order
  })
}

export function groupPeopleByPeriod(people: PublicRecord[], approvedPeriods: PublicRecord[]): { id: string; title: string; people: PublicRecord[] }[] {
  const periodById = new Map(approvedPeriods.filter((record) => record.kind === 'period').map((record) => [record.id, record]))
  const groups = new Map<string, { id: string; title: string; people: PublicRecord[] }>()
  for (const person of people) {
    const ids = person.approvedClaims.flatMap((claim) => {
      if (!['historical-period', 'timeline-period', 'period'].includes(claim.predicate) || claim.valueType !== 'entity-reference' || !claim.value || typeof claim.value !== 'object') return []
      const id = (claim.value as { entityId?: unknown }).entityId
      return typeof id === 'string' && periodById.has(id) ? [id] : []
    })
    const groupIds = ids.length ? [...new Set(ids)] : ['period-unspecified']
    for (const id of groupIds) {
      const period = periodById.get(id)
      const group = groups.get(id) ?? { id, title: period ? approvedRecordTitle(period) : 'Period not assigned', people: [] }
      if (!group.people.some((item) => item.id === person.id)) group.people.push(person)
      groups.set(id, group)
    }
  }
  return [...groups.values()].sort((a, b) => a.title.localeCompare(b.title))
}
