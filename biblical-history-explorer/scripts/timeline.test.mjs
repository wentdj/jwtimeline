import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { createRequire } from 'node:module'
import ts from 'typescript'
import { after } from 'node:test'

const testTempRoot = resolve('node_modules/.tmp')
mkdirSync(testTempRoot, { recursive: true })
const buildDir = mkdtempSync(join(testTempRoot, 'bhe-timeline-test-'))
writeFileSync(join(buildDir, 'package.json'), '{"type":"commonjs"}', 'utf8')
const compileFiles = [
  'src/timeline/chronology.ts', 'src/timeline/model.ts',
  'src/components/Icon.tsx', 'src/components/EmptyState.tsx', 'src/components/TimelineExplorer.tsx',
]
for (const sourcePath of compileFiles) {
  const outputPath = join(buildDir, sourcePath.replace(/^src\//, '').replace(/\.tsx?$/, '.js'))
  mkdirSync(resolve(outputPath, '..'), { recursive: true })
  const source = readFileSync(resolve(sourcePath), 'utf8')
  const compiled = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX } }).outputText
  writeFileSync(outputPath, compiled, 'utf8')
}
const require = createRequire(resolve('package.json'))
const chronology = require(join(buildDir, 'timeline/chronology.js'))
const modelFunctions = require(join(buildDir, 'timeline/model.js'))
const React = require('react')
const { renderToStaticMarkup } = require('react-dom/server')
const { TimelineExplorer } = require(join(buildDir, 'components/TimelineExplorer.js'))
const { dateInterval, formatYearIndex, panScrollLeft, preserveScrollCenter, publicRecordsOnly, toggleMembership, zoomLevel } = chronology
const { buildTimelineModel, periodChildren } = modelFunctions
after(() => rmSync(buildDir, { recursive: true, force: true }))

const locator = { type: 'scripture', book: 'Genesis', chapter: 1, verseStart: 1 }
const makeClaim = (id, predicate, valueType, value) => ({
  id, subject: 'fixture', predicate, valueType, value,
  certainty: 'established', evidenceType: 'biblical-statement', researchStatus: 'approved',
  approval: { reviewer: 'fixture', date: '2026-12-01' }, sources: [{ sourceId: 'fixture-source', locator }],
})
const makeRecord = (id, kind, claims, data = {}, researchStatus = 'approved') => ({
  schemaVersion: '1.0.0', kind, id, researchStatus, claims, data,
  approval: { reviewer: 'fixture', date: '2026-12-01' },
  approvedClaims: claims.filter((claim) => claim.researchStatus === 'approved'),
})

const creationEvent = makeRecord('event-created-person', 'event', [
  makeClaim('creation-name', 'title', 'text', 'A person is created'),
  makeClaim('creation-date', 'event-date', 'date', { kind: 'exact', year: -4026 }),
])
const relativeA = makeRecord('event-relative-a', 'event', [
  makeClaim('relative-a-name', 'title', 'text', 'Sequence event A'),
  makeClaim('relative-a-date', 'event-date', 'date', { kind: 'relative', sequenceId: 'sequence-fixture' }),
])
const relativeB = makeRecord('event-relative-b', 'event', [
  makeClaim('relative-b-name', 'title', 'text', 'Sequence event B'),
  makeClaim('relative-b-date', 'event-date', 'date', { kind: 'relative', sequenceId: 'sequence-fixture' }),
])
const unknownEvent = makeRecord('event-unknown', 'event', [
  makeClaim('unknown-name', 'title', 'text', 'Undated event'),
  makeClaim('unknown-date', 'event-date', 'date', { kind: 'unknown', certainty: 'undetermined' }),
])
const sequenceEdgeClaim = makeClaim('sequence-edge-claim', 'sequence-order', 'text', 'Event A precedes event B')
const sequence = makeRecord('sequence-fixture', 'sequence', [sequenceEdgeClaim], {
  sequenceType: 'historical',
  edges: [{ beforeId: 'event-relative-a', afterId: 'event-relative-b', claimId: 'sequence-edge-claim' }],
})
const createdPerson = makeRecord('person-created', 'person', [
  makeClaim('person-created-name', 'name', 'text', 'Created person'),
  makeClaim('person-created-life-start', 'life-start', 'entity-reference', { entityId: 'event-created-person' }),
  // Legacy birth dates may be present; creation must take its start from the linked creation event.
  makeClaim('person-created-birth-date', 'birth-date', 'date', { kind: 'exact', year: -4026 }),
  makeClaim('person-created-death-date', 'death-date', 'date', { kind: 'exact', year: -3096 }),
], { names: ['Created person'], lifeStart: { kind: 'creation', eventId: 'event-created-person' } })
const incompletePerson = makeRecord('person-incomplete', 'person', [
  makeClaim('person-incomplete-name', 'name', 'text', 'Person with unknown birth'),
  makeClaim('person-incomplete-life-start', 'life-start', 'entity-reference', { entityId: 'event-unknown' }),
  makeClaim('person-incomplete-birth', 'birth-date', 'date', { kind: 'unknown', certainty: 'undetermined' }),
  makeClaim('person-incomplete-death', 'death-date', 'date', { kind: 'approximate', year: 75, basis: 'about' }),
], { names: ['Person with unknown birth'], lifeStart: { kind: 'birth', eventId: 'event-unknown' } })
const period = makeRecord('period-fixture', 'period', [
  makeClaim('period-name', 'name', 'text', 'Fixture period'),
  makeClaim('period-start-date', 'start-date', 'date', { kind: 'exact', year: -20 }),
  makeClaim('period-end-date', 'end-date', 'date', { kind: 'exact', year: 20 }),
])
const linkedEvent = makeRecord('event-in-period', 'event', [
  makeClaim('event-in-period-title', 'title', 'text', 'Linked event'),
  makeClaim('event-in-period-date', 'event-date', 'date', { kind: 'range', start: { year: -5 }, end: { year: 5 } }),
  makeClaim('event-period-link', 'historical-period', 'entity-reference', { entityId: 'period-fixture' }),
])

