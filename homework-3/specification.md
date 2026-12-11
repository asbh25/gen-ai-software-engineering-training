# Shared Monthly Card Spending Limit Specification

**Student**: Andrii Suboch
**Assignment**: Homework 3 — Specification-Driven Design
**Date**: 2026-12-11
**Status**: Assembled documentation submission; no application implementation or runtime validation.

## Document Map and Authority

This submission integrates the product requirements, design guardrails and full future task list.
The source working artifacts remain under [specs/001-card-spending-limits/](specs/001-card-spending-limits/plan.md):
[product spec](specs/001-card-spending-limits/spec.md),
[plan](specs/001-card-spending-limits/plan.md),
[research decisions](specs/001-card-spending-limits/research.md),
[data model](specs/001-card-spending-limits/data-model.md),
[tasks](specs/001-card-spending-limits/tasks.md) and
[validation guide](specs/001-card-spending-limits/quickstart.md).
The [constitution](.specify/memory/constitution.md) governs the package.

Stable MO/FR/AC/NFR/SC/D/T identifiers are preserved. This file is the consolidated submission
view of those working artifacts, not a second independently evolving policy. Changes must be
reconciled across the affected source sections and this submission; do not silently prefer one
conflicting copy. Canonical field constraints remain in data-model.md and are explicitly linked
from the implementing tasks below.

All application paths, endpoints, functions, migrations and tests in this document describe future
work. Creating this specification does not authorize execution of its implementation tasks.
Documents are English; explanations and student questions are Ukrainian. The student's current
workflow permits up to three questions at a time; wait for the relevant answers before resolving
important business decisions. Do not advance Spec Kit stages automatically.

## High-Level Objective

Enable a cardholder to control cumulative monthly principal spending across all supported cards
with one predictable USD budget, while assigned internal reviewers inspect decisions without
changing the user's limit.

**Scope boundary**: New cardholders without previous system operations; personal physical/virtual
USD debit cards; purchases and outgoing card-funded card-to-card/IBAN transfers evaluated before
authorization. Cash withdrawal principal, verified own transfers and all fees are excluded;
credit/corporate/joint cards, currency conversion, legacy migration, uncontrolled offline debits,
and automatic correction of changed final-debit principal are outside this version.

## Stakeholders and Access Boundaries

| Stakeholder | Allowed actions | Boundary |
| --- | --- | --- |
| Cardholder | Read their effective limit/available allowance; submit valid amount changes. | Own budget only; cannot disable, delete or bypass the control. |
| Assigned internal operations/compliance reviewer | Read assigned cardholders' budgets and retained audit evidence. | No amount override, financial correction, impersonation or unassigned-user disclosure. |
| Trusted banking coordinator/lifecycle source | Request evaluation and deliver authoritative financial facts through service interfaces. | Verified service identity and stable business identities; no live integration is assumed. |
| External identity/profile/assignment and reconciliation authorities | Supply commit-valid evidence and trusted resolution under dependency contracts. | Administration/correction workflows are external prerequisites, not reviewer permissions. |

## Mid-Level Objectives

| ID | Observable objective | Verification |
| --- | --- | --- |
| MO-001 | Enforce one shared monthly budget across supported cards without duplicate consumption or concurrent over-approval. | Boundary, cross-card, concurrency, and lifecycle scenarios. |
| MO-002 | Let an owner configure a valid whole-dollar limit with predictable immediate/scheduled effects. | Range, precision, authorization, and scheduling scenarios. |
| MO-003 | Attribute spending, cancellations, and refunds consistently to periods, including zone transitions. | Period-boundary, refund, and unknown-result fixtures. |
| MO-004 | Let the owner see current limit and available allowance, and restrict internal oversight to assigned users. | Read-view and positive/negative access review. |
| MO-005 | Supply reviewable, privacy-conscious audit evidence and meet stated assumed service targets. | Audit retention/privacy review and documented future load/availability checks. |

## User Stories

### User Story 1 — Spend Within a Shared Budget (Proposed Priority: P1)

As a cardholder, I want purchases and eligible transfers from any supported card to use the same
allowance, so changing cards does not multiply my budget.

**Why this priority**: Enforcement is the feature's core business outcome.
**Independent test**: Start from the new-user automatic default and exercise approval/rejection and lifecycle
events across two supported cards; a settings interface is not needed to verify this slice.
**Acceptance**: AC-ENFORCE-001/002/003, AC-SHARED-001/002, AC-SCOPE-001 through AC-SCOPE-004,
AC-RES-002/003/004, AC-UNAVAILABLE-001, AC-EXCEPTION-001.

### User Story 2 — View Current Budget (Proposed Priority: P1)

As the owner, I want to see my effective configured limit and current available allowance.
The selected view contains these two monetary values only; it does not include detailed consumption,
reservation, pending-change, period/zone, or history panels.

**Independent test**: Use a known shared-budget fixture and verify both displayed values and denial
of another cardholder's access. **Acceptance**: AC-VIEW-001 and MO-004 access checks.

### User Story 3 — Change My Limit (Proposed Priority: P2)

As the owner, I want to choose a whole-dollar limit within USD 1–10,000. Increases apply immediately;
decreases apply next period. The amount persists, and a later accepted change supersedes the old
schedule. Update receipts state what was accepted and when it takes effect.

**Independent test**: Given a valid existing default, submit valid/invalid changes and advance the
period boundary; inspect configuration and outcomes without a payment flow.
**Acceptance**: AC-LIMIT-001/002, AC-CHANGE-001/002, AC-VALID-001/005/006.

### User Story 4 — Review Assigned Cardholders (Proposed Priority: P3)

As an authorized internal reviewer, I want read-only access to my assigned cardholders' limits and
retained audit evidence, so I can investigate outcomes without changing financial policy.

**Independent test**: Fixtures with assigned/unassigned cardholders, expired audit events, and attempted
writes. **Acceptance**: AC-AUTH-002, AC-AUDIT-001/002.

Priorities above are proposed document ordering based on feature dependencies, not an approved
release schedule. All four stories remain in scope.

## Acceptance Scenarios

All amounts below are synthetic USD values. These are future verification expectations, not executed
tests. Otherwise-valid operations must also satisfy independent banking checks.

| ID | Given / When | Then | Requirements |
| --- | --- | --- | --- |
| AC-ENFORCE-001 | Available USD 300; all other checks satisfied; request USD 300. | Approve and reserve 300; available becomes zero. | FR-011, FR-019 |
| AC-ENFORCE-002 | Available USD 300; request USD 500. | Reject entirely, report limit exceeded, create no reservation. | FR-019 |
| AC-ENFORCE-003 | Different cards of one owner concurrently request USD 300 and 400 against USD 500. | Never approve both against that budget; combined new reservations cannot exceed 500. | FR-019, FR-020 |
| AC-SHARED-001 | Shared USD 1,000; card A purchase 600, then card B eligible transfer 300. | Shared remaining allowance is 100; separate card budgets are not created. | FR-002, FR-020 |
| AC-SHARED-002 | Two independent cardholders; one incurs spending. | The other cardholder's allowance is unchanged. | FR-001, FR-020 |
| AC-SCOPE-001 | Eligible purchase or card-to-card/IBAN transfer to another recipient is approved. | Its principal reserves the shared allowance. | FR-007, FR-009, FR-011 |
| AC-SCOPE-002 | Cash withdrawal principal is classified. | It does not consume this allowance; other banking controls remain separate. | FR-007 |
| AC-SCOPE-003 | Transfer destination is verified as owned by the same cardholder. | Transferred principal does not consume this allowance. | FR-008 |
| AC-SCOPE-004 | Destination ownership cannot be verified. | Count principal as another-recipient transfer, subject to normal checks. | FR-031 |
| AC-FEE-001 | Eligible transfer principal USD 1,000 plus fee USD 10. | Consume 1,000, not 1,010; all other fees are also excluded. | FR-010 |
| AC-RES-002 | Operation approved for USD 100 is finally debited for 100, same or later month. | Replace its original reservation once; total contribution is 100, not 200. | FR-011, FR-018 |
| AC-RES-003 | Pending USD 100 operation receives confirmed full cancellation or definitive failure. | Release that reservation once in its original period. | FR-012 |
| AC-RES-004 | Approved operation times out or its result remains unknown. | Keep its original-period reservation; do not release by waiting or month-end. | FR-012, FR-018 |
| AC-REF-001 | Original-period operation consumed USD 1,000; a linked USD 300 principal refund is credited in that period. | Net contribution becomes 700; allowance increases by 300. | FR-013 |
| AC-REF-002 | Previously applied refund confirmation is delivered again. | Do not restore allowance again. | FR-013, FR-014 |
| AC-REF-004 | January approval/debit of USD 1,000; linked refund 300 credited in February. | January history decreases by 300; February available allowance does not increase. | FR-014, FR-018 |
| AC-LIMIT-001 | Current limit 1,000, net debits 600, active reserves 100; accepted increase to 1,500. | Apply immediately without resetting usage; available goes from 300 to 800. | FR-015 |
| AC-LIMIT-002 | Current 1,000; accepted decrease to 800, with no later changes. | Current remains 1,000; next period uses 800, which then recurs. | FR-015, FR-016 |
| AC-CHANGE-001 | Current 1,000, scheduled 800; accepted increase to 1,200. | Apply 1,200 immediately and remove the 800 schedule. | FR-027 |
| AC-VALID-001 | Existing valid configuration and schedule; submit zero, negative, or amount below USD 1. | Reject without modifying either configuration. | FR-022 |
| AC-VALID-005 | Check configured USD 1 and USD 10,000 against bounds. | Both are within bounds, subject to authority and effective timing. | FR-022 |
| AC-VALID-006 | Submit configured USD 10,001 or USD 1,000.50. | Reject out-of-range or fractional setting without rounding or modification. | FR-022, FR-023 |
| AC-MONEY-001 | Configured USD 10, unused budget; approve eligible purchase USD 2.35. | Reserve exactly 2.35; remaining is 7.65. | FR-024 |
| AC-MONEY-002 | That purchase settles; linked USD 0.35 refund credited in same period. | Contribution becomes 2.00; remaining is 8.00. | FR-013, FR-024 |
| AC-INIT-001 | New user starts on day 20, with no prior included spending. | Automatically provide full USD 1,000, without proration, once valid initial zone is available. | FR-025, FR-033 |
| AC-PERIOD-001 | Limit 1,000; unused 300 at month-end; no other changes. | Next period receives 1,000, not 1,300. | FR-017 |
| AC-PERIOD-002 | Approval January 31, debit February 2, both USD 100. | Consumption stays in January; February allowance is unchanged. | FR-018 |
| AC-TZ-001 | Active period in zone A; profile changes to zone B. | Preserve active boundaries and usage; adopt zone B for next period. | FR-005, FR-006 |
| AC-TZ-002 | Old January ends; zone change applies to February. | Start February exactly at old end; finish March 1 in new zone; no boundary double counting. | FR-034 |
| AC-AUTH-002 | Internal reviewer tries to modify a limit or read an unassigned user. | Deny the action; do not mutate configuration or disclose protected budget data. | FR-001, FR-029 |
| AC-UNAVAILABLE-001 | New operation cannot obtain reliable allowance. | Reject with retryable unavailable outcome; keep existing reservations. | FR-026 |
| AC-EXCEPTION-001 | Approved principal USD 100; final-debit event reports USD 110. | Retain event as reconciliation exception; no automatic adjustment or false normal-success report; fail closed if allowance is unreliable. | FR-035 |
| AC-VIEW-001 | Owner requests current budget; active limit 1,000, net usage/reserves 250.25. | Show USD 1,000 and available USD 749.75; do not add excluded detailed panels. | FR-036 |
| AC-AUDIT-001 | Assigned reviewer accesses audit details before 90 days, then after retention expires. | Authorize only within assignment and retained window; expiry does not reset spending/refund links. | FR-029, FR-037 |
| AC-FEE-002 | Cash withdrawal or verified own transfer has a separate fee. | Neither principal nor fee consumes this spending allowance. | FR-007, FR-008, FR-010 |
| AC-CHANGE-002 | Active USD 1,000, scheduled USD 800; owner validly submits USD 1,000 again. | Clear the 800 schedule; keep 1,000 active and recurring; preserve consumption/reservations. | FR-015, FR-016, FR-027 |
| AC-AUDIT-002 | Review a successful update, rejected update, authorization outcome, adjustment, and exception audit sample. | Required actor/time/target/action/outcome/correlation evidence is present, without prohibited secrets; unauthorized audit alteration is denied. | FR-003, FR-004 |
| AC-ELIGIBILITY-001 | Classify a credit, corporate, joint, non-USD, or uncontrolled offline operation. | It is not treated as a supported normal debit-card flow or silently exempted into approval. Use documented exception/unavailable handling when reliable evaluation is impossible. | FR-021, FR-028, FR-030 |
| AC-ZONE-001 | New user has no valid initial profile time zone and requests an included operation. | Do not approve; request valid profile configuration without substituting UTC. | FR-033 |
| AC-CONTROL-001 | Owner requests deactivation, deletion, zero, or an unlimited flag. | Do not disable the control or replace its valid configuration; allow only valid amount changes. | FR-022, FR-032 |

