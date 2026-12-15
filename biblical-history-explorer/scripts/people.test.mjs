import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { createRequire } from 'node:module'
import ts from 'typescript'
import { after } from 'node:test'

const testTempRoot = resolve('node_modules/.tmp')
mkdirSync(testTempRoot, { recursive: true })
const buildDir = mkdtempSync(join(testTempRoot, 'bhe-people-test-'))
writeFileSync(join(buildDir, 'package.json'), '{"type":"commonjs"}', 'utf8')
const compileFiles = [
  'src/timeline/chronology.ts', 'src/people/personData.ts', 'src/people/familyGraph.ts', 'src/people/directory.ts',
  'src/components/Icon.tsx', 'src/components/EmptyState.tsx', 'src/components/ArtworkPlaceholder.tsx', 'src/components/PeopleExplorer.tsx',
]
for (const sourcePath of compileFiles) {
  const outputPath = join(buildDir, sourcePath.replace(/^src\//, '').replace(/\.tsx?$/, '.js'))
  mkdirSync(resolve(outputPath, '..'), { recursive: true })
  const source = readFileSync(resolve(sourcePath), 'utf8')
  const compiled = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX } }).outputText
  writeFileSync(outputPath, compiled, 'utf8')
}
const require = createRequire(resolve('package.json'))
const { buildFamilyGraph, familyConnections } = require(join(buildDir, 'people/familyGraph.js'))
const { filterDirectoryPeople } = require(join(buildDir, 'people/directory.js'))
const React = require('react')
const { renderToStaticMarkup } = require('react-dom/server')
const { PeopleDirectory, PersonProfile, FamilyTreeExplorer } = require(join(buildDir, 'components/PeopleExplorer.js'))
after(() => rmSync(buildDir, { recursive: true, force: true }))

const source = { sourceId: 'source-fixture', locator: { type: 'scripture', book: 'Genesis', chapter: 4, verseStart: 1 } }
const claim = (id, predicate, valueType, value, status = 'approved', evidenceType = 'biblical-statement') => ({
  id, subject: 'fixture', predicate, valueType, value, certainty: 'established', evidenceType, researchStatus: status,
  approval: status === 'approved' ? { reviewer: 'fixture', date: '2026-12-01' } : undefined, sources: [source],
})
const person = (id, name, extraClaims = [], status = 'approved', data = {}) => {
  const claims = [claim(`${id}-name`, 'name', 'text', name), ...extraClaims]
  return { schemaVersion: '1.0.0', kind: 'person', id, researchStatus: status, claims, data, approval: { reviewer: 'fixture', date: '2026-12-01' }, approvedClaims: claims.filter((item) => item.researchStatus === 'approved') }
}
const relationship = (id, type, endpoints, status = 'approved', claimStatus = 'approved', evidenceType = 'biblical-statement') => {
  const claims = [claim(`${id}-type`, 'relationship-type', 'text', type, claimStatus, evidenceType)]
  return { schemaVersion: '1.0.0', kind: 'relationship', id, researchStatus: status, claims, data: { type, endpoints }, approval: { reviewer: 'fixture', date: '2026-12-01' }, approvedClaims: claims.filter((item) => item.researchStatus === 'approved') }
}
const anonymous = (identityStatus = 'unnamed') => ({ anonymous: true, identityStatus })
const ids = (record) => record.approvedClaims.filter((item) => item.predicate === 'name').map((item) => item.value)

test('directory searches approved primary and alternative names and applies filters and sorting', () => {
  const adam = person('adam', 'Adam', [claim('adam-alias', 'alternative-name', 'text', 'First man'), claim('adam-date', 'birth-date', 'date', { kind: 'exact', year: -4026 })])
  const eve = person('eve', 'Eve')
  const link = relationship('adam-eve', 'husband', [{ entityId: 'adam' }, { entityId: 'eve' }])
  const graph = buildFamilyGraph([adam, eve, link])
  assert.deepEqual(filterDirectoryPeople([adam, eve], graph, 'first man').map((item) => item.id), ['adam'])
  assert.deepEqual(filterDirectoryPeople([adam, eve], graph, '', 'family').map((item) => item.id), ['adam', 'eve'])
  assert.deepEqual(filterDirectoryPeople([adam, eve], graph, '', 'dates').map((item) => item.id), ['adam'])
  assert.deepEqual(filterDirectoryPeople([eve, adam], graph, '', 'all', 'name-desc').map((item) => ids(item)[0]), ['Eve', 'Adam'])
})

