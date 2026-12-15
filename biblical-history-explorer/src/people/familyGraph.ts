import type { PublicRecord, ResearchClaim } from '../data/catalog'
import { publicRecordsOnly } from '../timeline/chronology'
import { approvedClaim, personName } from './personData'

export type RelationshipType =
  | 'biological-father' | 'biological-mother' | 'biological-son' | 'biological-daughter'
  | 'husband' | 'wife' | 'full-brother' | 'full-sister' | 'half-brother' | 'half-sister'
  | 'grandfather' | 'grandmother' | 'grandson' | 'granddaughter'
  | 'adoptive-parent' | 'adopted-child' | 'guardian' | 'ward' | 'other-family' | 'other'

export type FamilyRole = 'parent-child' | 'grandparent' | 'spouse' | 'sibling' | 'other'

export type FamilyNode = {
  id: string
  label: string
  personId?: string
  identityStatus?: 'unnamed' | 'unidentified' | 'unknown'
  anonymous?: true
}

export type FamilyRelation = {
  id: string
  type: RelationshipType
  label: string
  role: FamilyRole
  endpoints: [FamilyNode, FamilyNode]
  fromId?: string
  toId?: string
  siblingDegree?: 'full' | 'half'
  evidenceType: ResearchClaim['evidenceType']
  certainty: ResearchClaim['certainty']
  note?: string
  claim: ResearchClaim
}

export type FamilyGraph = {
  people: PublicRecord[]
  nodes: Map<string, FamilyNode>
  relations: FamilyRelation[]
  adjacency: Map<string, FamilyRelation[]>
  warnings: string[]
}

const relationTypes = new Set<RelationshipType>([
  'biological-father', 'biological-mother', 'biological-son', 'biological-daughter',
  'husband', 'wife', 'full-brother', 'full-sister', 'half-brother', 'half-sister',
  'grandfather', 'grandmother', 'grandson', 'granddaughter', 'adoptive-parent', 'adopted-child',
  'guardian', 'ward', 'other-family', 'other',
])

const parentFirstTypes = new Set<RelationshipType>(['biological-father', 'biological-mother', 'adoptive-parent', 'guardian', 'grandfather', 'grandmother'])
const childFirstTypes = new Set<RelationshipType>(['biological-son', 'biological-daughter', 'adopted-child', 'ward', 'grandson', 'granddaughter'])
const grandparentTypes = new Set<RelationshipType>(['grandfather', 'grandmother', 'grandson', 'granddaughter'])
const siblingTypes = new Set<RelationshipType>(['full-brother', 'full-sister', 'half-brother', 'half-sister'])
const fullSiblingTypes = new Set<RelationshipType>(['full-brother', 'full-sister'])
function endpointNode(endpoint: unknown, relationId: string, index: number, peopleById: Map<string, PublicRecord>): FamilyNode | undefined {
  if (!endpoint || typeof endpoint !== 'object') return undefined
  const value = endpoint as Record<string, unknown>
  if (typeof value.entityId === 'string') {
    const person = peopleById.get(value.entityId)
    return person ? { id: person.id, personId: person.id, label: personName(person) } : undefined
  }
  if (value.anonymous === true && ['unnamed', 'unidentified', 'unknown'].includes(String(value.identityStatus))) {
    const status = value.identityStatus as FamilyNode['identityStatus']
    const label = status === 'unnamed' ? 'Unnamed individual' : status === 'unidentified' ? 'Unidentified individual' : 'Unknown individual'
    return { id: `anonymous:${relationId}:${index}`, anonymous: true, identityStatus: status, label }
  }
  return undefined
}

function relationLabel(type: RelationshipType, labelClaim?: ResearchClaim): string {
  if ((type === 'other' || type === 'other-family') && labelClaim?.valueType === 'text' && typeof labelClaim.value === 'string') return labelClaim.value
  const labels: Record<RelationshipType, string> = {
    'biological-father': 'Biological father', 'biological-mother': 'Biological mother',
    'biological-son': 'Biological son', 'biological-daughter': 'Biological daughter',
    husband: 'Husband', wife: 'Wife', 'full-brother': 'Full brother', 'full-sister': 'Full sister',
    'half-brother': 'Half-brother', 'half-sister': 'Half-sister', grandfather: 'Grandfather',
    grandmother: 'Grandmother', grandson: 'Grandson', granddaughter: 'Granddaughter',
    'adoptive-parent': 'Adoptive parent', 'adopted-child': 'Adopted child', guardian: 'Guardian', ward: 'Ward',
    'other-family': 'Other family relationship', other: 'Other relationship',
  }
  return labels[type]
}