## Edge Cases and Failure Modes

- Insufficient allowance: full rejection without a new reservation; equality passes this check.
- Missing initial profile zone: block included approvals until a valid zone is supplied; no UTC fallback.
- Unknown approved result: retain original-period reservation until definitive resolution.
- Missing/unreliable allowance: reject new approvals as unavailable, not as insufficient funds/limit.
- Changed final amount, contradictory terminal events, unmatched/excess refunds, or unsupported lifecycle
  values: flag a reconciliation exception rather than silently inventing a financial adjustment.
  Fail closed under FR-026 when trustworthy allowance cannot be established.
- Duplicate business events must not double-reserve, double-settle, double-release, or double-refund.
- Simultaneous card activity shares the same allowance; no business preference between requests is
  specified. Consistency must prevent overspending regardless of processing order.
- New/replaced supported cards participate in the existing cardholder budget; card identity changes
  cannot reset recorded user consumption. Eligibility and ownership come from trusted dependencies.
- Time-zone boundaries have exactly one owner. The active zone is frozen; the next period uses the
  valid profile value at its boundary. Conflicting/stale updates must not produce overlapping periods.
- Card closure/removal cannot delete historical consumption or pending reservations needed to reconcile
  already approved operations.
- Out-of-range or fractional configuration requests leave both active and scheduled settings unchanged.
- The fixed maximum is a product validation rule, not permission for internal staff to impose user caps.

## Functional, Financial and Policy Requirements

### Functional Requirements

Each table entry is normative (MUST/MUST NOT) unless it explicitly identifies a pending question.

| ID | Required behavior | Basis |
| --- | --- | --- |
| FR-001 | Cardholders may manage only their own shared limit. Internal oversight is read-only and limited to assigned cardholders; no internal amount override is authorized. | D-002, D-021, D-035 |
| FR-002 | Apply a cumulative monthly spending control, rather than an independent per-operation cap. | D-001, D-004 |
| FR-003 | Keep attributable audit events for configuration changes, authorization outcomes, lifecycle adjustments, oversight access, and reconciliation exceptions. Capture actor, affected cardholder, time, action, relevant before/after values, outcome, and correlation reference. Protect events against unauthorized alteration. | Constitution IV; D-042 |
| FR-004 | Do not expose full card numbers, security codes, credentials, or secrets in diagnostics, audit examples, or verification fixtures. Use synthetic data in this homework. | Constitution IV |
| FR-005 | Define each cardholder's month using their profile time zone, frozen for the active period. | D-005 |
| FR-006 | Apply profile time-zone changes only from the next period; preserve the active period's boundaries and counted spending. | D-006 |
| FR-007 | Count purchases and outgoing card-funded transfers to others. Exclude cash withdrawal principal. Apply ownership and fee rules separately. | D-008, D-009, D-011 |
| FR-008 | Exclude principal transferred between cards/accounts with verified common cardholder ownership. Do not grant that exemption merely on a user's assertion. | D-009, D-037 |
| FR-009 | Include card-to-card and card-funded IBAN transfers to others. Require trustworthy attribution to the cardholder's in-scope funding; unrelated account transfers are outside the defined scope. | D-010, D-021 |
| FR-010 | For an included purchase or transfer, consume principal only; exclude its fees. Exclude all fees, including those associated with excluded operations. | D-011 |
| FR-011 | Approval immediately reserves principal allowance. Same-amount final debit replaces that reservation once, including when debit arrives in a later month. | D-012, D-019 |
| FR-012 | Release an unused reservation after confirmed full cancellation or definitive failure. An unknown result, timeout, or waiting time alone does not release it. Repeated confirmation cannot release it twice. | D-013 |
| FR-013 | A linked principal refund actually credited in the original approval period restores that period's allowance by the returned principal, including partial refunds. Full principal refund removes that operation's contribution; duplicate confirmation cannot restore it twice. | D-014 |
| FR-014 | A linked refund credited in a later period corrects the original approval period's historical consumption only. It does not increase the refund period's available allowance. | D-015, D-019 |
| FR-015 | Accepted increases take effect immediately; accepted decreases take effect next period. Neither resets existing consumption or reservations. The update receipt states the accepted amount and effective timing. | D-016 |
| FR-016 | The effective configured amount recurs automatically until changed. Apply a scheduled decrease at its effective boundary without requiring monthly reconfirmation. | D-017 |
| FR-017 | Do not carry unused allowance into the next period. Expiry of unused capacity does not release an unresolved reservation. | D-018 |
| FR-018 | Attribute reservations, same-amount final debits, and linked refunds to the period containing successful system approval. Pending reservations stay there after month-end; their later resolution does not occupy or replenish a later period. | D-019 |
| FR-019 | Apply a hard boundary: an otherwise valid principal up to and including available allowance passes the limit check; a larger request is rejected entirely with a limit-exceeded outcome and no reservation. Other banking checks remain independent. Concurrent approvals cannot collectively exceed the same available allowance. | D-020 |
| FR-020 | One cardholder has one allowance across all their supported cards and accounts. Separate cards/accounts do not multiply the budget; different cardholders remain independent. | D-021 |
| FR-021 | Use USD throughout supported configuration, operations, reservations, debits, and principal refunds. Currency conversion and normal multi-currency flows are outside scope. | D-022, D-023 |
| FR-022 | Configured amounts must be within USD 1–10,000 inclusive. Reject out-of-range values without changing the effective amount or an existing valid schedule. A computed available balance of zero remains valid. | D-024, D-025, D-026 |
| FR-023 | Configure only whole-dollar numeric amounts. Reject a nonzero fractional-dollar component without rounding or changing configuration. USD 1.00 denotes a whole dollar; textual formatting is separate from numeric precision. | D-027 |
| FR-024 | Support exact cent amounts for operations, reservations, final principal debits, principal refunds, and available allowance. Do not apply the configured amount's whole-dollar step to accounting. | D-028 |
| FR-025 | Provide an automatic initial USD 1,000 shared limit before manual setup, including its full amount for a first partial month. No proration. Only new cardholders without previous system operations are supported; legacy rollout is outside scope. | D-029, D-030, D-031 |
| FR-026 | Reject a new operation with a retryable unavailable outcome when the applicable limit or trustworthy allowance cannot be determined. Do not label that as limit exceeded or approve unchecked spending. Do not release already approved unknown reservations. Approval-commit uncertainty requires reconciliation before unsafe reapproval. | D-032 |
| FR-027 | A later accepted amount-change request supersedes an earlier scheduled decrease. An increase clears the old schedule; a later decrease replaces it. Rejected requests leave the prior schedule intact. An accepted request equal to the active amount cancels a pending decrease without changing the active amount. | D-033 |
| FR-028 | Support operations evaluated before authorization/debit. Offline or uncontrolled post-fact debits are outside normal scope, not authorized bypasses. | D-034 |
| FR-029 | Authorized internal reviewers can read only assigned cardholders' limits and relevant retained audit records. Deny unassigned access and internal-role modification. Assignment administration is an external prerequisite. | D-035 |
| FR-030 | Support personal physical and virtual USD debit cards. Credit, corporate, and jointly owned cards are outside this version. | D-036 |
| FR-031 | Treat unknown destination ownership as another recipient for accounting, rather than granting an own-transfer exemption or rejecting solely for unknown ownership. Other checks still apply. | D-037 |
| FR-032 | Users cannot disable/remove the control. Missing values, zero, or unlimited flags cannot mean bypass. Users may change the amount only under the established range and timing rules. | D-038 |
| FR-033 | Require a valid profile time zone before initial period formation/use. Block new included operations until supplied; do not silently use UTC. A later invalid profile update does not replace a valid frozen active-period zone. | D-039 |
| FR-034 | Periods are contiguous and non-overlapping, with inclusive starts and exclusive ends. A deferred zone change starts the next period exactly at the old period's end. Its target month advances by one; transitional February ends March 1 in the new zone. The transition may change duration without proration or carryover. | D-007 |
| FR-035 | Support unchanged approved principal in the normal final-debit flow. Record a different final amount as a reconciliation exception, retaining the observed event without automatic allowance adjustment. If reliable evaluation is lost, apply FR-026. Internal reviewers gain no write authority. | D-040 |
| FR-036 | The cardholder budget view shows only the effective configured limit and current available allowance, both in USD. Detailed used/reserved breakdowns, pending-change panels, period/zone panels, and history browsing are outside this selected view. Settings receipts still explain the effect of submitted changes. | D-041 |
| FR-037 | Retain detailed audit events for 90 elapsed days from recording as an assumed educational policy. Expired audit details must not remain accessible through ordinary review. Audit expiry must not delete or reset financial consumption, operation identity, reservations, or refund links; financial-source retention is a separate dependency. | D-042 |

### Budget Semantics

For one cardholder and one approval period:

`available = effective configured amount - net finally debited included principal - active reservations`

Net debited principal reflects linked principal refunds attributed to that original period.
Reservation-to-final-debit replacement is not a second consumption. All fees are excluded and never change principal
amounts. Different periods and cardholders are independent. Monetary values preserve exact cents;
whole-dollar stepping applies only to configuration.

A budget read must represent a coherent committed snapshot, not a mixture of states across cards.
An approval must not report success without its corresponding allowance effect being established.
Uncertainty about a possibly committed approval requires identity-based reconciliation, not a fresh
unchecked attempt. No implementation technology or locking mechanism is selected here.

### Non-Functional and Policy Requirements

