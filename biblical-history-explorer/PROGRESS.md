# Progress

## Current state

**Milestone:** Website foundation — complete for user review.

**Status:** The 29 starter records have been migrated in place and the initial React/TypeScript website foundation is implemented. No research records or schema files were changed for the website milestone. All site content remains empty until records and individual claims are approved. Awaiting review before the next milestone.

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

### Current limitations and next action

- No GitHub Actions deployment workflow has been configured; the generated static build is base-path compatible.
- Search currently scans approved claim values in the loaded catalog. Complex timeline, family graph, map, and artwork features are future milestones.
- Recommended next milestone: Timeline and relative-sequence view, starting with a sourced, approved-only chronology data slice and readable date/sequence presentation.
- Wait for user review before starting further milestone work.
