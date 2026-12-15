# Decisions

`RESEARCH_STANDARD.md` remains authoritative for Biblical research and is not overridden by technical decisions here.

## Accepted for contract v1.0.0

### D-001 — Claim-level evidence and approval

Each claim independently stores certainty, evidence type, precise source citations and `draft`/`reviewed`/`approved` status. Records retain their own separate status. Publication requires both the record and each displayed claim to be approved; approved claim/record status requires reviewer/date metadata.

### D-002 — Date precision and expressions

Dates support exact year, month/year, day/month/year, approximate, range, unknown and relative forms. BCE is negative, CE positive, year zero invalid. Preserve original source date expressions and original/normalized calendar labels beside normalized dates where applicable. V1 does not model time-of-day, regnal-year arithmetic or automatic calendar conversion.

### D-003 — Family relationships and anonymous endpoints

Directional relationship types cover biological father/mother/son/daughter, husband/wife, full/half brothers/sisters, grandparents/grandchildren, adoptive parent/child, guardian/ward and explicitly labeled other relations. Both endpoints may be identified entities or explicit anonymous/unnamed/unidentified endpoints. Every relationship claim has its own supporting citations and evidence classification.

### D-004 — Typed life beginnings

Person data identifies birth, creation or another explicit life-start kind; it does not presume all people are born.

### D-005 — Structured source locations

Each citation resolves to a source ID and typed precise locator: scripture book/chapter/verse, article title/paragraph, publication title/page/section, timestamp or described other location. Source records support publication and consultation dates.

### D-006 — Sourced, versioned relative sequence

Relative ordering is represented by sequence records and directed edges backed by sequence claims with citations, evidence, certainty and approval. Prophetic order needs no calendar dates. Updated published understandings use superseding sequence revisions; prior records remain intact.

### D-007 — Preserve regnal calculation inputs and result

