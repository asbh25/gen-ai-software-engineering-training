# Implementation Plan: Shared Monthly Card Spending Limit

**Branch**: `homework-3-submission` | **Date**: 2026-12-11 | **Spec**: [spec.md](spec.md)
**Input**: `specs/001-card-spending-limits/spec.md`
**Status**: Phase 0 research and Phase 1 design refined after analysis findings I1/U1; documentation only.
The subsequent explicitly requested tasks stage synchronized tasks.md with this refinement; implementation remains unverified.

Setup resolved feature identifier `001-card-spending-limits`, but the observed Git branch is
`homework-3-submission`. No checkout, new branch, commit, or publication was performed.

## Summary

Design one shared monthly USD allowance across a new cardholder's personal debit cards, preserving
the 45 confirmed business decisions. Use a modular Go service, PostgreSQL transactions serialized
per cardholder, and a minimal React client. Durable approval, reservation, idempotency receipt, and
audit evidence commit together. Payment execution remains the trusted banking coordinator's
responsibility. Exact cents, immutable original periods, and separate audit retention protect the
hard limit across retries, concurrency, refunds, and month boundaries.

Artifacts: [research](research.md), [data model](data-model.md),
[budget interface](contracts/budget-interface.md), [banking events](contracts/banking-events.md),
[dependency guarantees](contracts/dependencies.md),
[service-level indicators](contracts/service-level-indicators.md), and [validation guide](quickstart.md).
No application/API/UI implementation or executable application tests were created.

## Technical Context

**Language/Version**: Go 1.27.5 backend; JavaScript ES2022 browser client with React 19.3.
**Primary Dependencies**: Go net/http, testing, httptest, time/tzdata; pgx v5.13.0 proposed driver
baseline; PostgreSQL 18.x supported patched minor; React 19.3. Exact future patches must be
locked and compatibility/security rechecked before implementation.
**Storage**: PostgreSQL bigint cents, permanent per-cardholder lock root, periods, operations,
refunds, dedup receipts, exceptions, and separate expiring audit payloads. No cache is an allowance
or permission authority.
**Testing**: Future Go unit/property/HTTP tests, real PostgreSQL integration and concurrency tests,
manual browser acceptance, and a Go-based synthetic load harness; no tests run now.
**Target Platform**: Hypothetical Linux service behind TLS and trusted session/service identity
integration; supported modern browser. Disposable local test environment only for future exercises.
**Project Type**: Modular monolith web service plus small browser client and retention worker.
**Performance Goals**: 100 active users; p95 limit decision ≤1 s, budget read ≤2 s; monthly
availability ≥99.9%. These are assumed targets, not measured results.
**Constraints**: Documentation only; this rerun does not regenerate tasks or authorize implementation. Whole-dollar USD 1–10,000
configuration; exact-cent accounting; fail closed when unreliable; no cardholder deactivation or
internal override; read-only assigned oversight; audit detail expires after 90 days.
**Scale/Scope**: New users with no prior system operations; personal USD debit cards; controlled
pre-authorization flows only. Research TD-007 fixes a proposed reproducible load fixture.
**External Preconditions**: Authoritative identity/funding/profile/assignment revisions, idempotent
banking execution and replayable lifecycle facts. Real provider details, legal applicability,
source-record retention/disposition and reconciliation authority are deployment prerequisites,
not fabricated existing integrations.

## Constitution Check

*Gate evaluated before Phase 0 and re-evaluated after Phase 1.*

| Principle / constraint | Before research | After design / evidence |
| --- | --- | --- |
| Explicit decisions | PASS: spec records 45 user decisions; no unanswered business markers. | PASS: decisions preserved; technical choices labeled TD-001–009. Current user instruction allowing three-question batches supersedes the earlier single-question rule. |
| Traceability | PASS: MO/FR/AC/NFR identifiers available. | PASS: coverage table below connects objectives, requirements, design and future verification; the subsequent explicitly requested tasks refresh covers the design changes listed below. |
| Financial precision | PASS: exact cents and agreed lifecycle. | PASS: locked transaction, original-period attribution, immutable approved principal and dedup identities specified in data model/contracts. |
| Security / audit | PASS: roles, sensitive boundaries, 90-day educational policy. | PASS: assignment checks on replay; no PAN/secrets; retention separate from correctness metadata; no legal-compliance claim. |
| Verifiable quality | PASS: targets and acceptance scenarios explicitly hypothetical. | PASS: measurement assumptions and failure fixtures in quickstart; implementation behavior remains unverified. |
| Scope / language | PASS: documents only, English artifacts, Ukrainian discussion. | PASS: only Markdown design artifacts generated; no migrations, source, UI, dependency installation or application tests. |
| Manual stage progression | PASS: student requested plan only. | PASS: this rerun stops after Phase 1; existing tasks.md is preserved and no implementation command is run. |