test('only approved records and approved claims enter profiles and family links', () => {
  const adam = person('adam', 'Adam', [claim('adam-alias-draft', 'alias', 'text', 'Hidden identity', 'draft')])
  const eve = person('eve', 'Eve')
  const draftPerson = person('draft-person', 'Hidden person', [], 'draft')
  const approvedRelationship = relationship('adam-eve', 'husband', [{ entityId: 'adam' }, { entityId: 'eve' }])
  const unapprovedRelationship = relationship('adam-hidden', 'biological-father', [{ entityId: 'adam' }, { entityId: 'draft-person' }])
  const records = [adam, eve, draftPerson, approvedRelationship, unapprovedRelationship]
  const graph = buildFamilyGraph(records)
  assert.equal(graph.people.length, 2)
  assert.deepEqual(graph.relations.map((item) => item.id), ['adam-eve'])
  const profile = renderToStaticMarkup(React.createElement(PersonProfile, { person: adam, records }))
  assert.match(profile, /Adam/)
  assert.doesNotMatch(profile, /Hidden identity|Hidden person/)
  const directory = renderToStaticMarkup(React.createElement(PeopleDirectory, { records }))
  assert.doesNotMatch(directory, /Hidden identity|Hidden person/)
})

test('relationship types preserve endpoint direction and every family role', () => {
  const cases = [
    ['biological-father', 'parent-child', 'a', 'b'], ['biological-mother', 'parent-child', 'a', 'b'],
    ['biological-son', 'parent-child', 'b', 'a'], ['biological-daughter', 'parent-child', 'b', 'a'],
    ['husband', 'spouse'], ['wife', 'spouse'], ['full-brother', 'sibling'], ['full-sister', 'sibling'],
    ['half-brother', 'sibling'], ['half-sister', 'sibling'], ['grandfather', 'grandparent', 'a', 'b'],
    ['grandmother', 'grandparent', 'a', 'b'], ['grandson', 'grandparent', 'b', 'a'], ['granddaughter', 'grandparent', 'b', 'a'],
    ['adoptive-parent', 'parent-child', 'a', 'b'], ['adopted-child', 'parent-child', 'b', 'a'],
    ['guardian', 'parent-child', 'a', 'b'], ['ward', 'parent-child', 'b', 'a'], ['other-family', 'other'], ['other', 'other'],
  ]
  cases.forEach(([type, role, from, to], index) => {
    const graph = buildFamilyGraph([person('a', 'Person A'), person('b', 'Person B'), relationship(`relation-${index}`, type, [{ entityId: 'a' }, { entityId: 'b' }])])
    const result = graph.relations[0]
    assert.equal(result.type, type)
    assert.equal(result.role, role)
    if (from) assert.equal(result.fromId, from)
    if (to) assert.equal(result.toId, to)
    assert.equal(result.claim.sources.length, 1)
  })
})

test('anonymous endpoints stay anonymous; multiple spouses, full and half siblings remain distinct', () => {
  const root = person('root', 'Root')
  const named = person('named', 'Named')
  const full = person('full', 'Full sibling')
  const half = person('half', 'Half sibling')
  const records = [root, named, full, half,
    relationship('unnamed-spouse', 'wife', [{ anonymous: true, identityStatus: 'unnamed' }, { entityId: 'root' }]),
    relationship('spouse-one', 'husband', [{ entityId: 'root' }, { entityId: 'named' }]),
    relationship('spouse-two', 'wife', [{ entityId: 'root' }, { anonymous: true, identityStatus: 'unidentified' }]),
    relationship('full-sibling', 'full-brother', [{ entityId: 'root' }, { entityId: 'full' }]),
    relationship('half-sibling', 'half-sister', [{ entityId: 'root' }, { entityId: 'half' }]),
  ]
  const graph = buildFamilyGraph(records)
  assert.equal(familyConnections(graph, 'root').filter((item) => item.role === 'spouse').length, 3)
  assert.deepEqual(familyConnections(graph, 'root').filter((item) => item.role === 'sibling').map((item) => item.siblingDegree).sort(), ['full', 'half'])
  assert.equal(graph.warnings.length, 0)
  assert.equal([...graph.nodes.values()].filter((node) => node.anonymous).length, 2)
  const markup = renderToStaticMarkup(React.createElement(FamilyTreeExplorer, { records, initialPersonId: 'root' }))
  assert.match(markup, /Unnamed individual/)
  assert.match(markup, /Identity is not specified/)
  assert.doesNotMatch(markup, /unidentified/)
})

