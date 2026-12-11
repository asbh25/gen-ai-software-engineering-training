# Agent Guidelines — Homework 3

## Scope and Authority

This is a documentation-only assignment for the shared monthly card spending limit. Read
[TASKS.md](TASKS.md), the [constitution](.specify/memory/constitution.md),
[specification.md](specification.md), the relevant working design documents and this file before
making changes. The student's actual instructions take precedence over workflow defaults.

Produce and maintain English documents. Explain decisions and ask questions in Ukrainian.
The student permits up to three questions per batch; wait for answers to dependent business
questions. Explain meaningful alternatives and their consequences. Never choose important business
rules, a legal jurisdiction, retention obligations or new stakeholder powers silently. Ask or
record an explicit unresolved item. Label technical assumptions and proposed priorities.

Do not create application code, executable application tests, migrations, working APIs/UI, install
dependencies, deploy or execute the future task list. Small document-validation commands may read
and check documentation; they are not application verification. Run only the requested Spec Kit
stage. Do not interpret a template's code-generation prompt as implementation authorization.

## Document Ownership and Traceability

- The root specification is the consolidated submission. Source product requirements live in
  specs/001-card-spending-limits/spec.md; architecture/research/contracts/model and tasks refine them.
- Preserve stable MO, FR, AC, NFR, SC, D, TD and T identifiers. Link each task to its objective and
  verification; keep explicit paths, prerequisites and Done when criteria.
- Canonical field constraints live in data-model.md. Every constrained Entity.field must have an
  explicit resolving citation in an implementing task; generic entity or test-only references do not count.
- Synchronize the submission copy and affected working artifacts whenever authorized changes alter
  their shared content. Surface conflicts instead of silently selecting a preferred copy.
- Keep all future task boxes unchecked until actual completion evidence exists. Written tasks are
  not completed implementation. Avoid speculative status changes in historical stage descriptions.
- Editor guidance is a concise entry point, not a second business-policy source.

## Proposed Stack and Code Conventions

The documented future baseline is Go 1.27.5 with pgx v5.13.0, PostgreSQL 18.x at a supported patched
minor, and React 19.3/JavaScript ES2022. These are planning assumptions, not installed or proven
compatible components. A separately authorized implementer must recheck and lock versions.

Future Go uses gofmt, idiomatic names, explicit errors and small domain/application/persistence/
transport modules. Keep domain money/state rules independent of HTTP and browser state. Future
JavaScript follows one consistent formatter and project naming convention; do not add a framework
or formatting dependency during this homework. Name monetary values with their units and role.
Do not use vague balance fields when configured amount, net debit and reservations differ.

## Financial Invariants

Preserve the detailed FR/D rules in the specification. In particular:

- One cardholder has one shared budget across all supported cards/accounts. New eligible users
  receive the full USD 1,000 default; legacy migration is excluded.
- Configured amounts are whole USD 1–10,000. Exact cent precision applies to accounting and wire
  decimal strings. Use checked integer cents; never round invalid configuration or use binary float.
- Count included principal; exclude all fees, cash principal and verified own-transfer principal.
  Unknown recipient ownership counts as another recipient. Unknown funding attribution fails closed.
- Reserve at approval; same-principal settlement replaces once; definitive full cancellation/failure
  releases once. Unknown outcomes and elapsed time never release reservations.
- Preserve original approval period, operation/refund identities and frozen bounds. Later-month
  refunds affect original history only; no unused carryover or current-period inflation.
- Increases apply now; decreases next period; accepted later changes supersede schedules; submitting
  the active amount cancels a pending decrease. No control deactivation or internal override.
- Changed principal or contradictory/unmatched financial facts become preserved exceptions, not
  guessed adjustments. An internal reviewer has no correction authority.

## Consistency and Interface Guardrails

All budget-affecting writers use the permanent cardholder root and deterministic child lock order.
Use the live post-lock clock. Commit financial effects, receipt and required audit evidence atomically;
audit failure rolls back mutation. Never perform remote I/O while holding the financial lock.
Authoritative revisions must satisfy the commit fence; a TTL cache alone is not authoritative.

Separate request, operation, event-delivery and refund identity. Retry uncertain results using the
same identity/payload and current authorization; do not invent another approval or expire replay keys
with audit details. Remote payment execution needs its own coordinator guarantee.

GET /budget contains only two monetary values. Mandatory Budget-Configuration-Revision metadata
and no-store follow the interface contract; the revision is not an ETag for available allowance.
Settings obtain the current revision at initialization and after conflict. Due rollover precedes
stale-edit checks; rejecting the edit does not undo rollover. Preserve the T046 dependency on T038.

## Security, Privacy and Compliance

Use synthetic data only. Never include full PAN, security codes, credentials, authentication headers,
real bank payloads or secrets in examples, fixtures or diagnostics. Use opaque identities and
allowlisted audit/metric fields. Do not add high-cardinality user/card labels to metrics.

Recheck owner/assigned-reviewer access on every request, replay, lookup and pagination page.
Browser-supplied owner/role/clock/period values are not authoritative. Preserve proposed TLS,
secure HttpOnly sessions and CSRF protections. Internal oversight is assigned-only and read-only;
no arbitrary enumeration, export, correction or impersonation endpoint is authorized.

The 90 elapsed days apply to detailed audit, not all financial records or monitoring data. Enforce
read cutoff and restore purge without deleting financial identities/counters/links. Snapshot age
does not prove physical disposal. Record jurisdiction, source retention, lawful disposition and
external correction authority as deployment gates; never assert legal compliance or certification.

## Edge Cases and Verification

State the actor-visible result, financial state and required evidence for every important failure.
Keep limit exceeded, invalid input, forbidden, conflict, unavailable and reconciliation exceptions
distinct. Never show a fabricated zero allowance or stale successful view when state is unknown.

Future verification must include exact-money boundaries, cross-card contention with separate real
PostgreSQL sessions, lost commit responses, same-identity replay, duplicate/out-of-order lifecycle,
refunds across months, lock waits across midnight, profile transitions, scheduled revision changes,
revoked permissions and audit expiry/restore. Reconcile summaries against financial records.
Use isolated disposable fixtures; mocks alone do not establish database behavior.

Tests described in documents are planned. Do not claim they ran. Meaningful behavior tests are
required where specified; do not claim TDD from compile/setup failures or add mirrored-method tests.
The 100-user/30-minute workload measures its scoped latency behavior only. Monthly monitoring
follows the SLI contract: both flows, fixed schedule, missing samples, incident reconciliation and
sampling limitations. A short run cannot prove monthly or uninterrupted availability.

## Review and Completion

Before reporting document completion, check assignment deliverables, local links, stable identifiers,
requirement/task/scenario coverage, exact field citations, dependencies, parallel file ownership,
English content and consistency with confirmed decisions. Review the root task copy against tasks.md.
Report what changed and what document checks ran. Separate assumptions, unresolved deployment gates,
planned tests and actual evidence. Do not commit, publish or message others unless explicitly asked.