function makeRelation(record: PublicRecord, peopleById: Map<string, PublicRecord>): FamilyRelation | undefined {
  const data = record.data as { type?: unknown; typeLabel?: unknown; endpoints?: unknown[] }
  if (typeof data.type !== 'string' || !relationTypes.has(data.type as RelationshipType) || !Array.isArray(data.endpoints) || data.endpoints.length !== 2) return undefined
  const type = data.type as RelationshipType
  const claim = approvedClaim(record, 'relationship-type')
  if (!claim || claim.valueType !== 'text' || claim.value !== type) return undefined
  const endpoints = [endpointNode(data.endpoints[0], record.id, 0, peopleById), endpointNode(data.endpoints[1], record.id, 1, peopleById)]
  if (!endpoints[0] || !endpoints[1] || endpoints[0].id === endpoints[1].id) return undefined
  const first = endpoints[0]
  const second = endpoints[1]
  let role: FamilyRole = 'other'
  let fromId: string | undefined
  let toId: string | undefined
  if (parentFirstTypes.has(type)) {
    role = grandparentTypes.has(type) ? 'grandparent' : 'parent-child'
    fromId = first.id
    toId = second.id
  } else if (childFirstTypes.has(type)) {
    role = grandparentTypes.has(type) ? 'grandparent' : 'parent-child'
    fromId = second.id
    toId = first.id
  } else if (type === 'husband' || type === 'wife') role = 'spouse'
  else if (siblingTypes.has(type)) role = 'sibling'

  const labelClaim = approvedClaim(record, 'relationship-label', 'relationship-description')
  return {
    id: record.id,
    type,
    label: relationLabel(type, labelClaim),
    role,
    endpoints: [first, second],
    fromId,
    toId,
    siblingDegree: siblingTypes.has(type) ? fullSiblingTypes.has(type) ? 'full' : 'half' : undefined,
    evidenceType: claim.evidenceType,
    certainty: claim.certainty,
    note: claim.note,
    claim,
  }
}

function conflictKey(relation: FamilyRelation): { key: string; value: string } | undefined {
  if (!relation.fromId || !relation.toId) return undefined
  if (relation.role === 'sibling') {
    const pair = [relation.fromId, relation.toId].sort().join('|')
    return { key: `sibling:${pair}`, value: relation.siblingDegree ?? 'unknown' }
  }
  if (relation.role === 'parent-child' && (relation.type === 'biological-father' || relation.type === 'biological-mother')) {
    return { key: `biological-parent:${relation.fromId}>${relation.toId}`, value: relation.type.includes('father') || relation.type.includes('son') ? 'father' : 'mother' }
  }
  if (relation.role === 'parent-child' && (relation.type === 'biological-son' || relation.type === 'biological-daughter')) {
    return { key: `biological-child:${relation.fromId}>${relation.toId}`, value: relation.type === 'biological-son' ? 'son' : 'daughter' }
  }
  return undefined
}

export function buildFamilyGraph(inputRecords: PublicRecord[]): FamilyGraph {
  const records = publicRecordsOnly(inputRecords)
  const people = records.filter((record) => record.kind === 'person')
  const peopleById = new Map(people.map((person) => [person.id, person]))
  const nodes = new Map<string, FamilyNode>(people.map((person) => [person.id, { id: person.id, personId: person.id, label: personName(person) }]))
  const candidates = records.filter((record) => record.kind === 'relationship')
    .map((record) => makeRelation(record, peopleById)).filter((relation): relation is FamilyRelation => Boolean(relation))

  const grouped = new Map<string, FamilyRelation[]>()
  for (const relation of candidates) {
    const conflict = conflictKey(relation)
    if (conflict) grouped.set(conflict.key, [...(grouped.get(conflict.key) ?? []), relation])
  }
  const conflictedIds = new Set<string>()
  const warnings: string[] = []
  for (const relations of grouped.values()) {
    const values = new Set(relations.map((relation) => conflictKey(relation)?.value))
    if (values.size > 1) {
      relations.forEach((relation) => conflictedIds.add(relation.id))
      warnings.push(`Conflicting approved family relationship records were hidden (${relations.map((relation) => relation.id).join(', ')}).`)
    }
  }

  const approvedRelations = candidates.filter((relation) => !conflictedIds.has(relation.id))
  const adjacency = new Map<string, FamilyRelation[]>()
  for (const relation of approvedRelations) {
    relation.endpoints.forEach((node) => {
      if (node.anonymous) nodes.set(node.id, node)
      adjacency.set(node.id, [...(adjacency.get(node.id) ?? []), relation])
    })
  }
  return { people, nodes, relations: approvedRelations, adjacency, warnings }
}

export function familyConnections(graph: FamilyGraph, personId: string): FamilyRelation[] {
  return graph.adjacency.get(personId) ?? []
}

export function familyRelationOtherEndpoint(relation: FamilyRelation, personId: string): FamilyNode | undefined {
  return relation.endpoints.find((endpoint) => endpoint.id !== personId)
}

export function parentLinks(graph: FamilyGraph, personId: string): FamilyRelation[] {
  return familyConnections(graph, personId).filter((relation) => ['parent-child', 'grandparent'].includes(relation.role) && relation.toId === personId)
}

export function childLinks(graph: FamilyGraph, personId: string): FamilyRelation[] {
  return familyConnections(graph, personId).filter((relation) => ['parent-child', 'grandparent'].includes(relation.role) && relation.fromId === personId)
}

export function spouseLinks(graph: FamilyGraph, personId: string): FamilyRelation[] {
  return familyConnections(graph, personId).filter((relation) => relation.role === 'spouse')
}

export function siblingLinks(graph: FamilyGraph, personId: string): FamilyRelation[] {
  return familyConnections(graph, personId).filter((relation) => relation.role === 'sibling')
}

export function otherFamilyLinks(graph: FamilyGraph, personId: string): FamilyRelation[] {
  return familyConnections(graph, personId).filter((relation) => relation.role === 'other')
}
