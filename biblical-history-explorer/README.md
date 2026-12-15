# Biblical History Explorer

A React and TypeScript static website foundation for an evidence-led Biblical history archive. The application reads the existing v1.0.0 records under `data/` and publishes only approved records with approved claims. Research rules and evidence standards are defined in `RESEARCH_STANDARD.md` and `data/schema/v1.0.0/README.md`.

## Run locally

```sh
npm install
npm run dev
```

Vite prints the local address. To create and preview a production build:

```sh
npm run build
npm run preview
```

Run the research data validator separately:

```sh
python scripts/validate_data.py
```

Run timeline chronology and interaction-model checks:

```sh
npm test
```

## Navigation

Routes use URL fragments so direct section links work on static GitHub Pages hosting without server-side rewrite configuration:

- `#/` — Overview
- `#/timeline`
- `#/people`
- `#/family-tree`
- `#/bible-books`
- `#/historical-periods`
- `#/maps`
- `#/prophecy`
- `#/search`

The Vite base path uses `/` locally. GitHub Actions builds derive `/<repository>/` from `GITHUB_REPOSITORY`; set `VITE_BASE_PATH` explicitly for other deployment layouts.

## Research display rules

The UI filters records at the data adapter boundary. A record appears only when `researchStatus` is `approved` and it has at least one approved claim. Display titles, descriptions, dates and search text are taken from approved claim values; entity payload fields are not used as public factual content. Invalid record shapes are excluded and produce a non-content warning. JSON syntax errors stop the production build rather than silently shipping partial data.

Artwork areas are CSS placeholders clearly labeled as such. No historical claims are seeded into placeholder pages. The timeline foundation is documented under Milestone 4; the family-tree visualization remains future work.

## Project files

- `src/` — React interface, styles and data adapter.
- `data/` — canonical research records and versioned schemas; separate from UI code.
- `scripts/validate_data.py` — project-wide schema and reference validator.
- `AGENTS.md`, `PROJECT_PLAN.md`, `PROGRESS.md`, `DECISIONS.md` — project instructions and status.
