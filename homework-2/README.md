# Intelligent Customer Support System

Homework 2 · Author: Andrii Suboch (asbh25) · Go + React + SQLite

A local support-agent workspace with ticket CRUD, combined category/priority/status filtering, CSV/JSON/XML imports, automatic classification, manual overrides, and persisted decision history. The responsive frontend uses the real API and displays validation, import failures, metadata, confidence, reasoning, and keywords.

## Quick start

Requires Go 1.25+, a C compiler, Node 26/npm, and Python 3 for verification helpers. Full configuration and troubleshooting: [HOWTORUN.md](HOWTORUN.md).

```sh
# From homework-2
cd frontend
npm ci
npm run build
cd ..
mkdir -p data
TICKET_DB=data/tickets.db go run ./src/cmd/server
# Open http://127.0.0.1:8080
```

For frontend development, keep the API running on :8080 and run `npm run dev` inside frontend; open :5173. For tests, run `sh scripts/verify.sh` from homework-2. Browser tests: see HOWTORUN.md.

```mermaid
flowchart LR
    Agent --> React[React UI]
    React --> API[Go REST API]
    API --> Imports[CSV / JSON / XML adapters]
    API --> Validator[Shared validation]
    Imports --> Validator
    Validator --> Service[Ticket service + classifier]
    Service --> DB[(SQLite + decision history)]
```

## Screenshots

Captured by the Playwright workflow (`npm run e2e`) against the real API on 2026-12-04.

**Agent workspace (desktop)**: ticket inbox with filters, ticket details with the last automatic classification, and an import summary.

![Support desk workspace on desktop](docs/screenshots/ui.png)

**Mobile layout (375px)**

<img src="docs/screenshots/ui-mobile.png" alt="Support desk workspace at 375px width" width="320">

**Test coverage**: Go 93.05% of statements; React 100% of statements, lines and functions and 94.52% of branches. Details are in [TESTING_GUIDE.md](TESTING_GUIDE.md).

![Coverage summary](docs/screenshots/test_coverage.png)

## Files

| Path           | Purpose                                                              |
| -------------- | -------------------------------------------------------------------- |
| src/cmd/server | HTTP startup and static frontend serving                             |
| src/support    | Model, store, imports, classifier, handlers and eight Go test groups |
| frontend/src   | React UI, typed API client, component/client tests                   |
| frontend/e2e   | Real-API browser lifecycle and mobile checks                         |
| demo           | CSV 50 / JSON 20 / XML 30 synthetic samples and generator            |
| tests/fixtures | Mixed-validity and malformed files                                   |
| scripts        | Verification and strict coverage gate                                |
| docs           | Coverage profile/report, model provenance and screenshots            |

Frontend source layout:

```text
frontend/src/
├── app/                         # App composition, behavior tests, global styles
├── components/layout/           # Shared shell, sidebar and footer
├── features/tickets/
│   ├── api/                     # Typed ticket endpoint client
│   ├── model/                   # Types, constants and draft conversion
│   ├── hooks/                   # Workspace state and asynchronous actions
│   ├── components/
│   │   ├── inbox/               # List, card and filters
│   │   ├── editor/              # Form and customer/ticket/metadata field groups
│   │   ├── details/             # Ticket details and classification result
│   │   ├── import/              # Upload controls and import summary
│   │   └── workspace/           # Header and statistics
│   ├── TicketsPage.tsx
│   └── styles.css
├── shared/api/                  # Generic HTTP client
├── shared/lib/                  # Shared formatting
├── test/                        # Test setup
└── main.tsx
```

## Decisions and AI use

Go was explicitly confirmed by the user; the frontend was subsequently migrated to React at the user's request. The original Go/Svelte implementation is checkpointed in commit `43931fd`. Go is outside TASKS.md's listed backend choices; instructor acceptance remains unverified. Task 4 says five documentation files but names four: HOWTORUN.md, required by the parent README, is the proposed fifth. TASKS.md is preserved unchanged.

Classification uses deterministic rules without an external AI service. Confidence is a rule score, not a probability. SQLite persists tickets and decisions; a single process serializes operations. This local homework application has no authentication or authorization.

Context–Model–Prompt supplied the assignment, current code, constraints and acceptance checks; actual model identity and exact user prompts/results are retained in Obsidian's Homework 2 Prompt Log. Generated work was checked with builds, tests, sample imports, race checks and a browser workflow. See [docs/MODEL_PROVENANCE.md](docs/MODEL_PROVENANCE.md): the audience documents were drafted by four different models (gpt-6.1-sol, claude-sonnet-5-5, claude-opus-5-5, claude-haiku-5-5), with per-document prompts and verification notes.

Further documentation: [API_REFERENCE.md](API_REFERENCE.md), [ARCHITECTURE.md](ARCHITECTURE.md), [TESTING_GUIDE.md](TESTING_GUIDE.md).
