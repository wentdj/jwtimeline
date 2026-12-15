# Biblical History Explorer — Project Plan

## Authority and constraints

`RESEARCH_STANDARD.md` is the authority for Biblical research, source hierarchy, certainty, evidence and approval. Research authority is the New World Translation, JW.org and Watchtower ONLINE LIBRARY. The starter migration is complete and documented in `PROGRESS.md`; future research edits require review. Public output may show only approved records and approved claims. The site must be statically deployable to GitHub Pages and must not copy copyrighted JW.org images.

## Architecture and data contract

Canonical, versioned research records live in `data/`, separate from application code. The current React/TypeScript site uses Vite and a runtime JSON catalog adapter; there is no runtime database dependency. The adapter includes approved records and approved claims only. Static generation/indexing and publication-time validation remain future hardening work. Contract v1.0.0 is in `data/schema/v1.0.0/record.schema.json`, with explanation in that directory's README.

The common record envelope identifies schema version, kind, ID, record status, claims and entity data. Supported kinds cover people, relationships, events, places, historical periods, Bible books, nations, empires, rulers/polities, prophecies, sequences, sources, artwork and media. Kind-specific payloads establish the expected connections: events link people/places/periods; books separate canonical order, writing date and covered periods; people link typed life starts; relationships link two known or anonymous endpoints; prophecies link scripture context and sourced explanatory claims; artwork/media record rights and attribution.

Every factual statement is a claim with its own ID, subject, predicate/value, certainty, evidence type, source citations and research status. Evidence types preserve the distinction between direct Biblical statement and calculation/deduction, JW explanation, external historical evidence and editorial inference. Each citation resolves to a source record and a precise structured locator (Bible book/chapter/verse, article/paragraph, publication/page/section, timestamp or described other location). Source records include publication and consultation dates.

Relationship types distinguish biological father, mother, son and daughter; husband and wife; full/half brothers and sisters; grandparents/grandchildren; adoptive parent/child; guardian/ward; and explicitly labeled other relationships. Endpoint order is defined per directional type. Anonymous endpoints represent unnamed or unidentified people without fabricated identities. Each relationship's claim has its own sources and evidence classification.

Record and claim approval are independent. An approved record does not promote its claims. A public view requires both record and claim status to be approved; approved claims require reviewer/date metadata. Research moves through draft, reviewed and approved under `RESEARCH_STANDARD.md`.

## Dates and prophetic sequence

Dates support exact year, month/year, day/month/year, approximate dates, ranges, unknown, and relative sequence. An original Biblical date expression and original/normalized calendar labels can be preserved alongside a normalized timeline value. BCE values are negative; CE values positive; year zero is invalid. A comparison index maps BCE `y` to `y + 1`, CE `y` to `y`, making 1 BCE directly precede 1 CE. Range bounds use the same date representation. Unknown dates are not assigned positions. V1 records calendar names but does not automatically convert between calendars.

Relative dates identify a sequence without a calendar year. Directed sequence edges each cite a sequence claim with its own source, locator, evidence, certainty and approval. Prophetic events can therefore be ordered without invented dates. A changed published understanding is preserved as a new sequence revision superseding the old record, with sources for the revised explanation; prior versions remain traceable.

Regnal chronology is represented as a date claim containing the ruler, regnal year, accession-year or non-accession-year counting convention, synchronisms to other rulers' regnal years and conventions, a written calculation method, precise cited source locations, a resulting calendar date/range and explicit uncertainty. The validator checks ruler IDs and citations but performs no calculations. Extension fields that contain IDs must use `*Id`/`*Ids` keys so recursive reference validation can resolve them.

## Validation and research approval

`scripts/validate_data.py` runs JSON Schema and semantic checks for parse errors, global IDs, recursively resolved `*Id`/`*Ids` references, source kinds, claim approval metadata, dates/ranges, regnal king references and sequence edges. Family consistency checks are warnings for human review, while nonexistent record references are errors. It audits legacy data separately and never migrates it. Errors block publication. Only claims and records explicitly approved by a human are public. Use version control to review changes and cite the source supporting each claim.

