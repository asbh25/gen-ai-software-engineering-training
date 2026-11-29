# Testing and measured results

## Reproduce

From homework-2: `sh scripts/verify.sh`. Requires Go 1.25+, C compiler, Python 3 and Node 26/npm. Integration tests bind localhost; restricted sandboxes must permit it. The browser workflow separately requires a running API with a disposable database and local Chrome (see HOWTORUN.md).

```sh
go test -race -coverpkg=./... -covermode=atomic -coverprofile=docs/coverage.out ./...
python3 scripts/check-coverage.py docs/coverage.out
go tool cover -html=docs/coverage.out -o docs/backend-coverage.html
go vet ./...
cd frontend
npm run check
npm run build
npm test
npm run e2e
```

```mermaid
flowchart BT
    Unit[Model boundaries / rules / parsers] --> API[HTTP + persistence tests]
    API --> Integration[Lifecycle / imports / 24 concurrent requests / restart]
    Integration --> Browser[Real API browser workflow + mobile layout]
```

## Test-group mapping

Go's idiomatic *_test.go files live beside the tested package in src/support, rather than using extensionless files under tests. tests/fixtures contains external test data.

| Assignment group | Go file | Required cases |
| --- | --- | --- |
| API | test_ticket_api_test.go | 11 subtests, plus transport/storage cases |
| Model | test_ticket_model_test.go | 9 subtests, plus defaults/length boundaries |
| CSV | test_import_csv_test.go | 6 subtests, plus nested/invalid cells |
| JSON | test_import_json_test.go | 5 subtests, plus limits/trailing data |
| XML | test_import_xml_test.go | 5 subtests, plus trailing/DTD/entity checks |
| Categorization | test_categorization_test.go | 10 subtests, plus override/resolution workflow |
| Integration | test_integration_test.go | 5 workflows, plus upload failures and actual sample checks |
| Performance | test_performance_test.go | 5 dataset-size checks and 6 benchmarks |

The five integration workflows are ticket lifecycle, classified partial import, 24 concurrent real HTTP creates, combined filters, and restart durability. An additional Playwright test covers real UI create/edit/override/reclassify/import/filter/delete and 375px layout. Frontend component/API tests cover 15 cases, including errors and optional metadata. All eight groups exceed or meet the 56 specified cases in aggregate; the performance group uses meaningful Go benchmarks and dataset checks rather than timing-sensitive pass/fail assertions.

## Coverage evidence (2026-11-25)

| Scope | Statements | Lines | Functions | Branches |
| --- | --- | --- | --- | --- |
| All Go packages, including startup | 375/403 = 93.0521% | Go reports statements | — | — |
| Frontend App.svelte + api.ts | 500/502 = 99.60% | 100% | 100% | 92/124 = 74.19% |

Go's startup main function is not exercised by unit coverage and is included at 0%; the browser run exercises startup separately. The script merges duplicate blocks emitted by coverpkg before computing the unrounded total. It rejects <=85%, without excluding startup or error paths.

Frontend statement, line and function gates are >85%; branch coverage is reported, not gated. The earlier plan proposed a branch gate too. Current Svelte/V8 mapping includes compiler-generated text fallbacks and binding branches, so that additional target is not met. We retained the full measured branch figure and did not add malformed-ticket tests solely to execute generated fallback code. No backend/frontend percentages are averaged.

Raw Go profile: docs/coverage.out; browsable source report: docs/backend-coverage.html. Frontend report is generated at frontend/coverage/index.html (ignored); archived summary: docs/frontend-coverage-summary.json. Screenshot: docs/screenshots/test_coverage.png. No benchmark or browser screenshot is a substitute for coverage instrumentation.

## Measured benchmarks

Command: `go test ./src/support -run '^$' -bench . -benchtime=100x -count=1`. Apple M4 Max, darwin/arm64, Go 1.25.4; 100 iterations each. These are baseline observations, not agreed SLA budgets.

| Benchmark | Dataset | Measured ns/op |
| --- | --- | --- |
| TicketCreate | One persisted ticket per iteration | 297443 |
| TicketRead | One stored ticket | 10725 |
| FilteredList | 100 stored tickets | 353448 |
| ImportJSON | Parse 100 records | 316360 |
| ImportCSV | Parse 100 records | 166822 |
| ImportXML | Parse 100 records | 164646 |

Import benchmarks measure parsing, not full persistence/classification; JSON/CSV inputs contain full required fields while XML measures a smaller parser payload. Do not compare their timings as equivalent complete workloads. Numeric regression budgets remain to be agreed before adding performance gates.

## Samples and manual checklist

demo/sample_tickets.csv (50), .json (20), .xml (30) use synthetic customers, multiple issue types/statuses, Unicode and XML/CSV escaping. Tests import each sample into a clean database and verify counts, metadata/tags and stored classification. tests/fixtures holds malformed CSV/JSON/XML and mixed_tickets.json; additional boundary data is constructed in the Go tests.

- Create a ticket, inspect details, edit assignment/status/category and reload.
- Resolve/close/reopen and inspect resolved_at behavior.
- Apply category/priority/status filters independently and together, including empty results.
- Import all three samples and mixed/invalid files; check record counts and errors.
- Classify, override manually, edit again, then explicitly classify; inspect history/current values.
- Verify success/error/loading states, keyboard navigation and mobile layout without horizontal overflow.
- Delete the test ticket and verify 404 via API.

Screenshots: ui.png (real API data), ui-mobile.png, test_coverage.png. Docker alternative and Mermaid rendering were not executed/visually verified in this session. Multi-model documentation generation remains open; see MODEL_PROVENANCE.md.
