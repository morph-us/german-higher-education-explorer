# German Higher Education Explorer

Interactive dashboard for Destatis student-enrollment statistics (GENESIS table **21311-0002**). It covers winter semesters **WS 1998/99** through **WS 2025/26** and is designed as a static, Netlify-ready Next.js application.

Independent visualization based on publicly available Destatis data. This is not an official Destatis product.

## Purpose

Answer questions that this table can actually support:

- How has German higher-education enrollment changed since 1998?
- Which institutions are largest, growing, or shrinking?
- Which are furthest from their historical enrollment peak?
- How are nationality classification and sex composition changing?
- Which universities have similar enrollment trajectories?

The first version uses only table 21311-0002. It does **not** invent admissions, graduates, subjects, dropouts, grades, or first-year-student figures.

## Dataset

| | |
| --- | --- |
| Agency | Statistisches Bundesamt (Destatis) |
| Platform | GENESIS-Online |
| Statistics | Statistics of students |
| Table | 21311-0002 |
| Source file | [`data/raw/21311-0002_en_flat.csv`](data/raw/21311-0002_en_flat.csv) |
| Format | Semicolon-delimited Destatis flat CSV (~58 MB, ~237,000 rows) |

Relevant source columns: `time`, `2_variable_attribute_*` (nationality classification), `3_variable_attribute_*` (sex), `4_variable_attribute_*` (institution code/name), `value`, `value_q`.

A Destatis time such as `2025-10P6M` is stored as start year `2025` and semester `WS 2025/26`.

## Data processing (build time)

The browser never parses the CSV.

```text
CSV (data/raw)
  → npm run prebuild  (scripts/process-data.ts, streaming csv-parse)
  → public/data/*.json
  → Next.js static export
  → Netlify
```

Generated files:

```text
public/data/
  metadata.json
  national.json
  universities.json          # search index
  features.json              # similarity features
  semesters/YYYY.json        # ranking / explorer snapshot
  universities/HSxxxx.json   # full history for one institution
```

`universities.json` is a lightweight directory (`code`, `name`, `firstYear`, `lastYear`). Each `universities/HSxxxx.json` holds normalized observations (totals and breakdowns stored separately so they are never summed together).

If the CSV is replaced and the site is redeployed, JSON is regenerated automatically. Users do not need to clear browser cache, upload a CSV, wait for client-side parsing, or use IndexedDB.

## Installation

Requires Node.js 20+.

```bash
npm install
npm test
npm run process-data   # first time, or after replacing the CSV
npm run dev
```

`npm run dev` also runs processing when the CSV is newer than `public/data/metadata.json`.

Open [http://localhost:3000](http://localhost:3000).

## Scripts

| Script | |
| --- | --- |
| `npm run process-data` | Force-rebuild `public/data` from the CSV |
| `npm run dev` | Process if needed, then Next.js dev server |
| `npm test` | Vitest (parser + analytics) |
| `npm run build` | Force-process CSV, then static export to `out/` |
| `npm run lint` | ESLint |

## Netlify deployment

`netlify.toml` publishes the `out` directory from `npm run build`.

1. Push this repository to GitHub / GitLab.
2. Create a Netlify site from the repo.
3. Build command: `npm run build`
4. Publish directory: `out`
5. Node version: 22 (set in `netlify.toml`)

JSON under `/data/*` is sent with `Cache-Control: public, max-age=0, must-revalidate` so a new deploy is visible without a manual cache-clear.

## How to update the dataset

1. Download an updated Destatis flat CSV for table 21311-0002 (English extract).
2. Replace `data/raw/21311-0002_en_flat.csv`.
3. Commit the new file.
4. Deploy (or run `npm run build` locally).
5. Netlify runs `prebuild` and regenerates processed JSON.

## Data model

Observations are keyed by Destatis institution code. Each semester stores:

`total`, `female`, `male`, `german`, `foreign`, `germanFemale`, `germanMale`, `foreignFemale`, `foreignMale`

Selection rules (never sum all rows):

- Total enrollment: nationality = Total, sex = Total
- Female / male totals: nationality = Total
- German / foreign totals: sex = Total

A source value of `-` is **null**, not zero.

## Analytics formulas

Documented in full on `/methodology`. Summary:

- Share = part / total × 100
- Percent change = (current − previous) / previous × 100
- Percentage-point change = shareNow − shareThen
- CAGR = (latest / initial)^(1 / years) − 1 (annualized)
- Peak = maximum non-missing total
- Index = current / firstValid × 100
- Trend = OLS slope / mean enrollment, with published thresholds
- Volatility = sample SD of YoY percent changes (min. 5)
- Similarity = Euclidean distance on z-scored features

## Known limitations

- No subjects, degrees, admissions, graduates, dropouts, grades, or first-year students
- Nationality ≠ international mobility or country of origin
- Institution codes are not merged across reorganizations
- Missing values are excluded, not zero-filled
- COVID-era figures are descriptive, not causal
- Trend projections are experimental linear extensions

## Future datasets

The enrollment module is isolated so later tables can be added without rewriting the app:

| Module | Status |
| --- | --- |
| Enrollment (21311-0002) | Available |
| Admissions / first-year students | Future |
| Study outcomes / examinations | Future |
| Programs / subjects | Future |
| Resources / staff | Future |
| Universität Trier “Universität in Zahlen” | Future (HS1200 already works from the national table) |

## Architecture

```text
src/app            App Router pages
src/components     charts, dashboard, filters, layout
src/lib/data       CSV ingest, server JSON reads, client fetches
src/lib/analytics  calculations
src/lib            types, formatters, insights, classify, forecast
scripts            build-time processor
data/raw           source CSV
data/fixtures      parser tests
```