| ID | Assumed target or required policy | Verification / rationale |
| --- | --- | --- |
| NFR-001 | At 100 concurrent active users, p95 limit-decision latency ≤1 second. | Time from receiving an eligible evaluation request to its limit outcome; excludes subsequent external payment completion. Keeps the spending decision responsive. |
| NFR-002 | At the same load, p95 current-budget read latency ≤2 seconds. | Time from requesting the budget to receiving the coherent two-value response. Provides timely feedback after spending. |
| NFR-003 | Monthly availability ≥99.9%. | Fraction of calendar-month time the agreed flows can provide authoritative outcomes within their latency budgets. Normal business denials count as functioning service; unavailable/timeouts do not. No maintenance exclusion is assumed. |
| NFR-004 | Detailed audit-event retention: 90 elapsed days from event recording. | Inspect before/after the cutoff and verify no effect on accounting. This is an educational policy, not a verified legal retention rule. |
| NFR-005 | No unauthorized budget/audit disclosure or internal-role write in the agreed access fixtures. | Owner/other-owner and assigned/unassigned role matrix, including revoked assignment fixtures. |
| NFR-006 | No observed duplicate financial effects, cross-card over-approval, or boundary double counting in agreed verification fixtures. | Deterministic lifecycle, duplicate-delivery, and concurrent-operation cases; testing does not prove production correctness. |

D-043 explicitly approves NFR-001/002/003 as **assumed educational targets**, not measured results.
Measurement proposal: a repeatable 30-minute future test with 100 active synthetic users, each with
two eligible cards, overlapping approvals/lifecycle activity and budget reads. Traffic mix, fixture
volumes, request frequency, and environment are fixed as proposed engineering assumptions in TD-007 before results are compared.
The proposed test duration and fixture shape are verification assumptions, not extra user decisions.

Audit detail retention is distinct from accounting/source-record retention. Expiring audit detail must
not break original-operation references or historical correction. The required retention and availability
of authoritative financial-source data are bounded by the dependency contract and deployment gates; this homework does not claim
regulatory compliance or prescribe a jurisdiction. Unverified legal applicability remains a release
constraint for any hypothetical real deployment, not evidence of compliance.

### Key Entities

- **Cardholder**: Owner of one shared budget and a profile time zone.
- **Eligible card**: Personal physical/virtual USD debit instrument attributed to that cardholder.
- **Limit configuration**: Effective whole-dollar amount, optional scheduled decrease, and accepted-change identity.
- **Approval period**: Stable identity, calendar-month label, frozen zone, start/end instants, consumption, reservations.
- **Operation / reservation**: Stable business identity, owner/funding attribution, principal, original approval period,
  and current lifecycle outcome. Never treat repeated delivery as a different operation.
- **Principal refund**: Stable identity, original-operation link, credited amount, and credited time.
- **Reviewer assignment**: Authoritative permission relating a reviewer to permitted cardholders.
- **Audit event**: Attributable action/outcome evidence, distinct from financial-source records.

## Success Criteria*(mandatory)*

### Measurable Outcomes

| ID | Checkable outcome | Objectives / evidence |
| --- | --- | --- |
| SC-001 | Every accepted scenario in the agreed boundary, lifecycle, duplicate, and concurrent fixture set has its stated financial outcome. | MO-001/003; scenario review and future unit/integration/end-to-end categories. |
| SC-002 | Every allowed/rejected configuration example preserves the specified active amount, schedule, consumption, and reservations. | MO-002; range, precision, timing, and supersession fixtures. |
| SC-003 | Owner budget reads return exactly the configured amount and coherent available allowance; cross-owner and unassigned access reveal neither. | MO-004; read/access fixtures. |
| SC-004 | Performance and availability satisfy NFR-001/002/003 under documented measurement conditions. | MO-005; future measured percentiles and monthly availability evidence. |
| SC-005 | Retained audit samples explain who did what, when, to which user's limit, and with what outcome; expired details are inaccessible and accounting is unchanged. | MO-005; retention/access/privacy review. |

**Review checkpoints**: student review of business rules and open questions; traceability and arithmetic
review; security/oversight review; later test-plan review. Reviewers must distinguish document consistency,
planned verification, executed checks, and measured application behavior.

## Implementation Notes

### Architecture and Builder Conventions

