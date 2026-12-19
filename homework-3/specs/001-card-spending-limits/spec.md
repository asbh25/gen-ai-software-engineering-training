# Feature Specification: Shared Monthly Card Spending Limit

**Feature directory**: `specs/001-card-spending-limits`
**Feature Branch**: Not created; feature directory and branch naming are independent.
**Created**: 2026-12-11
**Status**: Product-specification working artifact; consolidated into [the submission](../../specification.md). Implementation remains unverified.
**Input**: Homework 3; documentation only. Explanations are Ukrainian; documents are English.
The student's current instruction permits batches of up to three questions, superseding the earlier
single-question workflow. No subsequent Spec Kit stage is authorized automatically.

## User Scenarios & Testing *(mandatory)*

### Objective and Scope

Enable a cardholder to control cumulative monthly principal spending across their supported cards
with one predictable USD budget, while assigned internal reviewers can inspect decisions without
changing the user's limit.

This version covers personal physical/virtual USD debit cards, purchases, and outgoing card-funded
card-to-card/IBAN transfers that can be evaluated before authorization. It excludes cash withdrawal
principal, verified own-transfer principal, currency conversion, credit/corporate/joint cards,
offline/uncontrolled debits, and automatic correction of changed final-debit principal.
All fees are excluded. Initial scope is new cardholders without previous operations in this system;
legacy-user rollout and historical migration are outside scope (D-044, D-045).

This product working file supplies the confirmed requirements for [specification.md](../../specification.md).
The separately requested planning, tasks and submission stages now provide technical guardrails,
beginning/ending context and the complete decomposition. No application, API, UI or executable
application tests are produced by these documentation stages.

### Mid-Level Objectives

| ID | Observable objective | Verification |
| --- | --- | --- |
| MO-001 | Enforce one shared monthly budget across supported cards without duplicate consumption or concurrent over-approval. | Boundary, cross-card, concurrency, and lifecycle scenarios. |
| MO-002 | Let an owner configure a valid whole-dollar limit with predictable immediate/scheduled effects. | Range, precision, authorization, and scheduling scenarios. |
| MO-003 | Attribute spending, cancellations, and refunds consistently to periods, including zone transitions. | Period-boundary, refund, and unknown-result fixtures. |
| MO-004 | Let the owner see current limit and available allowance, and restrict internal oversight to assigned users. | Read-view and positive/negative access review. |
| MO-005 | Supply reviewable, privacy-conscious audit evidence and meet stated assumed service targets. | Audit retention/privacy review and documented future load/availability checks. |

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

### Acceptance Scenarios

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

### Edge Cases and Failure Behavior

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

## Requirements *(mandatory)*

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
volumes, request frequency, and environment must be fixed in the later plan before results are compared.
The proposed test duration and fixture shape are verification assumptions, not extra user decisions.

Audit detail retention is distinct from accounting/source-record retention. Expiring audit detail must
not break original-operation references or historical correction. The required retention and availability
of authoritative financial-source data must be specified in the later plan; this homework does not claim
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

## Success Criteria *(mandatory)*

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

## Assumptions

### Confirmed Decisions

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
| D-041 | Cardholder budget view: effective limit and available allowance only (answer 1B). |
| D-042 | 90-day detailed audit retention, assumed educational policy (answer 2B). |
| D-043 | 100 concurrent users; p95 decision ≤1 s, budget read ≤2 s; monthly availability ≥99.9% (answer 3A). |
| D-044 | New cardholders without previous system operations only; no legacy migration (answer 1A). |
| D-045 | Exclude all fees, including fees on excluded operations (answer 2A). |
| D-046 | An accepted request equal to the active amount cancels a pending decrease (answer 3A). |

### Hypothetical Dependencies and Proposed Technical Guardrails

These describe required information and conservative handling derived from the agreed rules.
The selected hypothetical stack is documented in plan.md; integrations and production capability
are not established by the design.

- Existing trusted identity, card eligibility/ownership, source-funding attribution, profile zone,
  reviewer-assignment, approval, final-debit, cancellation/failure, and credited-refund information.
- Stable operation/event identities and correlation across retries; one business event has one effect.
  A conflicting payload using an existing identity is an exception rather than a new financial effect.
- Unsupported currency, malformed/sub-cent monetary inputs, unlinked or excess refunds, and contradictory
  lifecycle data are not silently rounded, exempted, or automatically applied. Preserve necessary evidence
  and require reconciliation; apply the already agreed unavailable rule where trustworthy evaluation is lost.
- Imported correction/reconciliation is outside internal reviewers' read-only authority. Its owning external
  process, access controls and trusted correction evidence remain deployment prerequisites in the dependency contract.
- Unknown destination ownership is sufficient to count a transfer, not to exempt it. Unknown source-owner
  attribution is different: it prevents trustworthy evaluation and follows the unavailable rule.
- The hypothesis of existing authoritative banking sources does not establish that any such service exists
  in this repository. Integration contracts, freshness budgets, and financial-record retention remain
  explicit dependency contracts and deployment gates, not claims of current capability.

### Business Decision Review

The three consolidation questions are resolved under D-044/045/046. No unanswered business
clarification markers remain. This confirms the selected educational scope, not fitness for a
real bank or availability of hypothetical dependencies.

Story priorities remain proposed document ordering rather than a release commitment. The plan now
documents traffic mix, technical representation, freshness/commit guarantees and dependency contracts.
Actual authority/provider integration, source disposition and external correction evidence remain
explicit deployment gates; no unrequested implementation stage is run.

### Homework Handoff Boundary

The separately requested submission stage assembled root [specification.md](../../specification.md),
[agents.md](../../agents.md), [Copilot rules](../../.github/copilot-instructions.md) and
[README.md](../../README.md). This working spec remains the source for stable product identifiers.
The root specification incorporates the full objective-linked task list and guardrails. No automatic
implementation or publication follows from document assembly.
