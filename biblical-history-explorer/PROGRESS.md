# Progress

## Current state

**Milestone:** People and Family Explorer — complete for user review.

**Status:** Milestones 3 and 4 were accepted. Milestone 5 adds the approved-only people directory, detailed profiles, and expandable family exploration. No research records or schema files were changed for Milestone 5. No approved records exist, so public pages retain explicit empty states. Awaiting review; do not begin Milestone 6 until requested.

## Pre-migration findings captured

Ran `python scripts/validate_data.py` before migration. It reported 85 findings across 29 legacy records:

| Rule / field category | Findings | Detail |
|---|---:|---|
| Versioned record envelope and claim-level evidence | 29 | One per legacy record |
| Event relative-order sequence | 5 | One per event's `relativeOrder` |
| Explicit person life-start kind | 7 | One per person |
| Relationship research status | 20 | Two status checks reported the same missing status on each of 10 relationships |
| Relationship claim evidence type | 10 | One per relationship |
| Source research status | 7 | One per source |
| Source publication date | 7 | One per source |
| **Total** | **85** | |

## Completed

- Migrated the original 7 people, 10 relationships, 5 events and 7 sources to v1.0.0 in their existing files.
- Preserved stable IDs, record content, date values/certainty/evidence, date notes, lifespan values, source IDs, scripture references, source metadata, event person references, relationship endpoints/types/notes, artwork nulls, and event relative-order values. Original source IDs and scripture reference lists remain in extension provenance fields; citations are also attached to the relevant claims.
- Added one draft `sequence-creation-noah` record with sourced, explicitly editorial claims to preserve the five existing event ranks. No new calendar chronology was inferred.
- Added source records for 1 John 3, Hebrews 11 and 2 Peter 2 because those Bible references appeared in starter scripture lists but were absent from the starter source registry. Their citations use precise verse locators. The pages were checked in the [NWT on JW.org for 1 John 3](https://www.jw.org/en/library/bible/nwt/books/1-john/3/), [NWT on JW.org for Hebrews 11](https://www.jw.org/en/library/bible/nwt/books/hebrews/11/), and [NWT in Watchtower ONLINE LIBRARY for 2 Peter 2](https://wol.jw.org/en/wol/b/r1/lp-e/nwt/61/2).
- All newly created claims are `draft`. Existing people/events retain their legacy record status `reviewed`; relationships, sources and the added sequence are `draft`. No record or claim is `approved`.
- No starter dates express a king's regnal year or a synchronism between kings. The dated Adam-to-Noah material is preserved as existing chronology/date claims; none was recast as regnal chronology. No royal convention or calculation was invented.
- Cain and Abel's legacy `brother` relationship is represented as `full-brother` with `biblical-calculation` evidence because the cited account names the same two parents. The claim remains draft for human review. Noah's unnamed wife remains an anonymous endpoint.
- Tightened the schema so kind-specific payloads reject arbitrary extension fields. Custom references must appear in the schema-checked `extensions.references` map with `Id`/`Ids` keys; custom non-reference values go in `extensions.values`. This closes the schema gap identified before migration.

## Post-migration validation

Command: `python scripts/validate_data.py`

- Scanned 4 JSON files containing **33 v1.0.0 records**: 7 people, 10 relationships, 5 events, 1 sequence and 10 sources.
- **0 schema/reference errors, 0 family/review warnings, 0 migration findings.**
- Legacy scripture references were checked against claim source locators; none remain unattached.
- No source notes, date notes, existing date uncertainty, or anonymous relationship endpoint was dropped.

## Human review items (not validator errors)

- Review the deduced `full-brother` classification for Cain and Abel; the legacy record only said `brother`, so the deduction is explicit and unapproved.
- Review the draft sequence claims: they preserve the legacy `relativeOrder` list, and their notes disclose that the starter data did not independently source each ordering edge.
- `source-study-3` has an exact source title but no original paragraph/page locator. Migration retains the named source section/title rather than inventing a finer locator.
- The starter source list supplied no publication dates; migrated source records use `publicationDate: null` rather than guessing.

## Milestone 3 — Website foundation

- Confirmed the repository had no existing React app, package manifest, or configured UI architecture. Created a React and TypeScript app using Vite, with hash-based navigation and responsive charcoal/gold styling.
- Added the overview page and working placeholders for Timeline, People, Family Tree, Bible Books, Historical Periods, Maps, Prophecy, and Search. Timeline and family-tree visualizations remain deferred.
- Added a JSON adapter that reads v1.0.0 files from the existing `data/` directories. It exposes only approved records with approved, source-resolved claims; titles, descriptions, dates and search content are drawn from approved claim values. Invalid/unreadable catalog entries are excluded and surfaced as a warning.
- Added an explicit empty state because the current dataset has no approved records or claims. No facts or artwork were added.
- Added GitHub Pages base-path handling: `/` locally, repository subpath in GitHub Actions, and `VITE_BASE_PATH` override.
- Updated the root project README with local development/build/validation instructions.

### Verification

- `python scripts/validate_data.py`: **0 errors, 0 family/review warnings, 0 migration findings**; 33 v1 records scanned.
- `npm.cmd run build`: **passed** (TypeScript and Vite production build).
- GitHub Pages base-path build simulation: **passed**; built asset paths used `/biblical-history-explorer/`.
- Navigation route smoke check: **passed for all 9 routes** (overview plus the 8 requested sections).
- No data records, schema files, or research approval statuses were modified.

### Milestone 3 limitations and next action (at that milestone)

- No GitHub Actions deployment workflow has been configured; the generated static build is base-path compatible.
- Search currently scans approved claim values in the loaded catalog. Complex timeline, family graph, map, and artwork features are future milestones.
- Recommended next milestone at that point: the timeline and relative-sequence view, completed below as Milestone 4.

## Milestone 4 — Interactive Timeline Foundation

- Replaced the timeline placeholder with a reusable horizontal BCE/CE timeline workspace. It includes proportional year positioning, labeled BCE/CE ticks, zoom, fit, horizontal panning/scrolling, track filters, and expandable/collapsible tracks.
- Added reusable tracks for Biblical events, people/lifespans, Bible books, historical periods, world history, Jehovah's Witness history, prophecy, relative sequences, and dates not established. World-history and JW-history event placement uses an approved `timeline-track` claim. Period expansion uses an approved period-reference claim; no schema or research record changes were required.
- Added date projection for exact dates, approximate dates (including before/after/about and optional tolerance), ranges, unknown dates, relative dates, and regnal calculated dates with uncertainty ranges. BCE years map without a year zero. Month/day have a within-year visual subdivision only; no calendar-system conversions or regnal calculations are performed.
- Relative sequences use only edges whose sequence claim is approved and whose endpoint records are public. Unordered relative items stay listed without a fabricated order. Unknown dates appear in an unplaced lane and never receive a calendar coordinate.
- Added lifespan bars using approved birth/death claims and approved life-start event links. Creation life starts use the linked event date where available. Missing and explicitly unknown endpoints are visually distinct; incomplete ends remain open-ended. Selecting a person offers a profile link, and selecting any item opens a details panel with approved claims and citation locations.
- Added 13 fixture-based unit/render tests in `scripts/timeline.test.mjs`. Fixture records are outside `src/` and are not imported by the application. Tests exercise BCE/CE transition, approximate and range dates, regnal uncertainty, unknown and relative dates, sequence ordering, creation and incomplete lifespans, period expansion, approval filtering, zoom/pan bounds, track toggles, the rendered empty state, and relative-only rendering without a calendar axis.
- The production UI has no approved timeline records today and displays the dedicated empty state; no synthetic records are included in the build.

### Milestone 4 verification

- `npm.cmd test`: **13 passed, 0 failed**.
- `npm.cmd run build`: **passed** (TypeScript and Vite production build).
- `python scripts/validate_data.py`: **0 errors, 0 family/review warnings, 0 migration findings** across 33 v1 records.
- No research JSON records, approval statuses, or schema files changed.

### Remaining timeline limitations

- Calendar conversion, automatic regnal arithmetic, generation-level zoom presets, lane collision avoidance, and drag-to-select date ranges remain future work.
- World-history/JW-history categorization and period membership require approved claims as described in `PROJECT_PLAN.md`; no starter record is modified to add them.
- With no approved records, the production timeline cannot yet demonstrate populated interactions; test fixtures cover the data/interaction logic without entering production.
- Recommended next milestone: People and family explorer, extending the selected-person profile route and adding relationship exploration from approved records. Wait for user review before starting it.

## Milestone 5 — People and Family Explorer

- Added a searchable and sortable people directory with alternative-name search, family/date filters, optional period grouping, bounded result batches, and clearly labeled portrait placeholders.
- Extended hash routes for person profiles, family-tree roots, and timeline focus. Profiles show approved names/aliases, descriptions, life-start type, approved life dates/age, family connections, explicitly linked events/books/periods/places, scripture references and precise source locators. Creation starts use the approved linked event date when present; birth dates are suppressed for creation/other life starts. Timeline links appear only when an approved calendar date exists.
- Added family-tree exploration for parents/ancestors, children/descendants, spouses, full and half siblings, anonymous endpoints and explicitly identified other relationships. Branches expand/collapse recursively up to four levels and show 40 links per batch. Users can center the view on a person and navigate the profile/tree routes.
- Relationship connections require both a public relationship record and its own approved `relationship-type` claim. Evidence type, certainty and source locations are displayed. No relation is inferred from shared parentage or profile mentions. Anonymous endpoints remain unnamed and non-linkable. Contradictory full/half sibling or father/mother assertions are hidden together with a human-review warning.
- Added responsive charcoal/gold layouts for the directory, profile cards, citations and family canvas. Portraits remain labeled placeholders; no historical artwork was added.
- Added eight synthetic fixture-based people/family tests in `scripts/people.test.mjs`, kept outside the application import graph. Together with timeline tests, the suite now covers 21 behaviors including all 20 relationship types, approval filtering, anonymous endpoints, multiple spouses, sibling degrees, conflict advisories, incomplete/creation information, source citations, navigation links and large branch batching.
- Production has no approved people or relationships and displays the empty state. Test fixtures are not included in Vite's production modules.

### Milestone 5 verification

- `npm.cmd test`: **21 passed, 0 failed** (8 people/family and 13 timeline tests).
- `npm.cmd run build`: **passed** (TypeScript and Vite production build).
- `python scripts/validate_data.py`: **2 errors, 0 family/review warnings, 0 migration findings** across 33 v1 records. Both errors are unresolved references to `source-genesis-3-20` in the existing working-tree `data/people/creation-and-noah.json`; the corresponding source record is absent. This milestone did not edit research records, schema files, or approval statuses, so the source/data correction is left for review.
- No website fixture text appears in production source imports; fixtures remain under `scripts/`.

### Milestone 5 limitations and next action

- The explorer does not infer relationships or calculate kinship. Branch expansion is capped at four recursive levels and 40 links per rendered batch; larger families can be explored in steps.
- The current dataset contains no approved people/relationship claims, so populated public profiles and family interactions are demonstrated only through test fixtures.
- Recommended next milestone: Bible Books and source research views. Wait for user review and approval before starting.