Regnal-date claims retain ruler IDs, regnal year, accession/non-accession-year convention, synchronisms (including the other ruler's regnal year and counting convention), written calculation method, precise citations, calculated calendar result and uncertainty. The validator resolves ruler references; it does not calculate dates.

### D-008 — Recursive reference naming and advisory family checks

Custom fields are restricted to the schema-checked `extensions.references` and `extensions.values` containers. Reference keys use exact `Id`/`Ids` suffixes; the values container rejects reference-looking keys. The validator recursively resolves references; `claimId(s)` resolves claim IDs, other references resolve record IDs. Nonexistent references are errors. Potentially inconsistent family patterns are warnings for human review, not automatic rejection.

### D-009 — Entity foundations and extensibility

Contract kinds cover people, relationships, events, places, periods, Bible books, nations, empires, rulers/polities, prophecies, sequences, sources, artwork and media. The shared record envelope remains stable; payload rules are kind-aware.

### D-010 — Starter migration and approval state

The 29 legacy records were migrated in place; one sequence and three missing Bible source records were added to preserve starter ordering and scripture citations. Existing `reviewed` status is retained only on people/events that already had it. Records without legacy status remain draft. Every migrated claim is draft; no claim or record was promoted to approved. Cain and Abel's legacy `brother` relation was encoded as a draft full-sibling deduction with its original wording and rationale retained. Starter event ranks are retained by a draft editorial sequence that notes the lack of independent ordering citations. No regnal-year statements or royal synchronisms were present, so none were constructed.

## Remaining limitations

- V1 stores regnal calculation inputs/results but does not perform regnal-year arithmetic, support time-of-day or automatically convert between calendar systems; normalized dates must not claim unsupported precision.
- Family consistency warnings are intentionally limited and advisory, not a complete kinship inference system.
- Sequence supersession preserves records, but formal publication-change history/UI remains future work.
- Automated publishing and CI provider selection remain deferred; Vite static-site tooling is now implemented.

These limitations do not prevent the migrated starter records from validating. Review the draft claims and migration-specific edge cases in `PROGRESS.md`; successful validation does not constitute research approval.

### D-011 — Static React/TypeScript foundation

- **Decision:** Use React and TypeScript with Vite for the static site; keep canonical research in `data/` and UI code in `src/`.
- **Routes:** Use hash routes so section links work on GitHub Pages without server-side rewrite support.
- **Base path:** Use `/` locally, `/<repository>/` when `GITHUB_ACTIONS` and `GITHUB_REPOSITORY` are present, with `VITE_BASE_PATH` as an explicit override.
- **Public research filter:** The UI adapter includes only records marked `approved` that contain approved claims. Visible factual text comes from approved claim values; it does not treat data payload fields as approved facts.
- **Visual assets:** Use labeled CSS placeholders for artwork/maps during this milestone; add no historical images or unverified content.
- **Status:** Implemented in Milestone 3. No timeline or family-tree visualization is included.

### D-012 — Approved-claim-only public catalog

- **Decision:** The site reads the existing v1.0.0 JSON records through a catalog adapter. A record is public only when its record status is `approved`; each displayed fact must independently come from a claim whose status is `approved` and whose source references resolve.
- **Rationale:** Record approval must not imply claim approval, and the UI must not treat entity payload fields as published facts.
- **Status:** Implemented in Milestone 3. The current starter set has no approved records, so public pages use the explicit empty state.

### D-013 — Foundation visual scope

- **Decision:** Use responsive CSS layouts and clearly labeled artwork/map placeholders. Do not add historical images or implement the timeline, family graph, or map visualizations in the foundation milestone.
- **Status:** Implemented in Milestone 3. Timeline interactions were added in Milestone 4; the family graph and maps remain future milestones.

### D-014 — Separate calendar and relative chronology views

- **Decision:** Put absolute dates on the horizontal BCE/CE axis and keep sequence-only dates in a separate order view. Explicit unknown dates use an unplaced lane. No placeholder calendar positions are assigned.
- **BCE/CE mapping:** Convert each nonzero signed year to an integer index with `BCE y → y + 1`, `CE y → y`; 1 BCE maps to index 0 and 1 CE to index 1. Month/day subdivide a recorded year visually. The UI does not perform calendar conversion.
- **Uncertainty:** Ranges and regnal uncertainty ranges render as bands. Approximate before/after/about claims use the stated tolerance when present; without a tolerance, the marker remains visibly approximate without invented bounds. Claim certainty also affects styling.
- **Status:** Implemented in Milestone 4 and covered by unit tests.

### D-015 — Timeline tracks and approved relationships

- **Decision:** Timeline tracks are reusable and are assembled only from records/claims admitted by the public catalog. Events enter world-history or JW-history tracks only through approved `timeline-track` claims. Period expansion requires an approved period entity-reference claim. Sequence edges are rendered only when their referenced sequence claim and endpoint records are approved/public.
- **People:** Lifespan start dates can come from approved birth-date claims or an approved life-start link to a public event. A verified `lifeStart.kind` of `creation` or `other` uses the linked event date; no universal birth assumption is made. Unknown and missing endpoints remain open and distinct.
- **Status:** Implemented in Milestone 4. No schema or research record changes were made.

### D-016 — Timeline test fixtures stay outside production

- **Decision:** Keep synthetic timeline records inside `scripts/timeline.test.mjs`; compile the pure TypeScript timeline model into a temporary directory for Node's test runner. The Vite app does not import those fixtures.
- **Status:** Implemented in Milestone 4; tests pass and the production build contains no fixture content.

### D-017 — Independently approved relationship records drive family views

- **Decision:** Build profile and family connections only from public person records and separately approved relationship records with an approved `relationship-type` claim. Do not infer a sibling or other connection from a shared parent or a claim on a person's profile. Anonymous endpoints retain a generic unnamed/unidentified label and never receive a fabricated profile link.
- **Evidence:** Display each relationship claim's evidence type, certainty, note and source locations. Direct statements remain distinguishable from Biblical calculation/deduction.
- **Conflict handling:** Suppress both sides of a detected contradictory full/half sibling pair or father/mother role pair and issue a review warning; do not select a preferred assertion.
- **Status:** Implemented in Milestone 5; no schema or research records changed.

### D-018 — Approved facts and relationship exploration UI

- **Decision:** Build the directory, profile facts, aliases, associations, citations and family canvas from approved claims only. Do not present missing fields as facts. Use labeled artwork placeholders. Profiles link to the timeline only when an approved calendar position exists; creation life starts use their approved linked event date when available.
- **Family navigation:** Render ancestors and descendants recursively with a four-level limit and 40-item branch batches, preserving route/focus context and allowing users to center on a linked person.
- **Test isolation:** Keep synthetic person/relationship fixtures in `scripts/people.test.mjs`, compiled for tests only; production imports no fixtures.
- **Status:** Implemented in Milestone 5; public dataset still contains no approved content.
