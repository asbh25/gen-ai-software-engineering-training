# Intelligent Customer Support System

Homework 2 · Author: asbh25 (repository Git identity) · Go + Svelte + SQLite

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
    Agent --> Svelte[Svelte UI]
    Svelte --> API[Go REST API]
    API --> Imports[CSV / JSON / XML adapters]
    API --> Validator[Shared validation]
    Imports --> Validator
    Validator --> Service[Ticket service + classifier]
    Service --> DB[(SQLite + decision history)]
```

## Files

| Path | Purpose |
| --- | --- |
| src/cmd/server | HTTP startup and static frontend serving |
| src/support | Model, store, imports, classifier, handlers and eight Go test groups |
| frontend/src | Svelte UI, typed API client, component/client tests |
| frontend/e2e | Real-API browser lifecycle and mobile checks |
| demo | CSV 50 / JSON 20 / XML 30 synthetic samples and generator |
| tests/fixtures | Mixed-validity and malformed files |
| scripts | Verification and strict coverage gate |
| docs | Coverage profile/report, model provenance and screenshots |

## Decisions and AI use

Go + Svelte were explicitly confirmed by the user. Go is outside TASKS.md's listed backend choices; instructor acceptance remains unverified. Task 4 says five documentation files but names four: HOWTORUN.md, required by the parent README, is the proposed fifth. TASKS.md is preserved unchanged.

Classification uses deterministic rules without an external AI service. Confidence is a rule score, not a probability. SQLite persists tickets and decisions; a single process serializes operations. This local homework application has no authentication or authorization.

Context–Model–Prompt supplied the assignment, current code, constraints and acceptance checks; actual model identity and exact user prompts/results are retained in Obsidian's Homework 2 Prompt Log. Generated work was checked with builds, tests, sample imports, race checks and a browser workflow. See [docs/MODEL_PROVENANCE.md](docs/MODEL_PROVENANCE.md): all current docs were drafted by the same actual model, so **the different-model documentation requirement remains open**.

Further documentation: [API_REFERENCE.md](API_REFERENCE.md), [ARCHITECTURE.md](ARCHITECTURE.md), [TESTING_GUIDE.md](TESTING_GUIDE.md).
