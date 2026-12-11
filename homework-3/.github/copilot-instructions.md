# Project Instructions — Card Spending Limits

## Project Context

Use [specification.md](../specification.md) for scope and expected behavior, the
[architecture plan](../specs/001-card-spending-limits/plan.md) for component boundaries, and the
[data model](../specs/001-card-spending-limits/data-model.md) for canonical field constraints.
Preserve stable requirement and task identifiers. Update affected specifications, contracts and
verification expectations together. Surface conflicting requirements or missing business decisions
before changing behavior; do not invent financial policy or stakeholder permissions.

## Naming and Architecture

- Follow the documented Go/PostgreSQL backend and React/JavaScript ES2022 client architecture.
  Recheck compatibility and lock dependency versions before introducing or updating packages.
- Use idiomatic Go names, gofmt, explicit errors and small functions. Keep JavaScript formatting
  consistent with the project. Avoid unrelated dependencies and broad refactors.
- Keep financial rules in domain/application modules, persistence in transaction-scoped repositories,
  and HTTP/UI concerns in their own layers. Browser state must not own accounting calculations.
- Name monetary values by role and unit: principal_cents, reserved_cents, configured_cents.
  Distinguish command, operation, event-delivery and refund identities; do not use one generic ID
  for different idempotency scopes.

## Financial and Transaction Patterns

- Use checked integer cents and canonical USD decimal strings. Never use binary floating point,
  implicit rounding or client-supplied counters for financial calculations.
- Preserve one shared cardholder budget across supported cards/accounts. Apply configured-amount
  bounds and whole-dollar precision separately from exact-cent operational accounting.
- Count included principal only. Exclude fees, cash principal and verified own-transfer principal.
  Unknown recipient ownership counts as another recipient; unknown funding attribution fails closed.
- Serialize every budget-affecting writer on the permanent cardholder root, then lock affected
  child records in deterministic order. Use the live post-lock clock and frozen approval periods.
- Commit financial effects, idempotent receipts and required audit evidence atomically. Audit-write
  failure rolls back the mutation. Never perform remote network I/O while holding financial locks.
- Reserve on approval; replace the reservation once on unchanged-principal settlement. Release only
  on definitive full cancellation/failure. Timeout or elapsed time never establishes finality.
- Preserve original-period attribution and deduplicate financial effects. Retry uncertain commands
  with their original identity and payload; reconcile before attempting a new approval.
- Do not reset consumption on configuration changes, disable the control, invent financial
  corrections or give internal reviewers write authority. Follow the specification for scheduling,
  refunds, exceptions and recurring amounts.

## Interfaces and Access Control

Follow the [budget interface contract](../specs/001-card-spending-limits/contracts/budget-interface.md)
and [banking event contract](../specs/001-card-spending-limits/contracts/banking-events.md).

GET /budget exposes exactly two monetary values plus mandatory Budget-Configuration-Revision
metadata and Cache-Control: no-store. The configuration revision is not a whole-budget ETag.
Settings initialization and conflict refresh obtain the current revision through the owner query;
reject missing/malformed revisions and preserve due rollover when rejecting a stale edit.

Verify identity and current ownership/assignment on every request, replay, result lookup and audit
page. Never trust browser roles, ownership assertions, clocks or stale permission caches. Preserve
TLS, secure HttpOnly sessions and CSRF protections. Internal oversight is assigned-only and read-only.
Do not introduce unapproved export, impersonation, override or reconciliation-edit surfaces.

## Sensitive Data and Audit

Use synthetic data in examples, fixtures and tests. Never log full PAN, card security codes,
credentials, authentication headers or raw sensitive payloads. Use opaque identifiers, allowlisted
audit fields and bounded-cardinality metrics without user/card labels.

Detailed audit expires after 90 elapsed days. Enforce access cutoff and restore filtering without
deleting financial identities, counters or refund/reservation links. Backup snapshot age does not
prove per-record physical disposal. Financial-source and monitoring retention require their own
policies; do not invent legal obligations or claim compliance without supporting evidence.

## Verification and Failure Handling

Verify observable behavior and financial invariants. Include exact-money boundaries, separate-session
PostgreSQL concurrency, duplicate/out-of-order events, lost commit responses, month/zone boundaries,
stale configuration revisions, revoked permissions and audit expiry/restore. Use isolated disposable
databases; mocks and a language race detector do not establish database transaction correctness.

Keep invalid input, forbidden access, conflicts, limit exceeded, unavailable state and financial
exceptions distinct. Never fabricate zero allowance, release uncertain reservations or show stale
successful data when reliable state is unavailable. Reconcile summaries with underlying financial records.

Follow the [SLI contract](../specs/001-card-spending-limits/contracts/service-level-indicators.md).
Retain missing observations in the expected schedule and distinguish sampled availability from
continuous-time claims. Report actual commands, results and limitations. Planned tests, document
checks and short load runs must not be presented as executed application verification or proof of
monthly availability.