test('a person is not inferred as a sibling merely because they share a parent', () => {
  const parent = person('parent', 'Parent')
  const childA = person('child-a', 'Child A')
  const childB = person('child-b', 'Child B')
  const graph = buildFamilyGraph([parent, childA, childB,
    relationship('parent-a', 'biological-father', [{ entityId: 'parent' }, { entityId: 'child-a' }]),
    relationship('parent-b', 'biological-father', [{ entityId: 'parent' }, { entityId: 'child-b' }]),
  ])
  assert.equal(familyConnections(graph, 'child-a').some((item) => item.role === 'sibling'), false)
})

test('conflicting full/half or father/mother assertions are warned and hidden for review', () => {
  const parent = person('parent', 'Parent')
  const child = person('child', 'Child')
  const graph = buildFamilyGraph([parent, child,
    relationship('father-assertion', 'biological-father', [{ entityId: 'parent' }, { entityId: 'child' }]),
    relationship('mother-assertion', 'biological-mother', [{ entityId: 'parent' }, { entityId: 'child' }]),
  ])
  assert.equal(graph.relations.length, 0)
  assert.equal(graph.warnings.length, 1)
})

test('profile and family tree render incomplete information, source references and navigation without assumptions', () => {
  const parent = person('parent', 'Parent')
  const child = person('child', 'Child', [claim('child-creation', 'life-start', 'entity-reference', { entityId: 'creation-event' }), claim('child-date', 'birth-date', 'date', { kind: 'exact', year: -1 })], 'approved', { lifeStart: { kind: 'creation', eventId: 'creation-event' } })
  const creationEvent = { schemaVersion: '1.0.0', kind: 'event', id: 'creation-event', researchStatus: 'approved', claims: [claim('creation-title', 'title', 'text', 'Creation event'), claim('creation-date', 'event-date', 'date', { kind: 'approximate', year: -4026, basis: 'about' })], data: {}, approvedClaims: [claim('creation-title', 'title', 'text', 'Creation event'), claim('creation-date', 'event-date', 'date', { kind: 'approximate', year: -4026, basis: 'about' })] }
  const dated = person('dated', 'Dated person', [claim('dated-birth', 'birth-date', 'date', { kind: 'exact', year: -1 })])
  const records = [parent, child, creationEvent, dated, relationship('parent-child', 'biological-father', [{ entityId: 'parent' }, { entityId: 'child' }])]
  const profile = renderToStaticMarkup(React.createElement(PersonProfile, { person: child, records }))
  assert.match(profile, /Life start: <strong>Creation<\/strong>/)
  assert.match(profile, /creation date/i)
  assert.match(profile, /About 4,026 BCE/)
  assert.doesNotMatch(profile, /birth date/)
  assert.match(profile, /Genesis 4:1/)
  assert.match(profile, /Explore family/)
  assert.match(profile, /View on timeline/)
  const datedProfile = renderToStaticMarkup(React.createElement(PersonProfile, { person: dated, records }))
  assert.match(datedProfile, /View on timeline/)
  assert.match(datedProfile, /-1|1 BCE/)
  const empty = renderToStaticMarkup(React.createElement(PeopleDirectory, { records: [] }))
  assert.match(empty, /No people are approved for public display yet/)
})

test('large family trees keep the initial branch bounded and expose expansion controls', () => {
  const root = person('root', 'Root')
  const children = Array.from({ length: 100 }, (_, index) => person(`child-${index}`, `Child ${index}`))
  const relations = children.map((child) => relationship(`child-link-${child.id}`, 'biological-daughter', [{ entityId: child.id }, { entityId: 'root' }]))
  const markup = renderToStaticMarkup(React.createElement(FamilyTreeExplorer, { records: [root, ...children, ...relations], initialPersonId: 'root' }))
  assert.match(markup, /Children &amp; descendants/)
  assert.match(markup, /Show 40 more/)
  assert.equal((markup.match(/Center tree here/g) ?? []).length, 40)
})