## Roadmap

1. **Data contract and validator — complete.** The v1.0.0 schema constrains extension references to `extensions.references` with `Id`/`Ids` keys; the validator resolves them recursively.
2. **Migration mapping and starter migration — complete for review.** The 29 starter records are now v1.0.0; one sequence record and three missing Bible source records were added to preserve existing ordering and scripture references. All new claims remain draft. See `PROGRESS.md` for the pre-migration 85-finding breakdown and post-migration validation.
3. **Website foundation — complete for review.** React/TypeScript with Vite, responsive navigation and section placeholders, approved-only JSON data adapter, and GitHub Pages base-path handling. See `PROGRESS.md`.
4. **Interactive timeline foundation — complete for review.** Horizontal BCE/CE axis, zoom and scroll controls, collapsible tracks, date-range and uncertainty styles, separate relative sequences, explicit unknown-date lanes, expandable periods and person lifespan bars. Timeline details use approved claims only. See `PROGRESS.md`.
5. **People and family explorer — complete for review.** Approved-only people directory, individual profiles, relationship evidence and citations, and expandable family exploration. See `PROGRESS.md` for implementation and verification.
6. **Books and source research views.** All 66 books with separated canonical/writing/historical chronologies, precise citations and source pages.
7. **Historical context.** Places/maps, periods, nations, rulers and empires.
8. **Prophecy, JW history and media.** Versioned sourced explanations/sequences; rights-aware artwork/media metadata.
9. **Hardening and launch.** Accessibility, performance, search, data/link audits and reproducible static publishing.

Research approval remains a separate editorial gate before any record or claim can be published. Do not infer approval from successful migration or build validation.

## Remaining design limitations for future milestones

- V1 date precision represents historical year/month/day and stores original/normalized calendar labels, but does not store time-of-day, regnal-year calculation automation, calendar conversion rules, or uncertainty distributions. Original expressions can be retained; normalized calendar interpretation must be sourced and should not imply more precision than evidence supports.
- Family checks identify a limited set of likely inconsistencies for review; they are not a complete Biblical kinship inference engine. Extension references must use schema-enforced `Id`/`Ids` keys inside `extensions.references`.
- Relationship endpoint gender/role consistency is not mechanically inferable or validated; the cited relationship claim is authoritative. Do not auto-derive inverse relationship records unless separately supported and reviewed.
- Sequence revisions preserve prior records via supersession, but no formal publication-change event/history UI exists yet.
- The timeline positions normalized date fields on a year index that skips year zero. Month/day are a visual subdivision within each recorded year; the UI does not convert between calendar systems or calculate regnal years. Original expressions and claim certainty remain available in selected-item details.
- World-history and JW-history event tracks require an approved `timeline-track` claim (`world-history` or `jw-history`). Period expansion requires approved `historical-period`, `timeline-period` or `period` entity-reference claims; these conventions do not change the v1.0.0 schema.
- The timeline uses a continuous proportional scale and currently has no generation-level presets, lane collision avoidance, or drag-to-select range interaction. The initial dataset has no approved content, so production displays the purpose-built empty state; synthetic fixtures exist only in tests.
- The family explorer caps recursive ancestor/descendant expansion at four levels and initially renders up to 40 relations per branch, with controls to reveal more. It does not infer missing relationship records, compute kinship, or visualize every large genealogy simultaneously. Contradictory approved sibling degree or biological parent-role assertions are hidden together with a warning for review.
- People, profile, family tree and timeline links are hash routes compatible with static hosting. A profile links to the timeline only when an approved calendar date is available; undated people remain without a calendar position.
- CI provider and automated publishing workflow remain undecided. Vite is selected and the build supports GitHub Pages repository base paths; deployment workflow setup remains future work.