The proposed baseline is a modular Go service, PostgreSQL and a small React ES2022 client.
The planning baseline records Go 1.27.5, pgx v5.13.0, PostgreSQL 18.x with a supported patched minor,
and React 19.3. These are documented planning choices, not installed or compatibility-tested
components. Recheck support/security and lock exact dependencies before a separately authorized
implementation. See [TD-001](specs/001-card-spending-limits/research.md#td-001--application-and-version-baseline).

Use domain/application/persistence/transport boundaries from the plan. Keep HTTP and browser state
out of financial calculations; no browser-derived allowance or client-provided owner/clock is trusted.
Use explicit names such as principal_cents, reserved_cents and approval_period_id; avoid ambiguous
balance or amount variables crossing precision/ownership boundaries. Prefer small explicit functions,
typed outcomes, checked arithmetic and transaction-scoped repositories. Future Go follows gofmt
and idiomatic Go naming; JavaScript uses consistent project formatting and exact decimal strings.

### Money, Identity and Atomicity

- Represent money as checked Go int64/PostgreSQL bigint cents, never binary float. Configuration
  is whole dollars; operational principal, refunds, reservations and available allowance retain cents.
  Canonical wire values are USD decimal strings. Field constraints are defined in the data model.
- Serialize every financial, configuration, rollover, authority-projection and reliability writer
  on the permanent cardholder root, followed by affected periods/operations in deterministic order.
  Per-card locks and a lock on only the current period cannot protect the shared historical invariant.
- Use READ COMMITTED only with that complete writer discipline. Commit counters, operation state,
  idempotent receipt and required audit evidence together; reply with success only after commit.
  A required audit failure rolls the financial mutation back. No remote network call is held under lock.
- Keep command, operation, delivery-event and refund identities distinct. Namespaced identity plus
  canonical fingerprint distinguishes replay from conflict. A new delivery ID cannot create a second
  business effect. Reauthorize every result lookup before exposing the prior outcome.
- On ambiguous commit, reconcile the same identity. Do not generate a replacement approval or
  silently expire a reservation. The coordinator must independently guarantee idempotent remote
  execution; a local database transaction does not prove exactly-once external payment execution.

### Periods and Configuration Revisions

Sample the live database clock after acquiring the root. Freeze original approval time, period,
UTC bounds, zone and tzdata version. Advance contiguous periods in order; preserve old reservations
and refund links. A nonunique local boundary fails closed rather than inventing a banking rule.
A UTC monitoring month is separate from the cardholder's profile-zone financial month.

Follow [configuration state rules](specs/001-card-spending-limits/data-model.md#period-and-configuration-state).
GET /budget returns the two monetary values and mandatory Budget-Configuration-Revision metadata
from one transaction after due rollover, with Cache-Control: no-store. Configuration revision is
not a full-snapshot ETag. The settings form obtains that revision before submission and after a
conflict; absent/malformed metadata blocks submission. Apply due scheduled rollover before checking
expected_revision; rejecting the requested edit does not undo independent rollover.

US3 domain/API tests may seed revisions independently. Browser US3 depends on the US2 query T038,
not the BudgetView page. A deliberate submission after refresh gets a new request ID; retrying an
uncertain command retains its original identity and payload. Historical receipts are not current
revision sources. See [the owner interface contract](specs/001-card-spending-limits/contracts/budget-interface.md).

### Security, Data and Audit Boundaries

Use verified session/service identity, same-origin browser sessions, TLS in deployment, secure
HttpOnly cookies and CSRF protection for writes. Check current ownership/assignment on every request,
replay and pagination page. A stale cache or browser role assertion cannot authorize access.
Authority revisions must satisfy the commit-validity fence in the dependency contract; otherwise
fail the integration gate rather than claim stale evidence is authoritative.

Fixtures and examples use synthetic identities only. Do not store/log full PAN, security codes,
credentials, authentication headers or raw sensitive payloads. Audit only allowlisted actor,
time, target, action, relevant before/after, outcome and correlation evidence. Required review-access
evidence must succeed before protected results are released. Review routes are read-only, with
scoped opaque cursors, stable ordering and the proposed 50/default, 100/maximum page sizes.

Detailed audit expires after 90 elapsed days; access filtering applies at the cutoff even if a
worker is delayed. Disposal covers controlled copies and restore-before-serving. A 90-day snapshot
lifetime does not prove per-record physical erasure. Audit deletion cannot cascade into financial
identities, counters or refund/reservation links. No destructive financial-reference purge is
invented; legal/source replay/disposition agreements remain deployment prerequisites.

### Error and Exception Semantics

| Condition | User/service outcome | State and evidence |
| --- | --- | --- |
| Principal exceeds reliable available allowance | Limit exceeded, whole request denied. | No reservation; attributable authorization outcome. |
| Invalid configured amount or malformed revision | Invalid input. | Requested setting not applied; retain valid configuration/schedule and required rejection evidence. |
| Stale configuration revision | Conflict; refresh and decide whether to submit again. | No requested edit; preserve independently due rollover and existing usage. |
| Unauthenticated, other owner, unassigned/revoked reviewer | Safe authentication/forbidden outcome. | No protected budget/audit disclosure or financial mutation; allowlisted security evidence. |
| Unknown funding, unavailable authority/allowance, unresolved commit | Retryable unavailable/reconciliation outcome. | No unchecked approval or timeout release; preserve identity and known state. |
| Changed final principal, conflicting identity or impossible lifecycle order | Explicit financial exception. | Preserve sanitized facts; no guessed counter correction; block new approvals when reliability is lost. |
| Empty retained audit window | Empty authorized page. | Distinct from failed permission/audit checks; expiry never resets accounting. |
| Missing initial zone or unreadable budget | Setup-required/unavailable state as applicable. | Never fabricate UTC, spendable zero or a stale successful snapshot. |

## Verification and Evidence

The MO verification table, 40 acceptance scenarios and per-task Done when criteria form the review
contract. All tests described here are future work; document checks cannot establish application
correctness or production performance. A compile/setup failure is not evidence of a tested financial rule.

| Category | Required future evidence | Objectives |
| --- | --- | --- |
| Unit/property | Exact parsing/bounds/overflow, identity fingerprints, period resolver and state-transition properties. | MO-001, MO-002, MO-003 |
| Real PostgreSQL integration | Separate-session contention, root initialization, rollback/audit failure, old-period adjustments, dedup and midnight lock waits. | MO-001, MO-003, MO-005 |
| Contract/access | Owner/other-owner, assigned/unassigned/revoked reviewers, service identities, malformed revisions, scoped replay/cursors and redaction. | MO-002, MO-004, MO-005 |
| Browser/end-to-end | Two-value display, exact cents, settings initialization/receipt/conflict/uncertainty, read-only oversight and failure states. | MO-002, MO-004 |
| Reconciliation/recovery | Summary-to-financial-record reconciliation, pending items older than audit retention, restore purge, replay and late refunds. | MO-001, MO-003, MO-005 |
| Load/availability | Fixed workload percentiles plus independent monthly observation and explicit limitations. | MO-005 |

### Performance Conditions and Rationale

NFR-001/002/003 are approved assumed educational targets, not measurements. The 1-second decision
budget supports a responsive spending decision; the 2-second read budget supports timely feedback.
The 99.9% monthly target makes reliability reviewable without asserting a bank's actual SLO.
At 100 concurrent active synthetic users, TD-007 proposes a 30-minute test: 80 evaluation users,
20 read users, one request/second each, two cards per user, and 1,000,000 seeded operations.
Fix environment capacity and fixture revisions; include distributed and hot-owner cases. Report
all outcomes, slow requests, percentiles, contention and invariant failures without dropping failures.

The [SLI contract](specs/001-card-spending-limits/contracts/service-level-indicators.md) separately
specifies a UTC calendar-month expected schedule, two checks per 60-second slot, per-flow and AND
aggregation, unknown observations retained in the denominator, and incident reconciliation. Monitoring
continues without user traffic. Use a dedicated synthetic fixture and identity ledger; no real funds
or special approval bypass. A sampled estimate cannot prove uninterrupted availability; missing
observations or a short load run cannot establish the continuous-time monthly objective.

### Review Checkpoints

1. Review confirmed business rules, exclusions and unresolved deployment assumptions with the student.
2. Check exact arithmetic, period/lifecycle examples and MO → FR/AC → task traceability.
3. Review access/revocation, sensitive fields, audit events, retention and restore behavior.
4. Review task dependencies, canonical field citations, fixtures and measurable completion criteria.
5. Review the submission against TASKS.md. Record document checks separately from future runtime evidence.

## Beginning and Ending Context

### Beginning of This Documentation Stage

TASKS.md, the structural example, the constitution, product spec, technical plan, model, contracts,
validation guide and the analyzed 64-task list existed. Required root submission files were absent.
There was no feature backend, frontend, database schema, working API or executable application suite.

### Ending of This Documentation Stage

The deliverables are this specification, agents.md, .github/copilot-instructions.md and README.md,
with links to preserved working artifacts. Rules, task bodies and acceptance criteria are reconciled.
No source implementation, dependency installation, migration, deployment or external payment occurs.

### Hypothetical Beginning of Future Implementation

A separately authorized implementer establishes pinned compatible tooling, a disposable PostgreSQL
database, synthetic identity/funding/profile/assignment/coordinator adapters, stable IDs, a controllable
clock/tzdata and isolated fixtures. Real credentials, production data or existing providers are not assumed.

### Hypothetical Ending of Future Implementation

The plan's backend/cmd, internal domain/application/postgres/authority/transport/audit/monitor modules,
migrations, browser budget/settings/review components and contract/integration/acceptance/load suites
exist. An independent monitor and measured reports exist only after actual execution. All task Done
when criteria and relevant evidence must hold; external provider/legal/disposition gates still apply.

## Low-Level Tasks

The following complete 64-task decomposition is included for grading and hypothetical builder context.
Every checkbox is intentionally unchecked. Each task identifies target files, prerequisites, MO/FR
or quality trace and checkable completion criteria. [P] permits only the named different-file parallel
set after its prerequisites. Field links resolve to the canonical data model rather than copying
constraints. Paths begin at homework-3/. Backend domain/API tests can be independent where stated;
US3 browser integration explicitly depends on the US2 query. Future tasks must not be executed in
this documentation-only homework. Test tasks describe required verification, not a separately
approved universal TDD mandate.

### Phase 1: Setup (Shared Infrastructure)

**Goal**: Establish the hypothetical repository and reproducible synthetic validation surface.

**Independent validation / checkpoint**: Future scaffold builds with locked dependencies and refuses production fixture targets.

- [ ] T001 Initialize the Go module, pinned backend dependencies and service entry scaffold in `backend/go.mod`, `backend/go.sum`, `backend/cmd/limits/main.go`.

  **Depends on**: none. **Trace**: MO-001, MO-005; research TD-001.

  **Done when**: Toolchain/dependency compatibility is checked and recorded; no banking behavior or provider credentials are fabricated.

- [ ] T002 [P] Initialize the React ES2022 browser package and isolated component entry scaffold in `frontend/package.json`, `frontend/package-lock.json`, `frontend/src/app.jsx`.

  **Depends on**: none. **Trace**: MO-004; plan Technical Context.

  **Parallel set**: S1; prerequisites must be complete before launch.

  **Done when**: React baseline is locked; reproducible dev/build commands and compatible build tooling are recorded; no extra budget panels or payment controls are added.

- [ ] T003 [P] Define synthetic fixture identities, controllable clock and disposable-database safety requirements in `backend/tests/fixtures/README.md`, `backend/tests/fixtures/scenarios.json`.

  **Depends on**: none. **Trace**: MO-001, MO-003, MO-004, MO-005; quickstart Future Prerequisites.

  **Parallel set**: S1; prerequisites must be complete before launch.

  **Done when**: Fixture catalog covers two owners, cross-account cards, assigned/unassigned reviewers and stable event/refund IDs; contains no real card data or secrets.

**Checkpoint**: Review the phase completion evidence before dependent work.

### Phase 2: Foundational (Blocking Prerequisites)

**Goal**: Provide shared infrastructure that all four stories can use without another story's application service.

**Independent validation / checkpoint**: Exact-money, schema, root serialization, authority fencing, initial periods, audit expiry and synthetic fixtures are usable independently.

**Blocking gate**: finish the entire foundation before starting any story; schema/adapters and period/audit helpers are shared prerequisites, not hidden dependencies on another story.

- [ ] T004 Specify exact-money and immutable-identity unit cases before their implementations in `backend/internal/budget/money_test.go`, `backend/internal/budget/identity_test.go`.

  **Depends on**: T001, T003. **Trace**: MO-001, MO-002; FR-021, FR-022, FR-023, FR-024; AC-VALID-001, AC-VALID-005, AC-VALID-006, AC-MONEY-001.

  **Done when**: Cases expose float conversion, overflow, currency confusion and configuration-versus-operation precision errors; failures target missing behavior rather than fixture mistakes.

- [ ] T005 Implement ParseUSD, ValidateConfiguredAmount and canonical identity/fingerprint value types in `backend/internal/budget/money.go`, `backend/internal/budget/identity.go`.

  **Depends on**: T004. **Trace**: MO-001, MO-002; FR-021, FR-022, FR-023, FR-024.

  **Done when**: Money/identity cases pass against data-model Representation and Invariants; raw financial inputs never travel through binary float.

- [ ] T006 Write contract cases for authoritative evidence and source/destination ownership distinction in `backend/tests/contract/authority_test.go`.

  **Depends on**: T001, T003. **Trace**: MO-001, MO-004; FR-008, FR-009, FR-026, FR-029, FR-030, FR-031; contracts/dependencies.md.

  **Done when**: Cases distinguish unknown recipient from unknown funding and reject stale/revoked authority without remote calls inside a financial lock.

- [ ] T007 Create the CardholderControl migration and transaction-bound root repository in `backend/migrations/001_control.sql`, `backend/internal/postgres/control.go`.

  **Depends on**: T005, T006. **Trace**: MO-001, MO-002, MO-003; FR-015, FR-020, FR-025.

  **Canonical fields implemented**: [CardholderControl.cardholder_id](specs/001-card-spending-limits/data-model.md#cardholdercontrol), [CardholderControl.configured_cents](specs/001-card-spending-limits/data-model.md#cardholdercontrol), [CardholderControl.scheduled_cents](specs/001-card-spending-limits/data-model.md#cardholdercontrol), [CardholderControl.scheduled_period_label](specs/001-card-spending-limits/data-model.md#cardholdercontrol), [CardholderControl.active_period_id](specs/001-card-spending-limits/data-model.md#cardholdercontrol), [CardholderControl.revision](specs/001-card-spending-limits/data-model.md#cardholdercontrol), [CardholderControl.reliability_state](specs/001-card-spending-limits/data-model.md#cardholdercontrol), [CardholderControl.reliability_reason_ref](specs/001-card-spending-limits/data-model.md#cardholdercontrol). Constraints resolve to the named entity definition and its referenced invariant/state sections.

  **Done when**: Canonical control constraints are enforced; unique initialization cannot create a second budget; active-period FK is completed by the period migration, not referenced before its table exists.

- [ ] T008 Create Period persistence, adjacency integrity and control-to-period linkage in `backend/migrations/002_period.sql`, `backend/internal/postgres/period.go`.

  **Depends on**: T007. **Trace**: MO-001, MO-003; FR-005, FR-006, FR-017, FR-018, FR-034.

  **Canonical fields implemented**: [Period.id](specs/001-card-spending-limits/data-model.md#period), [Period.cardholder_id](specs/001-card-spending-limits/data-model.md#period), [Period.calendar_label](specs/001-card-spending-limits/data-model.md#period), [Period.zone_id](specs/001-card-spending-limits/data-model.md#period), [Period.tzdata_version](specs/001-card-spending-limits/data-model.md#period), [Period.starts_at](specs/001-card-spending-limits/data-model.md#period), [Period.ends_at](specs/001-card-spending-limits/data-model.md#period), [Period.limit_cents](specs/001-card-spending-limits/data-model.md#period), [Period.net_debited_cents](specs/001-card-spending-limits/data-model.md#period), [Period.reserved_cents](specs/001-card-spending-limits/data-model.md#period), [Period.status](specs/001-card-spending-limits/data-model.md#period). Constraints resolve to the named entity definition and its referenced invariant/state sections.

  **Done when**: Canonical period constraints and same-owner relationships hold; transactional initialization can commit its control/period pair; no overlapping or duplicate target month can persist.

- [ ] T009 [P] Create durable CommandReceipt storage and scoped replay/fingerprint comparisons in `backend/migrations/003_command_receipt.sql`, `backend/internal/postgres/command_receipt.go`.

  **Depends on**: T008. **Trace**: MO-001, MO-002, MO-004; FR-001, FR-015, FR-026, FR-027.

  **Canonical fields implemented**: [CommandReceipt.issuer](specs/001-card-spending-limits/data-model.md#commandreceipt), [CommandReceipt.request_id](specs/001-card-spending-limits/data-model.md#commandreceipt), [CommandReceipt.actor_scope](specs/001-card-spending-limits/data-model.md#commandreceipt), [CommandReceipt.command_kind](specs/001-card-spending-limits/data-model.md#commandreceipt), [CommandReceipt.target_ref](specs/001-card-spending-limits/data-model.md#commandreceipt), [CommandReceipt.fingerprint](specs/001-card-spending-limits/data-model.md#commandreceipt), [CommandReceipt.outcome](specs/001-card-spending-limits/data-model.md#commandreceipt), [CommandReceipt.receipt_fields](specs/001-card-spending-limits/data-model.md#commandreceipt), [CommandReceipt.financial_ref](specs/001-card-spending-limits/data-model.md#commandreceipt), [CommandReceipt.decided_at](specs/001-card-spending-limits/data-model.md#commandreceipt). Constraints resolve to the named entity definition and its referenced invariant/state sections.

  **Parallel set**: F1; prerequisites must be complete before launch.

  **Done when**: Identical committed command replays one result, conflicting fingerprint is a conflict, and pre-commit unavailable is not stored as permanent business rejection.

- [ ] T010 [P] Create the AuditEvent store and allowlisted transaction-bound evidence writer in `backend/migrations/004_audit.sql`, `backend/internal/audit/writer.go`.

  **Depends on**: T008. **Trace**: MO-005; FR-003, FR-004, FR-037; AC-AUDIT-002.

  **Canonical fields implemented**: [AuditEvent.id](specs/001-card-spending-limits/data-model.md#auditevent), [AuditEvent.recorded_at](specs/001-card-spending-limits/data-model.md#auditevent), [AuditEvent.expires_at](specs/001-card-spending-limits/data-model.md#auditevent), [AuditEvent.actor_ref](specs/001-card-spending-limits/data-model.md#auditevent), [AuditEvent.cardholder_ref](specs/001-card-spending-limits/data-model.md#auditevent), [AuditEvent.action](specs/001-card-spending-limits/data-model.md#auditevent), [AuditEvent.outcome](specs/001-card-spending-limits/data-model.md#auditevent), [AuditEvent.before_after_allowlist](specs/001-card-spending-limits/data-model.md#auditevent), [AuditEvent.correlation_ref](specs/001-card-spending-limits/data-model.md#auditevent). Constraints resolve to the named entity definition and its referenced invariant/state sections.

  **Parallel set**: F1; prerequisites must be complete before launch.

  **Done when**: Required evidence shares the financial transaction; prohibited headers/secrets/raw payloads are excluded; required write failure rolls the mutation back.

- [ ] T011 [P] Implement versioned eligibility and authority-evidence adapters with local revision fencing in `backend/migrations/005_authority.sql`, `backend/internal/authority/evidence.go`, `backend/internal/postgres/authority.go`.

  **Depends on**: T008, T006. **Trace**: MO-001, MO-003, MO-004; FR-001, FR-008, FR-009, FR-026, FR-029, FR-030, FR-031, FR-033.

  **Canonical fields implemented**: [CardEligibility.issuer](specs/001-card-spending-limits/data-model.md#cardeligibility), [CardEligibility.card_id](specs/001-card-spending-limits/data-model.md#cardeligibility), [CardEligibility.cardholder_id](specs/001-card-spending-limits/data-model.md#cardeligibility), [CardEligibility.account_ref](specs/001-card-spending-limits/data-model.md#cardeligibility), [CardEligibility.is_personal](specs/001-card-spending-limits/data-model.md#cardeligibility), [CardEligibility.is_debit](specs/001-card-spending-limits/data-model.md#cardeligibility), [CardEligibility.currency](specs/001-card-spending-limits/data-model.md#cardeligibility), [CardEligibility.physical_or_virtual](specs/001-card-spending-limits/data-model.md#cardeligibility), [CardEligibility.source_revision](specs/001-card-spending-limits/data-model.md#cardeligibility), [AuthorityEvidence.subject](specs/001-card-spending-limits/data-model.md#authorityevidence), [AuthorityEvidence.profile_zone](specs/001-card-spending-limits/data-model.md#authorityevidence), [AuthorityEvidence.assignment_state](specs/001-card-spending-limits/data-model.md#authorityevidence), [AuthorityEvidence.revocation_state](specs/001-card-spending-limits/data-model.md#authorityevidence), [AuthorityEvidence.source_revision](specs/001-card-spending-limits/data-model.md#authorityevidence), [AuthorityEvidence.valid_at_commit](specs/001-card-spending-limits/data-model.md#authorityevidence). Constraints resolve to the named entity definition and its referenced invariant/state sections.

  **Parallel set**: F1; prerequisites must be complete before launch.

  **Done when**: Canonical evidence fields resolve to the trusted dependency contract; client assertions cannot grant ownership or access; absent commit-validity guarantees fail the live-integration gate.

- [ ] T012 Implement WithinCardholderTransaction, deterministic lock ordering and live post-lock clock sampling in `backend/internal/postgres/unit_of_work.go`.

  **Depends on**: T009, T010, T011. **Trace**: MO-001, MO-003, MO-005; FR-011, FR-019, FR-026, FR-034; research TD-002, TD-004.

  **Done when**: Every writer uses the permanent root and revalidates evidence; no remote I/O is held under lock; total retry deadline and uncertain-commit recovery follow the data-model protocol.

- [ ] T013 Implement session/service authentication, CSRF and request-scoped owner/assignment authorization in `backend/internal/transport/auth.go`, `backend/internal/transport/csrf.go`.

  **Depends on**: T012. **Trace**: MO-004, MO-005; FR-001, FR-004, FR-029; NFR-005.

  **Done when**: Identity comes from verified context; browser ownership/role fields are ignored; replay and pagination paths cannot reuse revoked permissions.

- [ ] T014 Implement typed safe error envelopes and correlation-only diagnostic policy in `backend/internal/transport/errors.go`, `backend/internal/audit/redaction.go`.

  **Depends on**: T013. **Trace**: MO-001, MO-004, MO-005; FR-004, FR-026; contracts/budget-interface.md Outcome Envelope.

  **Done when**: Invalid, forbidden, revision/identity conflict, limit-exceeded and unavailable outcomes remain distinct; messages disclose no protected budget or secrets.

- [ ] T015 Implement EnsureInitialPeriod and AdvancePeriods using frozen zones and current boundary revisions in `backend/internal/application/periods.go`, `backend/internal/budget/calendar.go`.

  **Depends on**: T014. **Trace**: MO-001, MO-002, MO-003; FR-005, FR-006, FR-016, FR-017, FR-018, FR-025, FR-033, FR-034; AC-INIT-001, AC-TZ-001, AC-TZ-002, AC-ZONE-001.

  **Done when**: New-user default and lazy rollover work without a payment/settings story; nonunique local boundary fails closed; late lock acquisition chooses the post-lock period; no unused allowance accrues; configuration revision advances for an applied scheduled amount before stale-edit checks, following the canonical model.

- [ ] T016 Implement audit read-cutoff, retention worker and restore-before-serving guard in `backend/internal/audit/retention.go`, `backend/internal/postgres/audit_retention.go`.

  **Depends on**: T015. **Trace**: MO-005; FR-003, FR-037; NFR-004; AC-AUDIT-001.

  **Done when**: Expiry is derived from canonical audit fields; ordinary access never exposes expired details; disposal never cascades to financial identities/counters; backup disposal qualifications remain explicit.

- [ ] T017 Build disposable PostgreSQL and deterministic source/clock test harness in `backend/tests/fixtures/database.go`, `backend/tests/fixtures/authorities.go`, `backend/tests/fixtures/clock.go`.

  **Depends on**: T016, T003. **Trace**: MO-001, MO-003, MO-004, MO-005; quickstart Future Prerequisites.

  **Done when**: Harness refuses non-disposable DBs, applies migrations in order, supports separate connections/barriers and a versioned profile/assignment authority without real credentials.

- [ ] T018 Wire future migrate, seed-fixtures and serve CLI modes plus restricted service configuration in `backend/cmd/limits/commands.go`, `backend/internal/application/runtime_config.go`.

  **Depends on**: T017. **Trace**: MO-001, MO-005; quickstart Future Setup and Test Commands.

  **Done when**: Documented CLI modes agree with quickstart; fixture mode cannot target production; test clock controls are not exposed on public production routes.

- [ ] T019 Add foundational integration checks for root rollback, initialization, calendar and audit failure in `backend/tests/integration/foundation_test.go`.

  **Depends on**: T018. **Trace**: MO-001, MO-003, MO-005; FR-003, FR-005, FR-006, FR-020, FR-025, FR-026, FR-033, FR-034, FR-037; NFR-006.

  **Done when**: Fresh real PostgreSQL fixtures verify rollback leaves no partial financial effect, simultaneous initialization is unique, timeout is not permission to release a reservation, and scheduled rollover advances the configuration revision before a stale setting is rejected without undoing that rollover.

**Checkpoint**: Review the phase completion evidence before dependent work.

### Phase 3: User Story 1 — Spend Within a Shared Budget (P1, MVP)

**Goal**: Authorize and reconcile supported spending against one shared default budget.

**Independent validation / checkpoint**: Use new-user defaults and a trusted synthetic coordinator; verify cross-card allowance, lifecycle and exceptions without settings or a browser budget view.

**Order**: scenario tests first, then persistence/domain/application work, transport/client integration, and story acceptance. Validate using synthetic sources; no real banking side effects.

- [ ] T020 [P] [US1] Write evaluation and lifecycle contract cases in `backend/tests/contract/banking_events_test.go`.

  **Depends on**: T019. **Trace**: MO-001, MO-003; FR-007, FR-008, FR-009, FR-010, FR-011, FR-012, FR-013, FR-014, FR-019, FR-028, FR-030, FR-031, FR-035; contracts/banking-events.md.

  **Parallel set**: US1-tests; prerequisites must be complete before launch.

  **Done when**: Envelope validation, classifications and typed business/transport outcomes agree with the banking contract, including all fee exclusions.

- [ ] T021 [P] [US1] Write real-DB competing-card, retry and commit-loss scenarios in `backend/tests/integration/approval_concurrency_test.go`.

  **Depends on**: T019. **Trace**: MO-001; FR-011, FR-019, FR-020, FR-026; AC-ENFORCE-001, AC-ENFORCE-002, AC-ENFORCE-003, AC-SHARED-001, AC-SHARED-002.

  **Parallel set**: US1-tests; prerequisites must be complete before launch.

  **Done when**: Independent sessions synchronize before root lock; no over-approval or double effect occurs after lost commit response and same-identity replay.

- [ ] T022 [P] [US1] Write lifecycle/refund/original-period and duplicate-delivery scenarios in `backend/tests/integration/lifecycle_test.go`.

  **Depends on**: T019. **Trace**: MO-001, MO-003; FR-011, FR-012, FR-013, FR-014, FR-018, FR-024; AC-RES-002, AC-RES-003, AC-RES-004, AC-REF-001, AC-REF-002, AC-REF-004, AC-PERIOD-002, AC-MONEY-002.

  **Parallel set**: US1-tests; prerequisites must be complete before launch.

  **Done when**: Scenarios detect duplicate transitions, refunds in another month, timeout release and premature refund application.

- [ ] T023 [P] [US1] Write period/zone, mismatched principal and long-lived identity scenarios in `backend/tests/integration/approval_boundaries_test.go`.

  **Depends on**: T019. **Trace**: MO-001, MO-003, MO-005; FR-018, FR-026, FR-034, FR-035, FR-037; AC-TZ-001, AC-TZ-002, AC-EXCEPTION-001.

  **Parallel set**: US1-tests; prerequisites must be complete before launch.

  **Done when**: Cases include waiting across midnight, profile revision race, reservation/refund/replay older than audit retention and changed final amount without automatic correction.

- [ ] T024 [US1] Create Operation persistence and immutable original-approval linkage in `backend/migrations/006_operation.sql`, `backend/internal/postgres/operation.go`.

  **Depends on**: T020, T021, T022, T023. **Trace**: MO-001, MO-003; FR-011, FR-012, FR-018, FR-024.

  **Canonical fields implemented**: [Operation.issuer](specs/001-card-spending-limits/data-model.md#operation), [Operation.operation_id](specs/001-card-spending-limits/data-model.md#operation), [Operation.cardholder_id](specs/001-card-spending-limits/data-model.md#operation), [Operation.source_card_ref](specs/001-card-spending-limits/data-model.md#operation), [Operation.period_id](specs/001-card-spending-limits/data-model.md#operation), [Operation.approved_at](specs/001-card-spending-limits/data-model.md#operation), [Operation.principal_cents](specs/001-card-spending-limits/data-model.md#operation), [Operation.currency](specs/001-card-spending-limits/data-model.md#operation), [Operation.lifecycle_state](specs/001-card-spending-limits/data-model.md#operation), [Operation.refunded_cents](specs/001-card-spending-limits/data-model.md#operation), [Operation.reconciliation_state](specs/001-card-spending-limits/data-model.md#operation), [Operation.fingerprint](specs/001-card-spending-limits/data-model.md#operation). Constraints resolve to the named entity definition and its referenced invariant/state sections.

  **Done when**: Canonical operation constraints and original owner/period/time immutability are enforced; each financial operation has at most one approved principal.

- [ ] T025 [US1] Create Refund persistence and linked cumulative-refund checks in `backend/migrations/007_refund.sql`, `backend/internal/postgres/refund.go`.

  **Depends on**: T024. **Trace**: MO-001, MO-003; FR-013, FR-014, FR-018, FR-024.

  **Canonical fields implemented**: [Refund.issuer](specs/001-card-spending-limits/data-model.md#refund), [Refund.refund_id](specs/001-card-spending-limits/data-model.md#refund), [Refund.operation_id](specs/001-card-spending-limits/data-model.md#refund), [Refund.principal_cents](specs/001-card-spending-limits/data-model.md#refund), [Refund.credited_at](specs/001-card-spending-limits/data-model.md#refund), [Refund.payload_fingerprint](specs/001-card-spending-limits/data-model.md#refund). Constraints resolve to the named entity definition and its referenced invariant/state sections.

  **Done when**: Canonical refund constraints resolve the original namespaced operation; concurrent/duplicate credits cannot exceed settled principal or update another period.

- [ ] T026 [US1] Create EventReceipt persistence and semantic-versus-delivery deduplication in `backend/migrations/008_event_receipt.sql`, `backend/internal/postgres/event_receipt.go`.

  **Depends on**: T025. **Trace**: MO-001, MO-003; FR-011, FR-012, FR-013, FR-026.

  **Canonical fields implemented**: [EventReceipt.issuer](specs/001-card-spending-limits/data-model.md#eventreceipt), [EventReceipt.event_id](specs/001-card-spending-limits/data-model.md#eventreceipt), [EventReceipt.business_identity](specs/001-card-spending-limits/data-model.md#eventreceipt), [EventReceipt.payload_fingerprint](specs/001-card-spending-limits/data-model.md#eventreceipt), [EventReceipt.processing_state](specs/001-card-spending-limits/data-model.md#eventreceipt), [EventReceipt.financial_ref](specs/001-card-spending-limits/data-model.md#eventreceipt), [EventReceipt.source_sequence](specs/001-card-spending-limits/data-model.md#eventreceipt). Constraints resolve to the named entity definition and its referenced invariant/state sections.

  **Done when**: A new delivery ID for the same financial event is still deduplicated; conflicting fingerprints and impossible ordering are preserved for reconciliation.

- [ ] T027 [US1] Create FinancialException persistence and reliability flag orchestration in `backend/migrations/009_financial_exception.sql`, `backend/internal/postgres/exception.go`.

  **Depends on**: T026. **Trace**: MO-001, MO-003, MO-005; FR-026, FR-035.

  **Canonical fields implemented**: [FinancialException.id](specs/001-card-spending-limits/data-model.md#financialexception), [FinancialException.cardholder_id](specs/001-card-spending-limits/data-model.md#financialexception), [FinancialException.operation_ref](specs/001-card-spending-limits/data-model.md#financialexception), [FinancialException.source_event_ref](specs/001-card-spending-limits/data-model.md#financialexception), [FinancialException.observed_principal](specs/001-card-spending-limits/data-model.md#financialexception), [FinancialException.category](specs/001-card-spending-limits/data-model.md#financialexception), [FinancialException.resolution_state](specs/001-card-spending-limits/data-model.md#financialexception), [FinancialException.trusted_resolution_ref](specs/001-card-spending-limits/data-model.md#financialexception). Constraints resolve to the named entity definition and its referenced invariant/state sections.

  **Done when**: Observed facts are retained without guessed monetary adjustment; unreliable state blocks new approvals and read-only reviewer roles cannot resolve it.

- [ ] T028 [US1] Implement ClassifySpendingScope from trusted eligibility, funding and destination evidence in `backend/internal/budget/classification.go`.

  **Depends on**: T027. **Trace**: MO-001; FR-007, FR-008, FR-009, FR-010, FR-021, FR-028, FR-030, FR-031; AC-SCOPE-001, AC-SCOPE-002, AC-SCOPE-003, AC-SCOPE-004, AC-FEE-001, AC-FEE-002, AC-ELIGIBILITY-001.

  **Done when**: Scope/fee/own-transfer fixtures pass; unknown source and unknown recipient remain distinct; excluded classification is not unconditional banking approval.

- [ ] T029 [US1] Implement EvaluateAllowance and durable approval receipts in `backend/internal/application/approve.go`.

  **Depends on**: T028. **Trace**: MO-001, MO-003; FR-002, FR-011, FR-019, FR-020, FR-024, FR-026; AC-ENFORCE-001, AC-ENFORCE-002, AC-ENFORCE-003, AC-MONEY-001.

  **Done when**: Check/reserve/audit/receipt commit atomically; equality passes, overage has no reservation, no success precedes commit and all cards share the same root.

- [ ] T030 [US1] Implement ApplyFinalDebit and ApplyTerminalFailure in `backend/internal/application/settlement.go`.

  **Depends on**: T029. **Trace**: MO-001, MO-003; FR-011, FR-012, FR-018, FR-035; AC-RES-002, AC-RES-003, AC-RES-004, AC-PERIOD-002.

  **Done when**: Unchanged final principal replaces the original reserve once; definitive cancellation/failure releases once; timeout, contradictions and mismatches never invent a normal terminal transition.

- [ ] T031 [US1] Implement ApplyCreditedPrincipalRefund in `backend/internal/application/refund.go`.

  **Depends on**: T030. **Trace**: MO-001, MO-003; FR-013, FR-014, FR-018, FR-024; AC-REF-001, AC-REF-002, AC-REF-004, AC-MONEY-002.

  **Done when**: Verified credited principal adjusts only the original period exactly once; fees, unmatched/excess refunds and premature credits cannot inflate allowance.

- [ ] T032 [US1] Implement RecoverDecision and lifecycle replay/exception routing in `backend/internal/application/replay.go`, `backend/internal/application/reconciliation.go`.

  **Depends on**: T031. **Trace**: MO-001, MO-003, MO-005; FR-026, FR-035; AC-UNAVAILABLE-001, AC-EXCEPTION-001.

  **Done when**: Same request/operation identity recovers committed outcomes; pre-commit unavailable remains retryable; future external resolution requires trusted deduplicated evidence, not an internal reviewer edit.

- [ ] T033 [US1] Wire trusted banking evaluation, result lookup and lifecycle transport in `backend/internal/transport/banking.go`, `backend/internal/transport/lifecycle.go`.

  **Depends on**: T032. **Trace**: MO-001, MO-003; FR-004, FR-026, FR-028; contracts/banking-events.md.

  **Done when**: Only allowlisted service identities can invoke financial flows; no client clock or owner assertion controls approval; response and receipt semantics match contract tests.

- [ ] T034 [US1] Complete the independently runnable US1 acceptance suite and coordinator replay fixture in `backend/tests/acceptance/spending_test.go`.

  **Depends on**: T033. **Trace**: MO-001, MO-003, MO-005; SC-001; NFR-006.

  **Done when**: All US1 contract/concurrency/lifecycle/boundary cases pass with actual PostgreSQL; coordinator executes an approved identity at most once; no frontend/settings service is needed.

**Checkpoint**: Validate US1 with its own fixture-driven acceptance criteria; do not require another story's application handlers.

### Phase 4: User Story 2 — View Current Budget (P1)

**Goal**: Expose a coherent owner-only two-value budget snapshot.

**Independent validation / checkpoint**: Use shared foundation and seeded counters; verify exact values and permissions without running US1 approval or US3 settings services.

**Order**: scenario tests first, then persistence/domain/application work, transport/client integration, and story acceptance. Validate using synthetic sources; no real banking side effects.

- [ ] T035 [P] [US2] Write owner snapshot and protected read contract cases in `backend/tests/contract/owner_budget_test.go`.

  **Depends on**: T019. **Trace**: MO-004; FR-001, FR-020, FR-036; AC-VIEW-001.

  **Parallel set**: US2-tests; prerequisites must be complete before launch.

  **Done when**: Response contains exactly the selected monetary values; unreadable state is not fabricated zero and another owner cannot enumerate protected budgets; successful reads require canonical revision metadata and no-store, with no ETag/304 shortcut.

- [ ] T036 [P] [US2] Write coherent-read and lazy-rollover integration cases in `backend/tests/integration/budget_snapshot_test.go`.

  **Depends on**: T019. **Trace**: MO-003, MO-004; FR-005, FR-006, FR-016, FR-017, FR-020, FR-036; AC-PERIOD-001, AC-TZ-002, AC-VIEW-001.

  **Parallel set**: US2-tests; prerequisites must be complete before launch.

  **Done when**: Seeded mixed-card counters, scheduled rollover and profile transitions cannot produce a mixed revision or old-period read; monetary values and configuration revision describe the same committed state after due rollover.

- [ ] T037 [US2] Implement ReadCurrentBudget with lazy period materialization and one committed snapshot in `backend/internal/application/read_budget.go`, `backend/internal/postgres/budget_snapshot.go`.

  **Depends on**: T035, T036. **Trace**: MO-003, MO-004; FR-001, FR-016, FR-020, FR-036.

  **Done when**: Read path uses foundation root/period services, returns exact committed USD values and their configuration revision, and can be validated entirely with synthetic persisted state.

- [ ] T038 [US2] Implement GET /budget transport and revision metadata in `backend/internal/transport/budget_query.go`.

  **Depends on**: T037. **Trace**: MO-004; FR-001, FR-004, FR-036; contracts/budget-interface.md.

  **Done when**: Current owner identity scopes the query; Budget-Configuration-Revision and Cache-Control: no-store follow the canonical interface contract and same-snapshot mapping; no ETag/304 path is emitted; unavailable and forbidden are distinct safe outcomes.

- [ ] T039 [US2] Build the minimal BudgetView and exact decimal presentation client in `frontend/src/budget/BudgetView.jsx`, `frontend/src/budget/client.js`.

  **Depends on**: T038, T002. **Trace**: MO-004; FR-024, FR-036; AC-VIEW-001.

  **Done when**: Display the two server-provided USD values without local accounting, whole-dollar rounding, history/zone/reserve panels or extra controls.

- [ ] T040 [US2] Add isolated owner-view loading, empty-initialization, unavailable and forbidden states in `frontend/src/budget/BudgetState.jsx`, `frontend/src/budget/BudgetView.test.jsx`.

  **Depends on**: T039. **Trace**: MO-004, MO-005; FR-001, FR-026, FR-033, FR-036.

  **Done when**: No failure or pending setup renders a misleading spendable zero or stale successful snapshot; retries reauthenticate and reread.

- [ ] T041 [US2] Complete US2 acceptance with seed-only fixtures and manual browser protocol in `backend/tests/acceptance/budget_view_test.go`, `frontend/src/budget/acceptance.md`.

  **Depends on**: T040. **Trace**: MO-004; SC-003; AC-VIEW-001.

  **Done when**: Owner/cross-owner, fractional remaining and coherent-boundary scenarios pass without requiring another story's application handlers.

**Checkpoint**: Validate US2 with its own fixture-driven acceptance criteria; do not require another story's application handlers.

### Phase 5: User Story 3 — Change My Limit (P2)

**Goal**: Apply validated owner changes with immediate/scheduled effects and durable feedback.

**Independent validation / checkpoint**: Domain/API tests seed configuration, usage and revision, and verify scheduling with a fake clock without payment handlers. Browser acceptance additionally uses the actual US2 GET /budget query (T038); the US2 page is not required.

**Order**: scenario tests first, then persistence/domain/application work, transport/client integration, and story acceptance. Validate using synthetic sources; no real banking side effects.

- [ ] T042 [P] [US3] Write setting request, receipt and historical command lookup contract cases in `backend/tests/contract/settings_test.go`.

  **Depends on**: T019. **Trace**: MO-002, MO-004; FR-001, FR-015, FR-022, FR-023, FR-027, FR-032; contracts/budget-interface.md.

  **Parallel set**: US3-tests; prerequisites must be complete before launch.

  **Done when**: Cases distinguish invalid amounts, forbidden, revision conflict, payload conflict and accepted receipt timing; missing/malformed expected_revision is invalid; lookup reauthorizes every replay. Domain/API cases seed current revisions; browser metadata cases belong to T047/T048.

- [ ] T043 [P] [US3] Write exact-boundary, supersession, same-active-amount and rollback integration cases in `backend/tests/integration/settings_test.go`.

  **Depends on**: T019. **Trace**: MO-002, MO-003; FR-015, FR-016, FR-022, FR-023, FR-027; AC-LIMIT-001, AC-LIMIT-002, AC-CHANGE-001, AC-CHANGE-002, AC-VALID-001, AC-VALID-005, AC-VALID-006.

  **Parallel set**: US3-tests; prerequisites must be complete before launch.

  **Done when**: Tests expose resets of consumption, stale accepted changes, lost schedules on invalid input and failure to clear a pending decrease when active value is resubmitted; a scheduled amount applied at the boundary invalidates the old revision without a rejected edit undoing rollover. Same-identity transport retry returns its committed outcome without another configuration change.

- [ ] T044 [US3] Implement ChangeConfiguredAmount with revision checking and scheduled-change semantics in `backend/internal/application/change_limit.go`.

  **Depends on**: T042, T043. **Trace**: MO-002, MO-003; FR-015, FR-016, FR-022, FR-023, FR-027, FR-032.

  **Done when**: Canonical configuration constraints and model transition rules apply; all financial usage survives changes and accepted requests alone supersede schedules; due rollover precedes expected_revision validation and rejected edits do not undo independent rollover.

- [ ] T045 [US3] Implement PUT /budget/limit and reauthorized command-result lookup in `backend/internal/transport/settings.go`, `backend/internal/transport/command_query.go`.

  **Depends on**: T044. **Trace**: MO-002, MO-004; FR-001, FR-004, FR-015, FR-026, FR-027; contracts/budget-interface.md.

  **Done when**: Request identity, expected revision, CSRF and amount validation produce durable receipts; missing/malformed revisions are invalid requests, stale revisions reject only the requested change, and ambiguous commits are reconciled with the original identity.

- [ ] T046 [US3] Build isolated SettingsForm and canonical USD request client in `frontend/src/settings/SettingsForm.jsx`, `frontend/src/settings/client.js`.

  **Depends on**: T045, T038, T002. **Trace**: MO-002; FR-015, FR-022, FR-023, FR-032; AC-CONTROL-001.

  **Done when**: Form initialization calls authenticated GET /budget, preserves the canonical header string as expected_revision, and blocks submission if revision metadata is absent/malformed; UI supports only valid configured amount changes; no disable/delete/unlimited control, float-derived payload or client-trusted owner field is sent.

- [ ] T047 [US3] Implement settings receipt, conflict-refresh and uncertain-result feedback in `frontend/src/settings/SettingsReceipt.jsx`, `frontend/src/settings/SettingsForm.jsx`, `frontend/src/settings/client.js`, `frontend/src/settings/SettingsForm.test.jsx`.

  **Depends on**: T046. **Trace**: MO-002, MO-004; FR-015, FR-026, FR-027, FR-036.

  **Done when**: Receipt shows amount and effective timing without adding excluded standing budget panels; initial missing/malformed revision blocks submission; conflict refresh uses GET /budget and requires a new deliberate command with a new identity; uncertain transport retry preserves the original identity and payload. Old receipts never supply an assumed current revision.

- [ ] T048 [US3] Complete settings acceptance with independent API fixtures and the shared budget query and receipt-replay revocation cases in `backend/tests/acceptance/settings_test.go`, `frontend/src/settings/acceptance.md`.

  **Depends on**: T047. **Trace**: MO-002, MO-004; SC-002; AC-LIMIT-001, AC-LIMIT-002, AC-CHANGE-001, AC-CHANGE-002.

  **Done when**: Domain/API scenarios pass with seeded usage/revisions without payment or other story handlers. Browser acceptance exercises actual T038 metadata retrieval, missing-header handling and conflict refresh without requiring the US2 BudgetView page; stale-revision and revoked-permission checks cannot be bypassed.

**Checkpoint**: Validate US3 domain/API behavior independently with seeded revisions. Its browser slice requires T038, including current authentication and revision metadata, but not the US2 BudgetView page.

### Phase 6: User Story 4 — Review Assigned Cardholders (P3)

**Goal**: Provide auditable assigned-only read oversight without financial edit authority.

**Independent validation / checkpoint**: Seed assignments/audit records and verify review/retention independently of owner pages and payment handlers.

**Order**: scenario tests first, then persistence/domain/application work, transport/client integration, and story acceptance. Validate using synthetic sources; no real banking side effects.

- [ ] T049 [P] [US4] Write reviewer budget/audit pagination and role-denial contract cases in `backend/tests/contract/reviewer_test.go`.

  **Depends on**: T019. **Trace**: MO-004, MO-005; FR-001, FR-003, FR-004, FR-029, FR-037; AC-AUTH-002, AC-AUDIT-001, AC-AUDIT-002.

  **Parallel set**: US4-tests; prerequisites must be complete before launch.

  **Done when**: Cases cover assigned/unassigned users, expired pages, forged cursors, attempts to write, and no ordinary export/reconciliation-edit surface.

- [ ] T050 [P] [US4] Write exact-cutoff, revoked-replay and audit/financial separation integration cases in `backend/tests/integration/reviewer_retention_test.go`.

  **Depends on**: T019. **Trace**: MO-004, MO-005; FR-003, FR-029, FR-037; NFR-004, NFR-005; AC-AUDIT-001.

  **Parallel set**: US4-tests; prerequisites must be complete before launch.

  **Done when**: Every page/replayed result checks current assignment; expiry denies detail without deleting counters, identities, pending reservations or original refund links.

- [ ] T051 [US4] Implement ReadAssignedBudget and ListRetainedAudit with current assignment and access evidence in `backend/internal/application/review.go`, `backend/internal/postgres/audit_query.go`.

  **Depends on**: T049, T050. **Trace**: MO-004, MO-005; FR-001, FR-003, FR-004, FR-029, FR-037.

  **Done when**: Protected data is released only after current permission and required access audit succeed; empty retained window differs from unavailable checks.

- [ ] T052 [US4] Implement assigned-only reviewer routes and scoped opaque pagination in `backend/internal/transport/review.go`.

  **Depends on**: T051. **Trace**: MO-004, MO-005; FR-029, FR-037; contracts/budget-interface.md.

  **Done when**: Cursor owner/target scope, page limits and stable ordering follow the contract; old cursor cannot bypass expiry or revocation.

- [ ] T053 [US4] Build read-only AssignedReview and retained audit components in `frontend/src/review/AssignedReview.jsx`, `frontend/src/review/AuditPage.jsx`, `frontend/src/review/client.js`.

  **Depends on**: T052, T002. **Trace**: MO-004, MO-005; FR-001, FR-029, FR-037.

  **Done when**: UI has no amount override, financial correction or arbitrary unassigned-user enumeration; error and empty states accurately reflect server outcomes.

- [ ] T054 [US4] Complete independent reviewer acceptance and expiry evidence checklist in `backend/tests/acceptance/reviewer_test.go`, `frontend/src/review/acceptance.md`.

  **Depends on**: T053. **Trace**: MO-004, MO-005; SC-003, SC-005; AC-AUTH-002, AC-AUDIT-001, AC-AUDIT-002.

  **Done when**: Assigned-only read flow, attempted writes, expired audit and revoked cursor/replay cases pass on seeded fixtures; no other story handler is needed.

**Checkpoint**: Validate US4 with its own fixture-driven acceptance criteria; do not require another story's application handlers.

### Phase 7: Polish & Cross-Cutting Concerns

**Goal**: Integrate all increments and collect evidence without turning educational assumptions into production claims.

**Independent validation / checkpoint**: All four stories work together; full FR/AC coverage and agreed synthetic quality measurements are recorded with limitations.

- [ ] T055 Wire all owner/reviewer/browser and trusted-service routes into the assembled application in `backend/cmd/limits/main.go`, `frontend/src/app.jsx`.

  **Depends on**: T034, T041, T048, T054. **Trace**: MO-001, MO-002, MO-003, MO-004, MO-005; SC-001, SC-002, SC-003.

  **Done when**: Combined flows preserve story-level access and accounting invariants; no UI/route exposes unsupported controls or test-only clocks.

- [ ] T056 Implement bounded-cardinality outcome, latency, availability and contention instrumentation in `backend/internal/transport/metrics.go`, `backend/docs/service-level-indicators.md`.

  **Depends on**: T055. **Trace**: MO-005; NFR-001, NFR-002, NFR-003; SC-004; TD-009; contracts/service-level-indicators.md.

  **Done when**: Service-ingress latency instrumentation is distinguished from the independent observer's end-to-end timing; SLI documentation links the canonical observation protocol and its evidence boundary; business denials count as functioning service, unavailable/timeouts do not; metrics disclose no card/user identifiers or secret payloads.

- [ ] T057 Define independent collector and calendar-slot aggregation cases in `backend/internal/monitor/collector_test.go`, `backend/internal/monitor/aggregation_test.go`.

  **Depends on**: T056. **Trace**: MO-001, MO-005; FR-026; NFR-001, NFR-002, NFR-003; SC-004; TD-009; contracts/service-level-indicators.md.

  **Done when**: Cases cover every Future Validation Expectations category in the canonical SLI contract: month lengths, no traffic, one-flow failure, invalid/slow responses, missing/late/conflicting observations, collector outage, retry recovery, uncertain approval and inter-probe incidents. Assert the fixed expected denominator, conservative combined classification and separation of sampled from continuous-time claims.

- [ ] T058 Implement the independent synthetic monitor, durable observation ledger and report CLI in `backend/cmd/limits-monitor/main.go`, `backend/internal/monitor/collector.go`, `backend/internal/monitor/aggregation.go`, `backend/internal/monitor/ledger.go`, `backend/docs/monitoring-guide.md`.

  **Depends on**: T057. **Trace**: MO-001, MO-004, MO-005; FR-004, FR-026; NFR-001, NFR-002, NFR-003; SC-004; TD-009; contracts/service-level-indicators.md.

  **Done when**: T057 cases pass against the canonical protocol; the collector runs outside the service through normal auth/authority/database paths with safe synthetic fixtures and stable slot/financial identities. Persist the expected schedule independently of received observations, a recoverable approval-identity ledger and allowlisted measurement records; no real funds, bypasses, fabricated reservation expiry or secret logs. Report per-flow/combined/unknown evidence and incident intervals without replacing failed primary attempts with retries. Document the future run/report CLI contract (`go run ./cmd/limits-monitor run` and `go run ./cmd/limits-monitor report --month YYYY-MM` from backend/), required configuration, recovery and observation/log disposition deployment gates; no unqualified availability claim follows from incomplete evidence.

- [ ] T059 [P] Add read-only invariant reconciliation report for counters and financial identities in `backend/tests/integration/reconciliation_report_test.go`, `backend/docs/reconciliation-evidence.md`.

  **Depends on**: T055. **Trace**: MO-001, MO-003, MO-005; FR-011, FR-012, FR-013, FR-014, FR-018, FR-020, FR-035; NFR-006.

  **Parallel set**: X1; prerequisites must be complete before launch.

  **Done when**: Original-period summaries match underlying effects after duplicate, delayed, cancelled, refunded and exception fixtures; report generation grants no internal correction authority.

- [ ] T060 [P] Verify revocation, CSRF, payload redaction and absence of unauthorized write/bypass surfaces in `backend/tests/integration/security_boundaries_test.go`, `backend/docs/security-review.md`.

  **Depends on**: T055. **Trace**: MO-004, MO-005; FR-001, FR-004, FR-029, FR-032; NFR-005.

  **Parallel set**: X1; prerequisites must be complete before launch.

  **Done when**: Owner/other-owner and assigned/unassigned/revoked matrix passes; raw secrets, unsafe logs, cached-permission replay and test-clock routes are absent.

- [ ] T061 [P] Validate restore/retention behavior and document financial-source disposition prerequisites in `backend/tests/integration/restore_retention_test.go`, `backend/docs/retention-review.md`.

  **Depends on**: T055. **Trace**: MO-003, MO-005; FR-012, FR-013, FR-018, FR-037; NFR-004; SC-005.

  **Parallel set**: X1; prerequisites must be complete before launch.

  **Done when**: Restored audit data is purged before exposure; old financial replay/refund/reservation remains correct; snapshot age alone is not claimed as proof of physical per-record erasure.

- [ ] T062 Create and run the proposed synthetic 100-user load harness and capture distribution/contended cases in `backend/tests/load/hundred_user_test.go`, `backend/docs/load-report.md`.

  **Depends on**: T056, T058, T059, T060, T061. **Trace**: MO-001, MO-005; NFR-001, NFR-002, NFR-006; SC-004; research TD-007.

  **Done when**: Fixed dataset, mix, rate, toolchain and capacity are recorded; report includes all outcomes/slow requests and p95 targets, and does not infer monthly availability from the load run.

- [ ] T063 Execute the future quickstart commands and record actual acceptance/race/integration evidence in `backend/docs/validation-report.md`, `specs/001-card-spending-limits/quickstart.md`.

  **Depends on**: T062. **Trace**: MO-001, MO-002, MO-003, MO-004, MO-005; SC-001, SC-002, SC-003, SC-004, SC-005.

  **Done when**: Commands correspond to implemented artifacts; the future monitoring guide supplies real collector/report commands and short fixture verification without claiming a month of evidence; actual pass/fail output and limitations are recorded; planned targets remain distinguishable from measurements.

- [ ] T064 Review external authority/coordinator guarantees, source retention, recovery and full requirement coverage in `backend/docs/release-gates.md`, `backend/docs/requirements-coverage.md`.

  **Depends on**: T063. **Trace**: MO-001, MO-003, MO-004, MO-005; NFR-003, NFR-004, NFR-005, NFR-006.

  **Done when**: All required dependencies and evidence have owners; monthly comparison requires the canonical full UTC window, monitoring completeness, per-flow/combined/unknown results and known-incident reconciliation. Sparse observations, a passing sampled ratio or short-load output cannot establish continuous-time availability; unresolved legal/provider/disposition conditions block live deployment rather than becoming guessed policy; no deployment is performed by this task list alone.

**Checkpoint**: Review the phase completion evidence before dependent work.

### Dependencies & Execution Order

#### Phase and Story Graph

```mermaid
flowchart TD
  Setup["Setup: T001–T003"] --> Foundation["Foundation: T004–T019"]
  Foundation --> US1["US1: shared spending / P1"]
  Foundation --> BudgetQuery["US2 query: T035–T038 / P1"]
  BudgetQuery --> US2["US2 page + acceptance: T039–T041"]
  Foundation --> US3["US3 domain/API: T042–T045 / P2"]
  Foundation --> US4["US4: assigned review / P3"]
  BudgetQuery --> SettingsBrowser["T046–T048: US3 browser slice"]
  US3 --> SettingsBrowser
  US1 --> Assemble["T055: assemble routes"]
  US2 --> Assemble
  SettingsBrowser --> Assemble
  US4 --> Assemble
  Assemble --> Metrics["T056–T058: instrumentation + independent monitor"]
  Assemble --> Checks["T059–T061: parallel verification"]
  Metrics --> Evidence["T062–T064: load, validation, release evidence"]
  Checks --> Evidence
```

The per-task prerequisite lists are authoritative. Each prerequisite has a lower task number;
there are no cyclic or forward task dependencies. After foundation, stories can begin domain/API
work against fixed contracts and seeded state.
US3 browser work explicitly waits for the US2 query T038 via T046; no dependency on the US2 page
T039–T041 is implied. Story priority alone creates no further dependencies. Final route assembly
waits for all four stories. T057 defines monitor cases before T058 implements their behavior; the
cross-cutting checks T059–T061 can proceed while that sequential monitoring work is completed.

#### Shared File Ownership and Parallel Barriers

- T001 owns initial Go dependency/entry scaffold; T055 updates assembled entry only later.
- T002 owns initial frontend app entry; story tasks stay in their own directories until T055.
- Foundation owns common schemas/adapters/helpers; a story changing a shared interface must coordinate
  and update its consumers, not silently broaden a parallel task.
- Each parallel set writes different paths. Integration suites use isolated disposable databases.
- Initial story acceptance may use contract doubles/seeded state for other slices, but invariant tests
  that claim PostgreSQL behavior must use real PostgreSQL.

### Parallel Examples per User Story

| Story | After prerequisites | Safe parallel writing example | Join before implementation |
| --- | --- | --- | --- |
| US1 | T019 | T020, T021, T022, T023 (distinct contract/integration files) | T024 waits for all four scenario definitions. |
| US2 | T019 | T035, T036 (owner query contract versus DB snapshot cases) | T037 waits for both. |
| US3 | T019 | T042, T043 (settings API contract versus scheduling integration cases) | T044 waits for both; browser T046 also waits for T038. |
| US4 | T019 | T049, T050 (review contract versus retained/expired data cases) | T051 waits for both. |

Other available sets: S1 at setup, F1 after T008, and X1 after route assembly.
Parallel opportunities are descriptions of future work, not instructions to spawn implementation
agents or execute code during this documentation stage.

### Requirement and Objective Coverage

| Objective | Implementing / verification task slices |
| --- | --- |
| MO-001 | T005–T019; all US1 tasks; T059, T062 |
| MO-002 | shared configuration/receipt/period foundation; all US3 tasks |
| MO-003 | T008, T012, T015; US1 lifecycle/refund/boundary tasks; T059 |
| MO-004 | T011, T013; all US2/US3/US4 access and view tasks; T058, T060 |
| MO-005 | T010, T014, T016; US4; final evidence/recovery/quality tasks |

Every FR is identified in at least one task's Trace body. All constrained model fields are explicitly
cited in an implementing persistence/adapter task; their constraints remain canonical in data-model.md.
The task file must be rechecked if requirements, fields, contracts, or targets change.

### Implementation Strategy

#### MVP First — Hypothetical Future Execution Only

1. Finish Setup and the complete Foundation, including mandatory audit, trusted evidence,
   fail-closed outcomes, and retention separation.
2. Complete US1 and validate its synthetic coordinator flow without needing owner/settings/reviewer UI.
3. Stop for evidence review. This proves only a scoped implementation increment; it does not satisfy
   the complete feature or authorize deployment.
4. Add US2 and US4 as independent increments; add US3 domain/API work independently and its
   browser flow after T038. Then assemble and run the cross-cutting phase.

#### Incremental Delivery

Develop the two P1 stories first when working sequentially, followed by P2 settings and P3 oversight.
If work is staffed in parallel, use the explicit dependency graph and separate file ownership;
US3 browser integration waits for the US2 query rather than the US2 page.
After every story, demonstrate its independent test criteria and rerun affected shared invariants.
No instruction in this document advances the current session to implementation.

#### Completion and Evidence Rules

A future task is complete only when its Done when criteria and referenced verification evidence hold.
Record actual outcomes, commands, environment/fixture revisions, failures and limitations. Do not
precheck tasks because their descriptions have been written. The current list intentionally contains
no completed checkboxes. Monthly availability, physical backup disposal, provider guarantees and
legal applicability require their own evidence; a short load run or documentation check cannot prove them.

## Assumptions and Deployment Gates

The selected educational business rules are recorded below; there are no unresolved business
clarification markers in this version. Proposed story priorities are document ordering, not an
approved release commitment. TD-001–009 record engineering choices; workload/measurement topology,
identity-authority integration and deployment environment remain explicitly hypothetical.

| Topic | Status | Required evidence before real deployment |
| --- | --- | --- |
| Jurisdiction and regulatory obligations | Unresolved applicability. | Qualified jurisdiction-specific review with supporting sources; no compliance certification is claimed. |
| Actual identity, funding, profile and reviewer sources | Hypothetical prerequisites. | Demonstrated current authority/revocation and commit-validity contracts. |
| Banking execution and lifecycle replay | Hypothetical prerequisites. | Durable coordinator idempotency, stable semantic identities, replay and reconciliation agreements. |
| Financial-reference and operational observation disposition | Unresolved production policy. | Adopted lawful retention/replay/disposal rules; no guessed destructive cleanup. |
| Audit physical disposal across backups | Deployment qualification. | Evidence of payload/key disposal and safe restore; snapshot age alone is insufficient. |
| Performance and monthly availability | Assumed targets; unmeasured. | Actual scoped load, monitor completeness, monthly and incident evidence with sampling limits. |
| Tooling and dependency compatibility | Proposed planning baseline. | Locked versions, compatibility/security verification before separately authorized implementation. |

These gates constrain a hypothetical deployment; they are not missing credentials to fabricate or
permission to expand the homework into implementation. See the
[dependency contract](specs/001-card-spending-limits/contracts/dependencies.md).

### Confirmed Decision Register

All decisions below were made in this conversation on 2026-12-11. IDs are preserved for traceability.
D-003 was an umbrella elicitation area, not a separately approved business rule.

| ID | Confirmed decision |
| --- | --- |
| D-001 | Accumulated spending over a period; no independent per-operation limit. |
| D-002 | Cardholder-managed amount; internal oversight is read-only. |
| D-004 | Calendar month. |
| D-005 | Profile time zone. |
| D-006 | Zone changes take effect next period. |
| D-007 | Contiguous transition periods without gaps or overlap. |
| D-008 | Purchases and outgoing card-funded transfers; no cash withdrawal principal. |
| D-009 | Exclude verified own-card/account transfer principal. |
| D-010 | Include card-to-card and card-funded IBAN transfers. |
| D-011 | Included-operation principal only, without fees. |
| D-012 | Reserve allowance on approval. |
| D-013 | Release on confirmed cancellation/final failure, not timeout. |
| D-014 | Same-period credited principal refunds restore allowance. |
| D-015 | Later-period refunds correct original history only. |
| D-016 | Increase immediately; decrease next period. |
| D-017 | Configured amount recurs. |
| D-018 | No unused-capacity carryover. |
| D-019 | Original approval period owns consumption. |
| D-020 | Hard limit; equality permitted; overage rejected in full. |
| D-021 | One shared cardholder allowance across supported cards/accounts. |
| D-022 | Single currency, no conversion. |
| D-023 | USD. |
| D-024 | Zero/negative configured amounts invalid. |
| D-025 | Minimum USD 1. |
| D-026 | Maximum USD 10,000. |
| D-027 | Whole-dollar configuration; fractional values rejected. |
| D-028 | Exact cent operation accounting. |
| D-029 | Automatic initial configuration. |
| D-030 | Initial USD 1,000. |
| D-031 | Full amount for first partial month. |
| D-032 | Reject new operations if reliable evaluation is unavailable; allow retry. |
| D-033 | Later accepted changes supersede scheduled decreases. |
| D-034 | Only flows evaluated before authorization/debit. |
| D-035 | Internal read access to assigned cardholders only. |
| D-036 | Personal physical/virtual USD debit cards. |
| D-037 | Unknown recipient ownership counts as another recipient. |
| D-038 | No deactivation. |
| D-039 | Valid initial profile zone required, no UTC fallback. |
| D-040 | Changed final amount is a reconciliation exception, without automatic adjustment. |
| D-041 | Cardholder budget view: effective limit and available allowance only. |
| D-042 | 90-day detailed audit retention, assumed educational policy. |
| D-043 | 100 concurrent users; p95 decision ≤1 s, budget read ≤2 s; monthly availability ≥99.9%. |
| D-044 | New cardholders without previous system operations only; no legacy migration. |
| D-045 | Exclude all fees, including fees on excluded operations. |
| D-046 | An accepted request equal to the active amount cancels a pending decrease. |