No unjustified constitution violation is introduced. Production gates below remain unsatisfied
because no live integrations or implemented system exist; that is not a claim of a failed application
test or a reason to invent missing business/legal policy.

## Project Structure

### Documentation (this feature)

```text
specs/001-card-spending-limits/
├── spec.md
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── tasks.md                    # subsequently synchronized in the requested tasks stage
├── checklists/requirements.md
└── contracts/
    ├── budget-interface.md
    ├── banking-events.md
    ├── dependencies.md
    └── service-level-indicators.md
```

The existing `tasks.md` is intentionally not regenerated by this planning stage.

### Source Code (repository root)

The following is a hypothetical ending layout, NOT existing or generated files:

```text
backend/
├── cmd/limits/                 # future service and local validation CLI
├── cmd/limits-monitor/         # independent synthetic observer/report CLI
├── internal/
│   ├── budget/                 # exact money, periods, state rules
│   ├── application/            # commands, identity/retry orchestration
│   ├── postgres/               # transactions, repositories, retention
│   ├── authority/              # identity/funding/profile/assignment adapters
│   ├── transport/              # owner/reviewer and trusted banking interfaces
│   ├── audit/                  # allowlisted evidence and expiry
│   └── monitor/                # observer, durable identity ledger and slot aggregation
├── migrations/                 # future schema; none created
└── tests/
    ├── contract/
    ├── integration/
    ├── acceptance/
    └── load/
frontend/
└── src/
    ├── budget/
    ├── settings/
    └── review/
```

**Structure Decision**: One backend owns financial writes; browser views never own accounting.
The retention worker shares the backend boundary, rather than becoming another financial writer.
Review pages remain read-only. Future code paths identify builder context, not authorization to
create them during this homework session.

## Analysis Refinement and Downstream Handoff

This rerun addresses analysis findings I1 and U1 without changing the confirmed business rules.

- I1: GET /budget now has mandatory configuration-revision metadata. Settings browser initialization
  and conflict refresh depend on that US2 query; independent domain/API testing still uses seeded
  revisions. Configuration revisions advance when accepted settings or scheduled rollover change
  their defined configuration state, not on ordinary spending. See TD-008 and the interface contract.
- U1: the monthly observation protocol defines flows, deadlines, UTC reporting month, 60-second
  slots, no-traffic checks, combined/per-flow results, unknown evidence and sampling limitations.
  See TD-009 and the service-level-indicators contract. Approved target values remain unchanged.

**Task reconciliation completed by the subsequent explicitly requested tasks stage** (IDs below refer to the refreshed list):

| Existing task / section | Required reconciliation |
| --- | --- |
| T015, T019 | Verify configuration revision advances when scheduled rollover takes effect before stale-edit checks. |
| T035, T038 | Require Budget-Configuration-Revision from the same snapshot; no-store; remove configuration-revision ETag language. |
| T042, T043 | Cover missing/malformed revision, boundary rollover staleness, and unchanged-state transport retries. |
| T046 | Add dependency on T038 and initial authenticated revision retrieval; no guessed header value. |
| T047, T048; US3 checkpoint and dependency graph | Cover refresh/new deliberate command versus same-identity retry; browser acceptance depends on US2 query, while domain tests remain independent. |
| T056–T058 | Own instrumentation, independent collector, slot accounting, deterministic aggregation tests and the exact SLI contract. |
| T062, T063, T064 | Keep short-load evidence separate from full-month observation; require completeness, incident reconciliation and explicit unknown evidence before readiness claims. |

The requested tasks refresh now covers these points in `tasks.md`; every task remains pending.
This status update records document synchronization only. It does not execute any implementation
work or invoke the analyze stage.

## Beginning and Ending Context

**Observed beginning**: TASKS.md, specification example, Spec Kit templates/scripts, adopted
constitution, validated spec/checklist. No feature backend, schema, auth service, real banking
provider, frontend, fixture runner, or live performance evidence exists for this feature.

**Ending of this stage**: Written architecture, model, contracts, research decisions, and validation
guide. Existing product decisions are unchanged. The subsequent explicitly requested submission
stage assembled root specification.md, agents.md, Copilot rules and README.md, integrating the
synchronized objective-linked task list. This is documentation evidence only.

**Hypothetical beginning of a later implementation**: A disposable PostgreSQL instance; pinned
toolchain; synthetic authority/coordinator adapters satisfying dependency contracts; new user/card
fixtures; controllable clock and fixed tzdata; no production data or credentials.

