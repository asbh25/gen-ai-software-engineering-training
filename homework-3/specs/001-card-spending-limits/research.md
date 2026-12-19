# Research and Technical Decisions

**Date**: 2026-12-11
**Scope**: Phase 0 documentation research for [spec.md](spec.md). No implementation or runtime experiment.
Business decisions D-001–D-046 remain owned by the student. TD entries below are technical design
choices or explicitly bounded educational assumptions, not additional banking policy.

## TD-001 — Application and Version Baseline

**Decision**: A modular Go web service with PostgreSQL and a small React browser client. Baseline:
Go 1.27.5, PostgreSQL 18.x with a supported patched minor, React 19.3, JavaScript ES2022.
Lock exact dependency patches and recheck support/security before any hypothetical implementation.

**Rationale**: One transactional boundary is easier to inspect for a shared budget than distributed
financial writers. The two-value view needs little frontend machinery. Go's standard HTTP/testing
packages keep the proposed backend dependency surface small.
**Alternatives considered**: Rails would also suit a transactional application; a microservice per
capability adds cross-service consistency work without a demonstrated 100-user need. SQLite-only
validation would not verify the chosen PostgreSQL locking behavior.

**Verification**: The [Go release history](https://go.dev/doc/devel/release) lists Go 1.27.5;
[React versions](https://react.dev/versions) documents 19.3. PostgreSQL 18 documentation remains
available as a supported-major baseline; choosing it does not claim it is the latest major.
The proposed PostgreSQL driver is pgx v5.13.0, whose package baseline was checked in the
[official package documentation](https://pkg.go.dev/github.com/jackc/pgx/v5).
No packages were installed or version compatibility tested.

## TD-002 — Shared Transaction Boundary

**Decision**: PostgreSQL READ COMMITTED, with every budget-affecting writer first taking a row lock
on one permanent cardholder control row. Then lock affected periods and operations in deterministic
ID order. Configuration, rollover, approval, settlement, cancellation, refund, and reliability flags
all follow the same discipline. Never serialize only on the current-period row.

**Rationale**: The common root covers first-period creation, cross-card contention, and adjustments
to old periods. Store decision identity, counters, operation state, and required audit evidence in
one transaction; emit success only after commit. A transaction rollback leaves none of those effects.
**Alternatives considered**: SERIALIZABLE is viable but requires retrying complete aborted transactions;
per-card locks fail the shared-budget invariant. Redis/distributed locks are unnecessary here.

PostgreSQL documents [row-lock behavior](https://www.postgresql.org/docs/18/explicit-locking.html),
[isolation](https://www.postgresql.org/docs/18/transaction-iso.html), and
[transaction atomicity](https://www.postgresql.org/docs/18/tutorial-transactions.html).
Remote payment execution is not part of this database transaction. The hypothetical coordinator
must execute only a durable approved operation and correlate later results by the same identity.

## TD-003 — Money and Identity

**Decision**: Exact signed 64-bit integer cents in Go and PostgreSQL bigint. Checked conversion,
arithmetic, and bounds before persistence. Configuration is 100–1,000,000 cents and divisible by
100; supported positive operation principal can include cents. Wire amounts are canonical USD
decimal strings; never parse money through a binary floating-point value.

Use separate stable command, authorization-operation, lifecycle-event, and refund identities.
Persist normalized fingerprints and original outcomes. Same identity/same payload replays one
outcome; a different payload using an existing identity is a conflict, not a new effect.
No 90-day financial identity expiry is introduced.

**Rationale**: This follows exact-cent business rules without implicit scale rounding.
**Alternatives considered**: Exact numeric is also viable; binary float and scale-coercion rounding
would violate the selected rules. A delivery ID alone cannot deduplicate business-equivalent replays.
[Numeric types](https://www.postgresql.org/docs/18/datatype-numeric.html) distinguish exact and inexact
types; [constraints](https://www.postgresql.org/docs/18/ddl-constraints.html) support local bounds and
unique identities. Cross-record consistency still needs the root transaction and reconciliation.

## TD-004 — Period and Approval Time

**Decision**: After acquiring the cardholder root lock, sample the database's live clock, select or
materialize the period, and persist that instant as approved_at if the transaction commits.
Do not use a timestamp sampled before waiting for the lock. Freeze UTC bounds, zone identifier,
tzdata version, and calendar label. Never recompute an existing operation's period.

At rollover use the valid profile value current at that serialized boundary; accepted updates
before it are therefore reflected, later updates wait until the following period. Catch up missed
periods in order without accruing unused allowance. Profile revisions and money mutations must
use the same root discipline in this hypothetical integration.

**Alternatives considered**: Transaction-start timestamps can misattribute requests waiting across
midnight. Recomputing old boundaries after a tzdata update can move historical transactions.
[PostgreSQL clock functions](https://www.postgresql.org/docs/18/functions-datetime.html#FUNCTIONS-DATETIME-CURRENT)
distinguish the live clock from transaction-start time.

Boundary resolver verifies a unique mapping for the target local month boundary. An ambiguous or
nonexistent boundary is an unavailable/reconciliation case under FR-026, not an arbitrary choice of
earliest/latest instant. [Go time.Date](https://pkg.go.dev/time#Date) does not guarantee which zone is
chosen for ambiguous/skipped local times; calling it blindly is insufficient.

## TD-005 — Trust, Authorization, and Lifecycle

**Decision**: Identity, eligibility, source funding, profile, and reviewer assignments have explicit
hypothetical authoritative adapters in [dependencies.md](contracts/dependencies.md). Browser payloads
cannot assert ownership, roles, approval time, or period. Obtain remote evidence before locking;
under the root lock verify its version/validity against the integrated authority. No remote calls
inside a financial transaction. If an atomic authority/version guarantee cannot be provided, the
adapter is not ready for live approval; fail closed, rather than label a stale cache authoritative.

Recheck authorization on every request, including idempotent result lookup and audit pagination.
Lifecycle state is separate from reconciliation state. Unknown result retains a reservation;
unmatched/out-of-order/conflicting financial evidence is preserved for reconciliation, not guessed.
Internal reviewers never gain correction rights.

**Alternatives considered**: Trusting a client-supplied owner or replaying an old permission decision
would bypass the agreed access boundaries. See [OWASP authorization guidance](https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html).

## TD-006 — Retention and Evidence

**Decision**: Audit details expire at recorded_at + 90 elapsed days. Apply the cutoff to reads,
exports, queues, replicas, and restored backups. Physically remove expired payloads through a
retention worker; an always-enforced read cutoff prevents scheduler delay exposing expired detail.
Backups use a maximum 90-day snapshot lifetime in this educational topology; restores run the purge
before serving. A snapshot taken on an audit record's day 89 could still contain it after its day-90
cutoff: snapshot lifetime alone is not proof of per-record physical disposal. Backup access remains
restricted; production retention review must demonstrate payload/key disposal across backup copies
against the adopted policy. Restore filtering proves the ordinary-access cutoff, not that stronger
physical-erasure claim. Disabled ordinary exports avoid unmanaged copies.

Financial correctness metadata is a separate store/class: stable operation/refund identities,
period links, principal/status, counters, and unresolved obligations. Audit deletion cannot cascade
into it. No destructive financial-reference cleanup is designed into this exercise. This is not
approval for indefinite retention of all personal financial data: real source-record retention,
replay horizons, lawful disposition, and reconciliation authority are production prerequisites.

**Alternatives considered**: Keeping full audit payload forever conflicts with the selected 90 days;
expiring all financial identities at 90 days enables duplicate effects and breaks late refunds.
[OWASP logging guidance](https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html)
informs protection and disposal across log copies; it establishes no project-specific legal period.

## TD-007 — Validation and Measured Targets

**Decision**: Go standard unit/HTTP tests, real PostgreSQL integration tests, deterministic clock/source
fixtures, manual browser flow checks, and a future load harness. See [quickstart.md](quickstart.md).
Measure 100 active users for 30 minutes, with 80 evaluation and 20 read users, one request per second
per user, two eligible cards each, and a seeded 1,000,000-operation reference dataset. These workload
parameters are proposed reproducibility assumptions, not measurements or additional business rules.
Use both distributed users and a hot-cardholder contention case.

**Rationale**: Tests must exercise actual transaction behavior and boundaries, not mirror methods.
**Alternatives considered**: Mock-only concurrency tests do not establish PostgreSQL behavior;
averages do not establish p95. A load test cannot prove a monthly availability target.

## TD-008 — Configuration Revision Delivery and Story Dependency

**Decision**: Successful GET /budget always supplies Budget-Configuration-Revision, mapped to
CardholderControl.revision, plus Cache-Control: no-store. The header and two budget values share
one post-rollover transaction. Settings initialization and conflict refresh use this existing query.
US3 domain/API tests use seeded revisions; the browser flow depends on the US2 query, not its page.
A scheduled amount taking effect increments the configuration revision as well as accepted settings.

**Rationale**: A required expected_revision must have a defined source. An optional header leaves
initial form submission undefined. A configuration-only revision cannot validate the complete budget
snapshot, because spending changes available allowance independently. The custom header avoids
claiming those distinct snapshots are unchanged.
**Alternatives considered**: Moving the whole query into foundation would restructure more tasks;
a separate revision-only endpoint adds an unnecessary interface. A full-snapshot ETag would require
broader revision semantics. [RFC 9110 section 8.8.3](https://www.rfc-editor.org/rfc/rfc9110.html#name-etag)
defines ETag as a validator for the selected representation; the custom header is our design choice.

## TD-009 — Monthly Availability Observation Protocol

**Decision**: Use the explicitly assumed educational protocol in
[service-level-indicators.md](contracts/service-level-indicators.md): UTC calendar-month observation,
60-second slots, independent checks of allowance evaluation and owner budget read, conservative
AND aggregation, and explicit unknown/missing-sample accounting. Do not pool request counts or
infer a calendar-month result from the 30-minute load test.

**Rationale**: Fixed scheduled checks continue without user traffic. Per-flow results prevent a
healthy read endpoint from masking failed evaluation. Unknown observations remain visible rather
than improving the result. Sampling is an estimate, not proof of continuous uptime.
**Alternatives considered**: Request-only success ratios cannot observe idle periods; averaging
flow percentages hides one failed flow; omitting monitoring gaps rewards missing evidence. The
one-minute cadence and UTC reporting month are proposed engineering assumptions, not new financial
period rules, a verified industry requirement, or a change to the approved >=99.9% target.

## Research Completion

No technical-context clarification tokens remain. Normal-flow design is concrete. Hypothetical
authority guarantees and financial-retention/legal prerequisites are explicit deployment gates,
not claims of existing services, compliance, or implementation readiness.
The initial read-only research reviews checked transaction consistency and retention/access boundaries.
Two further read-only reviews checked revision delivery/story dependencies and monthly observation
semantics during the plan refinement. No experiment, probe, load test, or monthly observation ran.