test('BCE/CE indices skip year zero and keep 1 BCE immediately before 1 CE', () => {
  const oneBce = dateInterval({ kind: 'exact', year: -1 })
  const oneCe = dateInterval({ kind: 'exact', year: 1 })
  assert.equal(oneBce.start, 0.5)
  assert.equal(oneCe.start, 1.5)
  assert.equal(oneCe.start - oneBce.start, 1)
  assert.equal(formatYearIndex(1), '1 CE')
  assert.throws(() => dateInterval({ kind: 'exact', year: 0 }), RangeError)
})

test('approximate dates and ranges retain uncertainty shape and order', () => {
  const approximate = dateInterval({ kind: 'approximate', year: -400, basis: 'about', toleranceYears: 3 })
  const before = dateInterval({ kind: 'approximate', year: -400, basis: 'before', toleranceYears: 3 })
  const after = dateInterval({ kind: 'approximate', year: -400, basis: 'after', toleranceYears: 3 })
  const range = dateInterval({ kind: 'range', start: { year: -12 }, end: { year: 8 } })
  assert.equal(approximate.approximate, true)
  assert.equal(approximate.end - approximate.start, 6)
  assert.equal(before.end - before.start, 3)
  assert.equal(after.end - after.start, 3)
  assert.match(before.label, /^Before /)
  assert.match(after.label, /^After /)
  assert.ok(range.start < range.end)
  assert.match(range.label, /BCE/)
})

test('regnal calendar results preserve their uncertainty range on the axis', () => {
  const regnal = dateInterval({
    kind: 'regnal', kingId: 'ruler-fixture', regnalYear: 2, countingSystem: 'unknown', calculationMethod: 'fixture method', synchronisms: [], originalExpression: 'regnal year two',
    calculatedCalendarDate: { kind: 'exact', year: -700 }, uncertainty: { certainty: 'uncertain', range: { kind: 'range', start: { year: -701 }, end: { year: -699 } } },
  })
  assert.ok(regnal.start < regnal.end)
  assert.match(regnal.label, /BCE/)
})

test('unknown and relative dates do not receive calendar positions', () => {
  assert.equal(dateInterval({ kind: 'unknown', certainty: 'undetermined' }), null)
  assert.equal(dateInterval({ kind: 'relative', sequenceId: 'sequence-fixture' }), null)
})

test('the model separates unknown dates and relative order from calendar dates', () => {
  const model = buildTimelineModel([creationEvent, relativeA, relativeB, unknownEvent, sequence])
  assert.equal(model.hasCalendarDates, true)
  assert.equal(model.tracks.find((track) => track.id === 'undated').items[0].record.id, 'event-unknown')
  assert.deepEqual(model.relativeSequences[0].orderedItems.map((item) => item.record.id), ['event-relative-a', 'event-relative-b'])
  assert.equal(model.tracks.find((track) => track.id === 'biblical-events').items.some((item) => item.record.id.startsWith('event-relative')), false)
})