**Hypothetical ending of a later implementation**: Paths in the source tree, schema constraints,
transactional flows and retention worker, executable fixture/test harness, and measured reports
for the agreed scope. None of those artifacts or measured outcomes is claimed now.

## Phase 0 — Research Outcome

[research.md](research.md) resolves all technical-context choices with rationale and alternatives.
Primary sources were consulted for supported version baselines, PostgreSQL transaction behavior,
exact representation, clock semantics, and security/audit guidance. Two read-only research reviews
checked concurrency and retention/access hazards. No research experiment or benchmark was run.

## Phase 1 — Design Outcome

1. Serialize every mutable cardholder flow on the permanent root, then deterministically ordered
   period/operation rows. No per-card allowance and no remote calls under lock.
2. Resolve receipt identity and authoritative evidence revisions under that boundary. On approval,
   sample live time after lock wait; freeze original approval period and UTC bounds.
3. Commit counters, normal lifecycle state, receipt, and required audit event atomically before reply.
   Remote execution and upstream identity fencing must satisfy their explicit contracts.
4. Expose only two owner budget values. Setting receipts explain immediate/next-period effect.
   Internal audit access requires a current assignment on every page/replay. Mandatory configuration revision metadata enables the
    settings browser flow to use the existing owner query without adding a third budget value.
5. Preserve pending reservations and refund identities beyond audit expiry; no destructive financial
   cleanup is invented. Expired audit details are filtered and disposed across controlled copies.
6. Provide typed outcomes for invalid/forbidden/insufficient/unavailable/conflicting/exception states;
   never silently turn uncertain approval into a new operation.

## Traceability and Verification Map

| Objective | Product coverage | Design evidence | Future verification |
| --- | --- | --- | --- |
| MO-001 shared hard budget | FR-002/007–012/019–024/028/030–032 | Root transaction, money/identity entities, banking contract | AC-ENFORCE, AC-SHARED, AC-SCOPE, AC-FEE, AC-RES, AC-MONEY; concurrent separate DB sessions |
| MO-002 settings | FR-001/015–016/022–023/025/027 | Configuration revision and schedule state; owner contract | AC-LIMIT, AC-CHANGE, AC-VALID, AC-INIT, AC-CONTROL |
| MO-003 lifecycle/periods | FR-005–006/011–014/017–018/024/033–035 | Frozen periods, original links, exception state | AC-PERIOD, AC-TZ, AC-ZONE, AC-REF, AC-EXCEPTION; midnight lock-wait and ambiguous-boundary fixtures |
| MO-004 views/access | FR-001/020/029/036 | Two-value coherent snapshot; assignment authority | AC-VIEW/AC-AUTH; revoked assignment and replay cases |
| MO-005 evidence/quality | FR-003–004/026/037; NFR-001–006 | Audit separation, retention/read cutoff; TD-007 workload | AC-AUDIT/AC-UNAVAILABLE; old refund/replay after audit expiry, load percentile and availability methodology |

Acceptance scenario identifiers refer to [spec.md](spec.md). The complete FR table remains there;
the model and contracts refine its implementation guardrails without redefining business rules.

## Deployment Gates and Limitations

- No live approval until authoritative versions, coordinator idempotency, source replay and
  reconciliation agreements have been demonstrated.
- No financial-reference purge until a separate justified retention/disposition policy is adopted.
  The 90-day audit policy is not a bank-wide financial retention policy.
- No compliance certification or jurisdiction is selected by this design.
- No production-readiness claim until implementation, security review, real source integration,
  recovery/restore testing, measured load/availability, and dependency support checks pass.
- Research choices are not proven by documentation lint. Backend, UI, CPU, concurrency behavior,
  latency and availability remain untested.

## Document Validation Results

The initial seven planning/design files passed their recorded document checks. This refinement adds
an eighth design artifact and is checked for local links, requirement/scenario identifiers, Markdown
fences, whitespace, revision terminology and unchanged spec/tasks contents. Those checks establish
document properties only. The earlier analysis identified I1/U1; this plan records their design
resolutions; the subsequently requested tasks stage reconciled the task list. This planning record
does not claim a new analyze-stage result.
Backup physical-disposal evidence remains an explicit deployment qualification. No application,
database, race, load, recovery or monthly availability test ran.

## Complexity Tracking

No constitution exceptions require justification. PostgreSQL transactions and explicit source
contracts are necessary for the selected financial invariants. Microservices, distributed locking,
Redis allowance caches, event-sourcing infrastructure, and an autonomous reconciliation editor
were rejected as unnecessary scope/complexity for this educational version.
