# Project instructions for Codex

## Project purpose
Build Biblical History Explorer as a static, expandable visual encyclopaedia. Keep research data separate from application code and make the finished site suitable for GitHub Pages.

## Authority and research safety
- Read `RESEARCH_STANDARD.md` before researching, creating or editing Biblical data. It is the authority for research hierarchy, certainty, evidence type, dates, relationships, sources and approval.
- Use the New World Translation, JW.org and Watchtower ONLINE LIBRARY as specified there. A citation must support the precise claim it is attached to.
- Never invent Biblical facts, identities, relationships, dates or prophetic interpretations.
- Preserve established, approximate, uncertain and undetermined distinctions, and distinguish Biblical statement from calculation and published explanation.
- Never silently change an existing research record. Explain proposed corrections and preserve reviewability in the change history or PR.
- Do not copy copyrighted JW.org images into the public site. Store only permitted references/metadata for artwork.
- Treat starter data as research requiring review; `reviewed` is not `approved`.

## Engineering constraints
- Keep application source separate from canonical research records (currently under `data/`). Do not make interface code the source of truth.
- Target static hosting on GitHub Pages; avoid server-only runtime requirements.
- Prefer stable IDs and explicit references between entities. Validate references, schemas, IDs, dates, sources and research statuses before publication.
- In v1 records, custom record/claim references belong in `extensions.references` and must use the schema's exact `Id`/`Ids` suffix convention so recursive reference validation can resolve them. Non-reference extension values belong in `extensions.values`.
- Treat family-consistency findings as advisory warnings for human review. Do not reject a sourced unusual relationship solely because a pattern looks atypical; dangling IDs remain errors.
- The current target contract is `data/schema/v1.0.0/record.schema.json`; run `python scripts/validate_data.py` to validate v1 records and audit legacy data. Do not migrate existing records unless explicitly requested.
- Publish only claims whose own status is `approved` and whose containing record is also `approved`; record approval never promotes a claim.
- Preserve unknown dates as unknown and support relative ordering independently of calendar dates. BCE/CE handling must skip year zero; preserve original date expressions where available.
- Keep changes small and update `PROJECT_PLAN.md`, `PROGRESS.md` and `DECISIONS.md` when project direction or milestone state changes.
- Implement only the application milestones the user has approved; Milestones 3 and 4 were accepted, and Milestone 5 is complete for user review. Do not infer approval for later visualizations or research expansion.

## Current status
The v1.0.0 data contract, validator and starter migration are complete. Milestones 3 and 4 were accepted; Milestone 5 adds people profiles and family exploration and awaits user review. Do not begin later milestones unless the user requests them; see `PROGRESS.md` for the current status and next action.