test('relative items without an approved ordering edge remain unplaced in their sequence', () => {
  const approvedSequenceTitle = makeClaim('sequence-title', 'title', 'text', 'Partially sourced sequence')
  const sequenceWithoutApprovedEdge = makeRecord('sequence-fixture', 'sequence', [approvedSequenceTitle], {
    sequenceType: 'historical',
    edges: [{ beforeId: 'event-relative-a', afterId: 'event-relative-b', claimId: 'unapproved-edge-claim' }],
  })
  const model = buildTimelineModel([relativeA, relativeB, sequenceWithoutApprovedEdge])
  assert.equal(model.relativeSequences[0].orderedItems.length, 0)
  assert.deepEqual(model.relativeSequences[0].unplacedItems.map((item) => item.record.id).sort(), ['event-relative-a', 'event-relative-b'])
})

test('people use approved creation links and support incomplete lifespans', () => {
  const model = buildTimelineModel([creationEvent, unknownEvent, createdPerson, incompletePerson])
  const people = model.tracks.find((track) => track.id === 'people').items
  const created = people.find((item) => item.record.id === 'person-created')
  assert.equal(created.lifeStartKind, 'creation')
  assert.equal(created.interval.label, '4,026 BCE')
  assert.equal(created.endInterval.label, '3,096 BCE')
  const incomplete = people.find((item) => item.record.id === 'person-incomplete')
  assert.equal(incomplete.startUnknown, true)
  assert.equal(incomplete.endUnknown, false)
})

test('period expansion exposes only approved linked records', () => {
  const model = buildTimelineModel([period, linkedEvent])
  const periodItem = model.tracks.find((track) => track.id === 'periods').items[0]
  assert.deepEqual(periodChildren(periodItem, model.tracks.flatMap((track) => track.items)).map((item) => item.record.id), ['event-in-period'])
})

test('draft records and records with no approved claims are excluded', () => {
  const draft = makeRecord('event-draft', 'event', [makeClaim('draft-title', 'title', 'text', 'Draft')], {}, 'draft')
  const empty = makeRecord('event-empty', 'event', [], {})
  const unapprovedExtraClaim = { ...makeClaim('draft-extra', 'description', 'text', 'Must be hidden'), researchStatus: 'draft' }
  const mixed = { ...creationEvent, approvedClaims: [...creationEvent.approvedClaims, unapprovedExtraClaim] }
  const publicRecords = publicRecordsOnly([creationEvent, draft, empty, mixed])
  assert.deepEqual(publicRecords.map((record) => record.id), ['event-created-person', 'event-created-person'])
  assert.equal(publicRecords[1].approvedClaims.some((claim) => claim.researchStatus !== 'approved'), false)
  assert.equal(buildTimelineModel([draft, empty]).hasCalendarDates, false)
})

test('zoom, scroll, track visibility and expansion state remain bounded and reversible', () => {
  assert.equal(zoomLevel(1, 1), 1.5)
  assert.equal(zoomLevel(8, 1), 8)
  assert.equal(preserveScrollCenter(300, 200, 1000, 1500), 500)
  assert.equal(panScrollLeft(950, 200, 1000, 200), 800)
  const expanded = toggleMembership(new Set(), 'period-fixture')
  assert.equal(expanded.has('period-fixture'), true)
  assert.equal(toggleMembership(expanded, 'period-fixture').has('period-fixture'), false)
})

test('empty model has a stable set of reusable tracks and a separate relative area', () => {
  const model = buildTimelineModel([])
  assert.equal(model.hasCalendarDates, false)
  assert.ok(model.tracks.some((track) => track.id === 'jw-history'))
  assert.ok(model.tracks.some((track) => track.id === 'prophecy'))
  assert.deepEqual(model.relativeSequences, [])
})

test('the rendered production empty state is explicit and exposes no synthetic dates', () => {
  const markup = renderToStaticMarkup(React.createElement(TimelineExplorer, { records: [] }))
  assert.match(markup, /The timeline is waiting for approved research/)
  assert.match(markup, /No records and claims are approved/)
  assert.match(markup, /Biblical events/)
  assert.doesNotMatch(markup, /timeline-axis__tick/)
})

test('relative-only content renders separately without a BCE/CE calendar axis', () => {
  const markup = renderToStaticMarkup(React.createElement(TimelineExplorer, { records: [relativeA, relativeB, sequence] }))
  assert.match(markup, /Relative sequences/)
  assert.match(markup, /Sequence event A/)
  assert.doesNotMatch(markup, /timeline-axis__tick/)
})
