# Documentation model provenance

## Current status (2026-12-03)

The four audience documents named in TASKS.md Task 4 now come from **four different drafting models from two providers**. HOWTORUN.md is the fifth file. It shares the developer-document model, as this log already allowed. Whether HOWTORUN counts as the fifth file, and the Go backend deviation, still need instructor acceptance.

| Document | Audience | Current drafting model | Attempt | Review status |
| --- | --- | --- | --- | --- |
| README.md | Developers | gpt-6.1-sol (Codex, high effort) | 2026-11-25-02, revised 2026-11-29 | Commands cross-checked against implementation. Reviewer edits by claude-opus-5-5: provenance sentence (2026-12-03) and a "Screenshots" section embedding existing images (2026-12-04, user prompt "додай скріншоти в readme"). The drafted text is unchanged |
| HOWTORUN.md | Operators/developers | gpt-6.1-sol (Codex, high effort) | 2026-11-25-02, revised 2026-11-29 | Native path exercised. Docker path verified 2026-12-04; the reviewer replaced the "not built or tested" sentence with the verification result |
| API_REFERENCE.md | API consumers | **claude-sonnet-5-5** (Claude Code subagent) | 2026-12-03-sonnet | Rewritten from scratch. Claims checked against Go source by drafter (file:line list) and spot-checked by reviewer. Examples were derived from source on 2026-12-03 and **verified against a live server on 2026-12-04** (44/44 checks). Reviewer added one note on JSON escaping |
| ARCHITECTURE.md | Technical leads | **claude-opus-5-5** (Claude Code main session) | 2026-12-03-opus | Rewritten from scratch. Claims checked against src/support/*.go, main.go, vite.config.ts, Dockerfile, compose.yaml. Mermaid not visually rendered |
| TESTING_GUIDE.md | QA engineers | **claude-haiku-5-5** (Claude Code subagent) | 2026-12-03-haiku | Rewritten from scratch. Case counts recounted from test files; frontend tests re-run (16 passed). On 2026-12-04 the reviewer refreshed the measured data (benchmarks, coverage dates, re-run table) after a full verification run. Structure and prose by the drafter are unchanged |

Mermaid diagrams: README 1, ARCHITECTURE 3, TESTING_GUIDE 1 (5 in total, at least 3 required).

## Multi-model documentation run — 2026-12-03

Exact user prompts (translated from Ukrainian): (1) "some changes are needed, because MODEL_PROVENANCE.md requires that not one model does all five documents. TASKS.md. Give proposals for what you can do". (2) After the proposal: "make a commit without co-authored, I choose scope B". Scope B is: README + HOWTORUN keep gpt-6.1-sol; API_REFERENCE → Sonnet; ARCHITECTURE → Opus; TESTING_GUIDE → Haiku.

Context commit: `98516e3` (React migration and component refactor, committed before drafting).

Tool: Claude Code CLI. The main session model is `claude-opus-5-5`, from the session's system environment. Subagents were launched through the Agent tool with an explicit `model` parameter (`sonnet` → `claude-sonnet-5-5`, `haiku` → `claude-haiku-5-5`), and each reported its own model identifier in its final report. Effort was not exposed.

Roles: each document had exactly one drafting model. claude-opus-5-5 reviewed the Sonnet and Haiku drafts. That review is separate from drafting and is not counted as an extra model.

Prompt given to each subagent (summary; the full text follows the template below): "Using homework-2/TASKS.md (Task 4 item N), the current implementation …, rewrite <document> from scratch for <audience>. Read the existing file only to learn what exists, but write your own document. Preserve verified behavior and explicit limitations. Do not invent coverage, timings, test counts or model use. Do not modify any other file. Return a structure summary, a list of claims checked (file:line), commands run, and open doubts."

Environment limitation on 2026-12-03 (resolved 2026-12-04, see below): the Go toolchain was **not installed** in this machine's shell PATH. Consequences at the time:
- Sonnet could not start the server, so API_REFERENCE examples are derived from source, not recorded responses.
- Haiku could not run `go test` or benchmarks. The benchmark table and the Go coverage figures are carried over from the earlier verified runs (2026-11-25), and the guide labels them as such.
- Haiku did re-run `npx vitest run` (3 files, 16 tests passed) and `python3 scripts/check-coverage.py docs/coverage.out` (375/403 = 93.0521%).

Reviewer spot-checks by claude-opus-5-5:
- Mermaid counts.
- The 35 unit table cases: 9 + 6 + 5 + 5 + 10.
- Haiku's finding that no automated test reads `tests/fixtures/*`. Confirmed: malformed inputs are inlined in the Go tests.
- Benchmark values match the previous guide.
- API section headings cover every route registered in `http.go`.

Outcome: all three new drafts accepted without content changes on 2026-12-03.

## Full verification with Go — 2026-12-04

Exact user prompt: `2`, selecting the option "install Go and remove the caveat by real verification". Performed by claude-opus-5-5 (reviewer role, no redrafting).

- Installed Go 1.27.4 via Homebrew (`brew install go`).
- `sh scripts/verify.sh` passed. Go race tests passed, coverage 375/403 = 93.0521% (identical to 2026-11-25), `go vet` clean, frontend type check and build passed, Vitest 3 files / 16 tests passed with branches at 94.52%. This regenerated `docs/coverage.out`, `docs/backend-coverage.html` and `docs/verification.html`.
- `go test ./src/support -run '^$' -bench . -benchtime=100x -count=1` passed on Apple M4 Max. The new numbers replaced the carried-over table in TESTING_GUIDE.md section 6.
- `npm run e2e` against a disposable database passed 2 Playwright tests and refreshed `ui.png`, `ui-mobile.png` and `test_coverage.png`.
- A live check of API_REFERENCE.md ran against a server built from this commit, on a disposable database. It was a one-off Python script, not committed.
  - It made 44 assertions covering all 8 routes: status codes, the `Location` and `nosniff` headers, the response key set, defaults, the doc's classification and reasoning example, validation field messages, 413/415 errors, PUT override and `resolved_at` behaviour, explicit-classify reset, all three sample imports (50/20/30), the mixed-fixture summary example, malformed-file errors, DTD rejection, filters, ordering, plain-text 405, and delete/404.
  - All 44 passed. The documented cURL commands for create, import (CSV/JSON/XML), PUT, auto-classify and delete were also run as written: 201/200/200/200/204.
  - The only discrepancy was cosmetic: raw responses escape `>` as `\u003e`. A note was added to API_REFERENCE.md.

Reviewer data edits on 2026-12-04:
- TESTING_GUIDE.md sections 3.1, 6, 7.1–7.3 and 8 (measured values and re-run status only).
- API_REFERENCE.md: one sentence on JSON escaping.
- README.md: screenshot date.
The authorship of the drafts is unchanged.

## Docker verification — 2026-12-04

Exact user prompt: `зроби перевірку` ("do the check"), referring to the proposal to verify the Docker path. Performed by claude-opus-5-5 (reviewer role).

- `docker compose -p hw2check up --build -d` (Docker 29.8.1, macOS arm64): all three Dockerfile stages built. The final image is about 34 MB.
- `/health` returned `{"status":"ok"}`. `/` served the React build and its JS asset returned 200.
- Inside the container the process runs as uid 100 `support`, and `/data/tickets.db` is owned by `support`.
- The same 44-assertion live API check passed against the container. `npm run e2e` (Vite proxy to the container) passed 2/2. Screenshots from this run were discarded to keep the native-run evidence.
- Persistence: 101 tickets before `docker compose down`, 101 after `up`, on the same named volume.
- Clean-up: `docker compose -p hw2check down -v --rmi local` removed the container, volume, network and project image. The base images stay in the local Docker cache.

Reviewer edits: HOWTORUN.md (one sentence on the Docker section) and TESTING_GUIDE.md section 8 (Docker limitation line).

## Earlier history (single-model drafts)

Until 2026-12-03, all five documents were drafted by gpt-6.1-sol (attempt 2026-11-25-02):

Model evidence is the active Codex thread's runtime turn_context record, not the product brand. Exact user prompt for this implementation continuation was `confirm`; it refers to the preceding full planning prompt and staged plan in Obsidian Homework 2 Prompt Log. No separate user-authored document-generation prompt was issued.

## React migration — 2026-11-29

Exact user prompt: `make a commit first, then rewrite svetle to react frontend`.

Checkpoint `43931fd` preserves the Go/Svelte implementation. README.md, HOWTORUN.md, ARCHITECTURE.md and TESTING_GUIDE.md were updated to match the React frontend, current coverage gates and refreshed evidence. The actual revision model is `gpt-6.1-sol` (Codex, high effort), verified from this thread's latest runtime turn_context record. API_REFERENCE.md was unchanged because the API contract did not change. This revision still does not constitute a different-model documentation run.

## Component structure refactor — 2026-11-29

Exact user prompt: `розбий на компоненти нормально, на папки і підпапки`.

README.md and ARCHITECTURE.md now describe app/layout/shared/tickets-feature boundaries, component subfolders and state ownership. TESTING_GUIDE.md and archived coverage reflect the expanded runtime TS/TSX scope and 16 passing frontend cases. Actual revision model remains `gpt-6.1-sol` (Codex, high effort), verified from the latest runtime turn_context. No additional documentation model is claimed.

For future runs, record date/time, tool/provider, exact exposed model ID and evidence source, effort if exposed, document path/audience, supplied context versions/commit, exact prompt/follow-ups, produced diff, reviewer/manual edits, executed checks and accepted/revised/rejected outcome. Link every document to the corresponding log attempt. A reviewing model is separate from its drafting model; different roles/prompts alone do not count as different models.

Suggested future prompt (template; not executed):

```text
Using homework-2/TASKS.md, the current implementation, API examples and verified
test results, revise <document> for <audience>. Preserve verified behavior and
explicit limitations. Do not invent coverage, timings or model use. Return the
document changes and a list of claims checked against source. Record the actual
model identifier and exact prompt in Homework 2 Prompt Log.md.
```

Distinct drafting models for the four named audience documents were applied on 2026-12-03 (see above). Future revisions should keep each document's drafting model, or record a change here. Keep unknown model IDs marked unknown until evidence is available. The fifth-file interpretation and Go deviation still need instructor acceptance.
