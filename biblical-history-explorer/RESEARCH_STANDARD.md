# Biblical History Research Standard v1.0

**Purpose:** Ensure every record in Biblical History Explorer is traceable, consistent, appropriately qualified and suitable for long-term expansion.

## 1. Source hierarchy
1. The New World Translation (primary Biblical text).
2. JW.org.
3. Watchtower ONLINE LIBRARY.
4. External sources only when needed for wider historical context; identify them explicitly as external.

Never make a source appear to support more than it actually says.

## 2. Two independent classifications

### Certainty
- `established`: directly stated in Scripture or clearly established by a cited source.
- `approximate`: the source gives an estimated or approximate date/value.
- `uncertain`: evidence or interpretation does not settle the matter.
- `undetermined`: no established answer/date is available.

### Evidence type
- `biblical-statement`
- `biblical-calculation`
- `jw-explanation`
- `external-historical-evidence`
- `editorial-inference`

A date can be established within published JW chronology while still being a calculation rather than a date explicitly stated in Scripture.

## 3. Date rules
- Store BCE/CE consistently. Do not use a year zero.
- Use `null`, never `0`, for unknown dates.
- Distinguish exact year, approximate year, range, relative sequence and unknown.
- Preserve the calculation and source for derived dates.
- Distinguish birth date from age at parenthood.
- Distinguish a Bible book's writing date from the period it describes.
- If order is known but calendar date is not, record relative sequence without inventing a date.
- For the website's numeric timeline, use negative integers for BCE and positive integers for CE, with conversion logic that skips year zero. This convention must be handled consistently in calculations and display.

## 4. People and relationships
Every person has a permanent unique ID. Record names/aliases, role, birth/death, lifespan, relationships, events, places, scriptures, sources and artwork where available.

Relationship rules:
- Record only relationships supported by Scripture or an identified source.
- Each relationship has its own evidence and source references.
- Distinguish biological parentage, spouse, sibling, half-sibling, adoption, concubinage and other relationship types.
- Do not infer a person's identity from an unnamed individual.
- Do not assume name order proves birth order unless the account supports it.
- Unknown/unnamed people may be represented as anonymous relationship endpoints, but must not be given invented identities.
- Do not turn an inference into a confirmed relationship.

## 5. Events
Each event has a permanent ID, title, description, date or relative sequence, people, places, scriptures, period, sources, certainty, evidence type and optional artwork. Unknown dates remain unknown.

## 6. Bible books
For each of the 66 books, record canonical order, writer where identified, writing date/location where known, historical period covered, people, events, places, scriptures and sources. Never confuse canonical order, writing chronology and event chronology.

## 7. Prophecy
Separate the prophecy, Biblical context, fulfilment (if fulfilled), current JW-published explanation, sequence relationships, timing status and supporting publication. Do not independently invent interpretations or dates. Preserve a dated history when published understanding changes.

## 8. Sources
Every source has a permanent ID, title, publisher, type, URL, publication date where available and consultation date. Records refer to source IDs; do not duplicate source metadata throughout the dataset.

## 9. Research status
- `draft`: research in progress.
- `reviewed`: checked against the cited sources.
- `approved`: accepted for the live website dataset.

Only approved records should appear in the production site by default. A reviewer should be able to see why a record is not approved.

## 10. Research workflow
1. Define scope.
2. Gather scriptures and JW.org/WOL references.
3. Extract individual factual claims.
4. Check names, dates, relationships and chronology.
5. Assign certainty and evidence type.
6. Create structured records.
7. Check for conflicts, missing references and duplicate IDs.
8. Mark reviewed, then approved only after human review.

## 11. Data integrity
- IDs are stable and never reused.
- References to people/events/sources must resolve.
- No unsupported factual placeholders.
- No invented dates or identities.
- Every factual record must have at least one source.
- Validation errors must be fixed or explicitly documented before a batch is approved.
- Preserve source URLs and consultation dates.
