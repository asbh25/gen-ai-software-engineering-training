# Testing Guide for QA Engineers

This guide explains how the support desk is tested, how to run each test layer, where the sample data lives, what to check by hand, and what the verified results are. It is written for QA engineers. For setup and the application itself, see [HOWTORUN.md](HOWTORUN.md). For API details, see [API_REFERENCE.md](API_REFERENCE.md).

Everything in this guide that is a number was taken from a file in the repository or from a command run for this revision. Where a number could not be re-run, the guide says so.

## Contents

1. [Test pyramid](#1-test-pyramid)
2. [Test inventory](#2-test-inventory)
3. [How to run the tests](#3-how-to-run-the-tests)
4. [Sample test data](#4-sample-test-data)
5. [Manual testing checklist](#5-manual-testing-checklist)
6. [Performance benchmarks](#6-performance-benchmarks)
7. [Coverage results](#7-coverage-results)
8. [Known limitations](#8-known-limitations)

---

## 1. Test pyramid

The suite follows the usual pyramid: many fast unit tests at the base, fewer HTTP and integration tests above them, and a small number of browser tests at the top. Manual checks sit above the automated layers and cover what automation does not judge, such as how the screen reads and whether the layout feels right.

```mermaid
flowchart BT
    Unit["Unit: Go model, parsers, classifier (35 table cases) and frontend Vitest (16 cases)"]
    API["API and storage: Go ticket API (11 cases) and transport/storage errors"]
    Integration["Integration: Go lifecycle, classified import, 24 concurrent creates, filters, restart"]
    E2E["End-to-end: Playwright against the real API in Chrome (2 tests)"]
    Manual["Manual checks: exploratory and visual review (section 5)"]
    Unit --> API --> Integration --> E2E --> Manual
```

| Layer | Runs with | Scope |
| --- | --- | --- |
| Unit | `go test`, `npm test` | Field validation, parsing of CSV/JSON/XML, classification rules, frontend draft logic and HTTP helper |
| API and storage | `go test` | Handler routes, status codes, filters, persistence errors |
| Integration | `go test` | Multi-step workflows over real HTTP, concurrency, restart, sample files |
| End-to-end | `npm run e2e` | Browser workflow against a running API, plus a 375px layout check |
| Manual | Human tester | Section 5 checklist |

---

## 2. Test inventory

### 2.1 Required test groups mapped to Go files

The assignment names eight test groups. The Go tests live in `src/support/` as `*_test.go` files beside the code they test, which is the idiomatic Go layout. The `tests/` directory holds only external fixture data. The file names below carry the assignment's group names.

Counts are the number of table-driven cases or named subtests in each file, counted from the source with `grep` and by reading each table. The required numbers are the assignment's minimums.

| Group | Required | Go file | Cases in table-driven or subtest form | Additional tests in same file |
| --- | --- | --- | --- | --- |
| API | 11 | `src/support/test_ticket_api_test.go` | 11 in `TestTicketAPI` (create, list, detail, replace, delete, missing, invalid id, validation, JSON syntax, filters, classification) | `TestTransportAndStorageErrors` |
| Model | 9 | `src/support/test_ticket_model_test.go` | 9 in `TestTicketModel` | `TestLengthBoundariesAndDefaults` |
| CSV | 6 | `src/support/test_import_csv_test.go` | 6 in `TestImportCSV` | `TestCSVNestedAndInvalidCells` |
| JSON | 5 | `src/support/test_import_json_test.go` | 5 in `TestImportJSON` | `TestImportLimits` |
| XML | 5 | `src/support/test_import_xml_test.go` | 5 in `TestImportXML` | `TestXMLTrailingContent` |
| Categorization | 10 | `src/support/test_categorization_test.go` | 10 in `TestCategorization` | `TestOverrideAndResolution` |
| Integration | 5 | `src/support/test_integration_test.go` | 5 named subtests in `TestIntegration` | `TestImportHTTPFailures`, `TestDeliveredSamples` (3 subtests: csv, json, xml) |
| Performance | 5 | `src/support/test_performance_test.go` | 5 subtests in `TestPerformanceDatasets` (1, 20, 50, 100, 1000 records) | 6 benchmarks (`Benchmark*`, run only with `-bench`) |

The eight required groups add up to 56 cases. Each file meets or exceeds its own count.

What the integration group covers:

- **Lifecycle**: create, update through each status, resolve, delete.
- **Classified import**: a partial import with auto-classification, checking the summary and stored results.
- **Concurrent operations**: 24 simultaneous `POST /tickets` requests through a real HTTP server, expecting 24 stored tickets.
- **Combined filters**: category and priority applied together.
- **Restart durability**: data survives reopening the store.

### 2.2 Frontend unit tests

Vitest with jsdom and Testing Library. Configuration is in `frontend/vite.config.ts`.

| File | Cases | Scope |
| --- | --- | --- |
| `frontend/src/app/App.test.tsx` | 10 | Full app composition: list, filters, create, detail, edit, classify, delete, import, errors |
| `frontend/src/features/tickets/model/draft.test.ts` | 1 | Draft conversion and removal of server-only fields before PUT |
| `frontend/src/shared/api/http.test.ts` | 5 | JSON, FormData upload, GET and bodyless DELETE, field and plain errors, transport failures |

Total: 16 cases in 3 files.

### 2.3 End-to-end tests

Playwright, in `frontend/e2e/workspace.spec.ts`, configured by `frontend/playwright.config.ts`.

| Test | What it does |
| --- | --- |
| `real API lifecycle, classified import, filters, and responsive workspace` | Creates, edits, classifies, imports `demo/sample_tickets.json`, filters, deletes a ticket; sets a 375px viewport and asserts no horizontal page scroll |
| `coverage evidence screenshot` | Opens `docs/verification.html` and saves `docs/screenshots/test_coverage.png`. This is a documentation capture, not an application check |

---

## 3. How to run the tests

### 3.1 Prerequisites

| Tool | Needed for |
| --- | --- |
| Go 1.25 or later (verified with 1.25.4 and 1.27.4), C compiler | Backend tests (the SQLite driver uses CGO) |
| Node 26 and npm | Frontend tests, type check, build, e2e |
| Python 3 | Coverage gate and evidence scripts |
| Google Chrome | e2e only. Default path is the macOS app; set `CHROME_PATH` elsewhere |

Run every command from the `homework-2` directory unless it says otherwise.

### 3.2 Backend tests

```sh
# All Go packages, plain run
go test ./...

# One group, verbose (use the Go test name from section 2.1)
go test ./src/support -run 'TestTicketAPI' -v
go test ./src/support -run 'TestImportCSV|TestImportJSON|TestImportXML' -v

# Benchmarks only (not run by default)
go test ./src/support -run '^$' -bench . -benchtime=100x -count=1
```

Test-group selectors:

| Group | `-run` pattern |
| --- | --- |
| API | `TestTicketAPI\|TestTransportAndStorageErrors` |
| Model | `TestTicketModel\|TestLengthBoundariesAndDefaults` |
| CSV | `TestImportCSV\|TestCSVNestedAndInvalidCells` |
| JSON | `TestImportJSON\|TestImportLimits` |
| XML | `TestImportXML\|TestXMLTrailingContent` |
| Categorization | `TestCategorization\|TestOverrideAndResolution` |
| Integration | `TestIntegration\|TestImportHTTPFailures\|TestDeliveredSamples` |
| Performance | `TestPerformanceDatasets` plus `-bench .` for benchmarks |

Integration tests start an HTTP listener on localhost. Sandboxes that block local sockets will fail them.

### 3.3 Frontend unit tests

```sh
cd frontend
npm ci
npm run check      # TypeScript, no emit
npm test           # vitest run --coverage; writes frontend/coverage/ (git-ignored)
```

To run only the unit tests without writing coverage output:

```sh
cd frontend
npx vitest run
```

Coverage thresholds for the frontend are set in `frontend/vite.config.ts` to 85.01% each for lines, statements, functions and branches.

### 3.4 End-to-end tests

The Playwright config starts the Vite dev server on `127.0.0.1:5173`, but the API must already be running. Use a disposable database, because the lifecycle test imports 20 sample tickets on every run and never clears the inbox.

```sh
# Terminal 1, from homework-2 (port 8080 must be free)
TICKET_DB=/tmp/homework2-e2e.db go run ./src/cmd/server

# Terminal 2
cd frontend
npm run e2e
```

On a machine without Google Chrome at the default macOS path:

```sh
CHROME_PATH="/path/to/chrome" npm run e2e
```

Side effects of `npm run e2e`:

- Overwrites `docs/screenshots/ui.png`, `docs/screenshots/ui-mobile.png` and `docs/screenshots/test_coverage.png`.
- Adds 20 tickets per run to the disposable database. Delete the database file to start clean.

### 3.5 Full verification

```sh
sh scripts/verify.sh
```

The script runs, in order:

1. `go test -race -coverpkg=./... -covermode=atomic -coverprofile=docs/coverage.out ./...`
2. `python3 scripts/check-coverage.py docs/coverage.out` (fails unless statement coverage is strictly above 85%)
3. `go tool cover -html=...` to write `docs/backend-coverage.html`
4. `go vet ./...`
5. In `frontend/`: `npm ci`, `npm run check`, `npm run build`, `npm test`
6. `python3 scripts/coverage-evidence.py` (writes `docs/frontend-coverage-summary.json` and `docs/verification.html`)

It does **not** run the e2e tests or the benchmarks. Start the API and run `npm run e2e` separately.

Side effects: the script overwrites the archived evidence files in `docs/`. Review the diff before committing those files.

---

## 4. Sample test data

### 4.1 Delivered samples (`demo/`)

| File | Records | Notes |
| --- | --- | --- |
| `demo/sample_tickets.csv` | 50 | Header plus 50 rows. Includes quoted cells and Unicode |
| `demo/sample_tickets.json` | 20 | JSON array |
| `demo/sample_tickets.xml` | 30 | `<tickets>` with 30 `<ticket>` elements |
| `demo/generate_samples.py` | n/a | Regenerates the three samples deterministically |

All samples use synthetic customers. Every ticket has two tags (the CSV and JSON samples use `sample` and `training`) and the browser value `Firefox`. Clean-database import counts are CSV 50, JSON 20, XML 30. Repeated imports into the same database create new tickets, so counts grow.

`TestDeliveredSamples` imports each file with auto-classification into an empty store and checks the count, zero failures, two tags, the browser value, and that each ticket has a stored classification.

### 4.2 Negative fixtures (`tests/fixtures/`)

| File | Content | Use |
| --- | --- | --- |
| `tests/fixtures/malformed.csv` | Header followed by an unclosed quoted cell | Manual negative import |
| `tests/fixtures/malformed.json` | Truncated JSON array | Manual negative import |
| `tests/fixtures/malformed.xml` | Truncated XML (`<tickets><ticket>`) | Manual negative import |
| `tests/fixtures/mixed_tickets.json` | Two records: one valid, one invalid (empty subject, 5-character description, invalid email) | Manual partial-failure import |

No automated test loads these files. Grep of `src/`, `scripts/`, `frontend/src/` and `frontend/e2e/` finds no reference to them. The Go tests build their malformed and boundary inputs in code instead (for example `TestImportCSV`, `TestImportJSON`, `TestImportXML`, `TestImportHTTPFailures`). Use the fixture files for hand testing through the UI import panel or with `curl`.

Import limits (from the code): at most 1,000 records per file (`MaxRecords` in `src/support/import.go`), and a request body of at most 2 MiB (`MaxUpload` in `src/support/http.go`).

---

## 5. Manual testing checklist

Use this list for exploratory testing against a running app (`TICKET_DB` set to a disposable file, frontend at `http://127.0.0.1:8080`, or `http://127.0.0.1:5173` in dev mode). Tick each item and note the build you tested.

### Ticket lifecycle

- [ ] Create a ticket with every field filled, then open its details and confirm all values match what you entered.
- [ ] Create a ticket with only required fields and confirm optional metadata and tags show as empty, not as errors.
- [ ] Edit assignment, status and category, save, then reload the page and confirm the changes persist.
- [ ] Move a ticket to `resolved` and confirm `resolved_at` is set; move it back to `in_progress` and confirm it is cleared.
- [ ] Close a ticket and confirm it shows a resolved timestamp.
- [ ] Delete the test ticket, then request it by ID through the API and confirm `404`.

### Validation and feedback

- [ ] Submit the form with an invalid email, a 201-character subject and a 9-character description. Each should show a field error and no request should be sent.
- [ ] Trigger a save failure (for example, stop the API) and confirm a clear error message appears and the loading state ends.
- [ ] Confirm each successful save, delete and import shows a success message.

### Filtering

- [ ] Apply category, priority and status filters one at a time and confirm the list matches each.
- [ ] Apply all three together and confirm the list matches the intersection.
- [ ] Apply a filter combination with no matches and confirm the empty state appears.
- [ ] Clear filters and confirm the full list returns.

### Classification

- [ ] Create a ticket whose subject contains "can't access" and run auto-classify. Confirm category `account_access` and priority `urgent`, with a confidence between 0 and 1 and a reasoning string.
- [ ] Manually change the category or priority, save, and confirm the ticket shows a manual override.
- [ ] Run auto-classify again on the overridden ticket and confirm the classification is recalculated.

### Import

- [ ] Import `demo/sample_tickets.csv`, `.json` and `.xml` into a clean database. Expect totals 50, 20 and 30, all successful, 0 failed.
- [ ] Import `tests/fixtures/mixed_tickets.json`. Expect 2 total, 1 imported and 1 failed, with an error for the invalid record.
- [ ] Import `tests/fixtures/malformed.csv`, `malformed.json` and `malformed.xml`. Expect each to be rejected with a readable message and no tickets added.
- [ ] Try to import with no file selected and confirm the UI rejects it before sending.
- [ ] Import with auto-classify on and off and confirm classification appears only when enabled.

### Layout and accessibility

- [ ] At desktop width (about 1440px), confirm the inbox, filters and detail panel are all visible without overlap.
- [ ] At 375px width, confirm there is no horizontal scrolling on any screen (inbox, editor, import, detail).
- [ ] Navigate the inbox, filters, form and buttons using only the keyboard. Confirm focus is visible and order is logical.
- [ ] Confirm form fields have visible labels and error text is associated with its field.

---

## 6. Performance benchmarks

Benchmarks are in `src/support/test_performance_test.go`.

Command:

```sh
go test ./src/support -run '^$' -bench . -benchtime=100x -count=1
```

Measured on 2026-12-04:

| Benchmark | Dataset | Measured ns/op |
| --- | --- | --- |
| `BenchmarkTicketCreate` | One persisted ticket per iteration | 353270 |
| `BenchmarkTicketRead` | One stored ticket | 8162 |
| `BenchmarkFilteredList` | 100 stored tickets, filter by category | 222195 |
| `BenchmarkImportJSON` | Parse 100 records | 213326 |
| `BenchmarkImportCSV` | Parse 100 records | 160870 |
| `BenchmarkImportXML` | Parse 100 records | 167213 |

**Hardware and toolchain for these numbers:** Apple M4 Max, `darwin/arm64`, Go 1.27.4, 100 iterations per benchmark, single run (`-count=1`).

A single 100-iteration run is noisy. An earlier run on the same machine with Go 1.25.4 measured, for example, 297443 ns/op for TicketCreate and 353448 ns/op for FilteredList. Compare trends across several runs, not individual numbers.

Caveats:

- These are baseline observations, not agreed performance budgets. The project has no numeric regression gate yet.
- The import benchmarks measure parsing only, not persistence or classification.
- JSON and CSV inputs contain all required fields. The XML input is a smaller payload (subject and description only). Do not compare the XML number with the others as the same workload.
- `TestPerformanceDatasets` checks that parsing 1, 20, 50, 100 and 1000 JSON records returns the right count. It is a correctness check, not a timing assertion.

---

## 7. Coverage results

### 7.1 Backend (Go)

| Scope | Statements | Coverage | Source |
| --- | --- | --- | --- |
| All Go packages, including `src/cmd/server` startup | 375 / 403 | **93.0521%** | `docs/coverage.out` |

- The gate in `scripts/check-coverage.py` requires strictly more than 85%. The script merges duplicate blocks that `-coverpkg` emits before it computes the total, and does not exclude startup or error paths. Re-check this number with `python3 scripts/check-coverage.py docs/coverage.out`.
- The startup `main` in `src/cmd/server/main.go` has 0% coverage in the profile. Every profile block for that file has a zero count. The browser e2e run exercises startup, but that is not counted in the Go profile.
- The browsable report is `docs/backend-coverage.html`.
- The profile was regenerated by `sh scripts/verify.sh` on 2026-12-04 with Go 1.27.4. The result matches the earlier 2026-11-25 run, since the backend source has not changed.

### 7.2 Frontend (React, Vitest V8)

Archived totals in `docs/frontend-coverage-summary.json`, re-measured 2026-12-04 (unchanged from 2026-11-29):

| Metric | Covered / total | Percent |
| --- | --- | --- |
| Statements | 185 / 185 | 100% |
| Lines | 177 / 177 | 100% |
| Functions | 97 / 97 | 100% |
| Branches | 69 / 73 | 94.52% |

The gates in `frontend/vite.config.ts` are 85.01% each for lines, statements, functions and branches. The excluded files are `src/main.tsx` (the bootstrap), test files, `src/test/**` and `types.ts` files.

Frontend coverage is reported separately from backend coverage. The two numbers are not averaged.

### 7.3 Re-run status for this guide

| Check | Result on 2026-12-04 |
| --- | --- |
| `sh scripts/verify.sh` (Go race tests + coverage, gate, vet, frontend check/build/test, evidence page) | Passed. Go `375/403 = 93.0521%`; Vitest 3 files, 16 tests |
| `go test ./src/support -run '^$' -bench . -benchtime=100x -count=1` | Passed; numbers in section 6 |
| `npm run e2e` against a disposable database | Passed: 2 tests. Screenshots refreshed |
| One-off live check of API_REFERENCE.md claims against a running server (see `docs/MODEL_PROVENANCE.md`) | 44/44 assertions passed |

### 7.4 Evidence files

| File | Purpose |
| --- | --- |
| `docs/coverage.out` | Raw Go coverage profile |
| `docs/backend-coverage.html` | Go source coverage report |
| `docs/frontend-coverage-summary.json` | Archived frontend totals |
| `docs/verification.html` | Summary page showing both totals (generated by `scripts/coverage-evidence.py`) |
| `docs/screenshots/test_coverage.png` | Screenshot of the summary page |
| `docs/screenshots/ui.png` | Inbox with real API data |
| `docs/screenshots/ui-mobile.png` | Inbox at 375px |

Benchmark output and browser screenshots do not replace coverage instrumentation.

---

## 8. Known limitations

- **Go tests are not under `tests/`.** They live in `src/support/*_test.go`. `tests/` contains fixture files only.
- **Startup is untested by Go.** `src/cmd/server/main.go` is at 0% in the Go profile. Only the e2e run starts the real server.
- **Fixture files are manual only.** The four files in `tests/fixtures/` are not read by any automated test.
- **Benchmarks have no regression gate.** The numbers in section 6 are single-run observations.
- **E2E is not run in verification.** `scripts/verify.sh` does not start the API or Chrome. Run `npm run e2e` separately.
- **E2E needs a local Chrome.** The default path is the macOS app. Set `CHROME_PATH` on other platforms.
- **E2E overwrites screenshots** in `docs/screenshots/`.
- **Docker is verified manually only.** On 2026-12-04 `docker compose up --build` was checked (the API checks, e2e and volume persistence all passed). There is no automated Docker check in `scripts/verify.sh`.
- **Mermaid diagrams are not visually checked** in this guide. They are standard flowchart syntax, but no rendering was reviewed.
