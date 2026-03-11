# Enrollment Ledger

A personal tool for reviewing CHED enrollment CSV exports without scrolling through spreadsheets.
Flag issues, track progress, and push flagged students to Notion.

## Setup

```bash
npm install
npm run dev
```

Then open http://localhost:5173

## Build

```bash
npm run build
npm run preview
```

## Stack

- **Vite** — build tool
- **React 18** — UI
- **Tailwind CSS v3** — styling
- **Zustand** — global state (datasets, progress, filters)
- **DM Sans + DM Mono** — fonts (Google Fonts)

## Project Structure

```
src/
  components/
    EmptyState.jsx          # Upload screen shown before any CSV is loaded
    Header.jsx              # Sticky top bar with actions + DatasetTabs
    DatasetTabs.jsx         # All / per-file tabs
    StatBar.jsx             # Total / Pending / Flagged / Draft / Done counts
    FilterPanel.jsx         # Search, year/program/subject facets, status toggles
    BulkBar.jsx             # Appears when ≥1 card selected; bulk flag/draft/done
    StudentCard.jsx         # Individual student card with actions + note input
    NotionSettingsModal.jsx # Token + DB ID config
    NotionExportModal.jsx   # Flagged student export to Notion with per-student config
  hooks/
    useProgress.js          # Zustand store — localStorage persistence (enrollmentLedger_v4)
    useDatasets.js          # Zustand store — CSV loading, parsing, multi-file state
    useFilters.js           # Zustand store — all filter/facet state
  utils/
    csvParser.js            # CHED CSV parser + regularity detection
    ordinalYear.js          # "Third Year" > "3rd Year" + Notion year normalization
    notion.js               # Notion API helpers (CORS proxy, query, send)
  App.jsx                   # Root component — derived data, filtering, copy logic
  main.jsx                  # Entry point
  index.css                 # Tailwind + font imports
```

## localStorage Keys

| Key | Contents |
|---|---|
| `enrollmentLedger_v4` | `{ progress: { [studentId]: { flagged, draft, done, note } }, v: 2 }` |
| `enrollmentLedger_notion` | `{ token, dbId }` |

Progress migrates automatically from the old single-status format (v1).

## Notion Integration

All Notion API calls go through `https://corsproxy.io/?url=` to bypass CORS when running locally.

**DB Properties expected:**

| Property | Type |
|---|---|
| Student Name | title |
| Batch | select |
| Year Level | select |
| Program | select |
| Flag Category | multi_select |
| Flag Reason | rich_text |
| Status | select |
| Remarks | rich_text |
