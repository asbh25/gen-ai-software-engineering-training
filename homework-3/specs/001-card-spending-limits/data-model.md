# Data Model and State Rules

**Status**: Hypothetical relational design only; no schema or migration exists.
**Basis**: [spec.md](spec.md), [research.md](research.md), [interfaces](contracts/budget-interface.md).

## Representation and Invariants

- IDs: opaque UUID values generated/validated at trusted boundaries; external identities are
  namespaced by issuer. They are not card numbers.
- Money: Go int64/PostgreSQL bigint cents, explicit USD, checked arithmetic. Configuration:
  100–1,000,000 cents and divisible by 100. Operation principal: positive exact cents; no float,
  negative purchase amount, sub-cent rounding, or client-provided counter is accepted.
- UTC instants have microsecond precision in storage. Calendar labels and IANA zone identifiers
  are separate values. Record tzdata version and frozen actual boundaries.
- available = period.limit_cents - period.net_debited_cents - period.reserved_cents.
  All counters are nonnegative. In a trusted normal period, net debit + reserved ≤ limit.
- Summary totals must reconcile to financial operation/refund records. Row-local checks cannot
  enforce sums over other rows; the common root transaction enforces cross-record invariants.
- Audit expiration never deletes correctness records or foreign-key targets.

## Entities

| Entity | Principal fields | Keys / relationships / validation |
| --- | --- | --- |
| CardholderControl | cardholder_id; configured_cents; scheduled_cents nullable; scheduled_period_label nullable; active_period_id; revision; reliability_state; reliability_reason_ref | Permanent PK cardholder_id; shared lock root. Configuration bounds and whole dollars. Scheduled fields are both present or both absent. One root for all cards/accounts. |
| Period | id; cardholder_id; calendar_label; zone_id; tzdata_version; starts_at; ends_at; limit_cents; net_debited_cents; reserved_cents; status | Unique cardholder/calendar_label. Half-open [start,end), start < end; adjacent periods contiguous. One active period. Root serializes changes; enforce overlap exclusion as a second integrity check where supported. Historical period and amounts are not recomputed from current profile. |
| CardEligibility | issuer; card_id; cardholder_id; account_ref; is_personal; is_debit; currency; physical_or_virtual; source_revision | Authoritative adapter projection, not a second owner of truth. Used only with a valid source revision. No PAN/security code. Changed card IDs do not create a new budget. |
| Operation | issuer; operation_id; cardholder_id; source_card_ref; period_id; approved_at; principal_cents; currency; lifecycle_state; refunded_cents; reconciliation_state; fingerprint | Unique issuer/operation_id. Immutable original owner, approved principal, approval period/time. Normal lifecycle RESERVED, DEBITED, RELEASED. Refund total 0..principal on DEBITED records. |
| Refund | issuer; refund_id; operation_id; principal_cents; credited_at; payload_fingerprint | Unique business refund identity; FK original operation; positive cents; cumulative credited principal ≤ original settled principal. Original period receives adjustment, regardless of receipt month. |
| CommandReceipt | issuer; request_id; actor_scope; command_kind; target_ref; fingerprint; outcome; receipt_fields; financial_ref; decided_at | Unique issuer/request_id. Stores committed logical result; reauthorization required before disclosure. A retryable pre-commit infrastructure failure is not a permanent business rejection. |
| EventReceipt | issuer; event_id; business_identity; payload_fingerprint; processing_state; financial_ref; source_sequence | Delivery dedup plus semantic identity. Same payload replays; conflicting identity or impossible order becomes exception. Refund identity is not replaced by delivery ID. |
| FinancialException | id; cardholder_id; operation_ref nullable; source_event_ref; observed_principal nullable; category; resolution_state; trusted_resolution_ref nullable | Preserve minimal necessary evidence. No counter mutation from an untrusted/conflicting event. Reviewer role cannot resolve. Unreliable allowance blocks new approvals. |
| AuditEvent | id; recorded_at; expires_at; actor_ref; cardholder_ref; action; outcome; before_after_allowlist; correlation_ref | expires_at = recorded_at + 90 elapsed days. Only allowlisted fields, no raw headers/token/body. No deletion cascade to financial tables. Append-only except retention disposal. |
| AuthorityEvidence | subject; profile_zone; assignment_state; revocation_state; source_revision; valid_at_commit | Owned by hypothetical authority. Locally mirrored changes must coordinate through the cardholder root before acknowledgment; otherwise the adapter fails the live-approval gate. |

Financial identities, period summaries, and minimal lifecycle links remain while financial/replay
obligations require them. This model does not select a legal maximum financial retention period.
The educational topology performs no destructive financial-reference purge; production disposal
requires an adopted source-retention/replay agreement before deployment. Audit copies are separately
purged/filtered at the 90-day cutoff, including on restore.

## Serialization and Mutation Protocol

1. Authenticate and authorize the actor/service; parse exact money and IDs. Obtain trusted
   eligibility/funding/profile/assignment evidence outside the transaction.
2. Start transaction; create/find the permanent control row with unique-key arbitration, then lock it.
   All monetary, schedule, profile-projection, and reliability writers use this root.
3. Revalidate authority revisions under the integrated commit protocol. Reconcile receipt identity.
   A previous committed result is disclosed only after current authorization.
4. Sample live database time after waiting for the root; advance periods as needed in calendar-label
   order. Apply scheduled amount, freeze profile zone and UTC bounds, and select [start,end).
5. For approval, use the same snapshot to classify, check allowance, create operation/reservation,
   update counters, and write receipt and required audit event. For lifecycle events, lock original
   periods/operations in ascending IDs after root; validate transition and adjust once.
6. Commit before replying. A required audit-write failure rolls back the financial mutation.
   Rejection outcomes are recorded without a reservation. No network call is made under this lock.
7. On ambiguous commit, look up the same identity; do not issue a fresh approval automatically.
   Retry deadlock/serialization abort only after rollback, with the same identities and total deadline.

Technical timeout budget: 200 ms acquiring a contended root and 800 ms total local evaluation,
leaving response margin within the 1-second assumed target. At most two complete retries within
that deadline; otherwise return unavailable. These are proposed engineering budgets, not measured
performance or business permission to expire a reservation.

## State Transitions

| Current state | Input | Financial effect / outcome |
| --- | --- | --- |
| No approved operation | Eligible new approval with enough allowance | RESERVED; add principal to original period reserved counter; persist approval identity/time. |
| No approved operation | Principal above allowance | Business rejection; no operation reservation. Repeating this request replays the rejection. |
| RESERVED | Same-principal final debit | DEBITED; subtract reserve, add gross settled principal in original period, once. |
| RESERVED | Confirmed full cancellation / definitive failure | RELEASED; subtract reserve in original period once. |
| RESERVED | Timeout / unknown outcome | No release or automatic expiry. |
| DEBITED | Linked credited principal refund | Record refund identity; lower original-period net debit; lifecycle remains DEBITED. |
| Any | Same event/identity/payload delivered again | No new financial effect. |
| Any | Same identity with a different payload, terminal contradiction, premature refund, or changed final principal | Preserve exception; do not guess a transition or automatically adjust allowance; mark unreliable if counters cannot be trusted. |
| RELEASED | Later contradictory settlement | Exception; no silent recreation or reversal of the released reservation. |

A refund arriving before the necessary settlement is known is deferred for reconciliation, not
silently applied or forgotten. Partial capture/changed final principal is outside the normal
unchanged-amount design. An external trusted resolution may unblock reliability only with a
deduplicated evidence-backed correction; that external correction workflow is not a new reviewer
write endpoint in this feature.

## Period and Configuration State

- New eligible cardholder without prior system operations: initialize 100,000 cents once, full first
  partial month. Missing/invalid initial profile zone blocks evaluation; no UTC default.
- Accepted amount > effective amount: update active configured/period amount now, clear old schedule.
- Accepted amount < effective amount: replace schedule for next period; leave current amount unchanged.
- Accepted amount = effective amount: clear pending decrease; preserve current amount and all usage.
- Rejected or stale-version setting request leaves active and scheduled amounts unchanged.
- Each accepted setting has an idempotent receipt and configuration revision increment, including
  an accepted same-active-amount request. Initialize the revision once; also increment it when
  rollover applies a scheduled amount. Ordinary spending/refund/counter changes do not increment
  this configuration revision. A rollover with no configuration change need not increment it.
  Use expected_revision to reject stale concurrent edits under the root lock after rollover;
  a rejected edit is not the later accepted change in D-033. GET /budget returns this revision in
  Budget-Configuration-Revision from the same transaction as its values; see the interface contract.
- Frozen periods preserve history. At rollover, next start equals old end; target label advances once;
  next end is day 1 after the target month in its selected zone. Do not calculate a month as 30 days.
- A valid unique boundary is required. Ambiguous/nonexistent local boundaries fail closed without
  choosing an arbitrary banking rule. Persisted boundaries survive tzdata updates.
- A budget read lazily advances overdue periods using the same root transaction. It returns only
  current configured and available values. It cannot expose stale previous-month configuration.
- New/replaced cards reuse the same control row. Closing a card cannot cascade-delete old operations.

## Canonical Field References

The references below name the fields in the Entities table for task citations. Constraints are
in that table, Representation and Invariants, and the state-transition sections; no new business
rule is introduced here. A slash between issuer and an ID in earlier prose denotes a composite
identity, now listed as two fields. CardEligibility.is_personal/is_debit/currency spell out the
existing personal/debit/USD flags. AuthorityEvidence names the existing combined profile/reviewer
assignment evidence row; valid_at_commit denotes the authority's commit-validity guarantee.

### CardholderControl

`CardholderControl.cardholder_id`, `CardholderControl.configured_cents`, `CardholderControl.scheduled_cents`, `CardholderControl.scheduled_period_label`, `CardholderControl.active_period_id`, `CardholderControl.revision`, `CardholderControl.reliability_state`, `CardholderControl.reliability_reason_ref`.

### Period

`Period.id`, `Period.cardholder_id`, `Period.calendar_label`, `Period.zone_id`, `Period.tzdata_version`, `Period.starts_at`, `Period.ends_at`, `Period.limit_cents`, `Period.net_debited_cents`, `Period.reserved_cents`, `Period.status`.

### CardEligibility

`CardEligibility.issuer`, `CardEligibility.card_id`, `CardEligibility.cardholder_id`, `CardEligibility.account_ref`, `CardEligibility.is_personal`, `CardEligibility.is_debit`, `CardEligibility.currency`, `CardEligibility.physical_or_virtual`, `CardEligibility.source_revision`.

### Operation

`Operation.issuer`, `Operation.operation_id`, `Operation.cardholder_id`, `Operation.source_card_ref`, `Operation.period_id`, `Operation.approved_at`, `Operation.principal_cents`, `Operation.currency`, `Operation.lifecycle_state`, `Operation.refunded_cents`, `Operation.reconciliation_state`, `Operation.fingerprint`.

### Refund

`Refund.issuer`, `Refund.refund_id`, `Refund.operation_id`, `Refund.principal_cents`, `Refund.credited_at`, `Refund.payload_fingerprint`.

### CommandReceipt

`CommandReceipt.issuer`, `CommandReceipt.request_id`, `CommandReceipt.actor_scope`, `CommandReceipt.command_kind`, `CommandReceipt.target_ref`, `CommandReceipt.fingerprint`, `CommandReceipt.outcome`, `CommandReceipt.receipt_fields`, `CommandReceipt.financial_ref`, `CommandReceipt.decided_at`.

### EventReceipt

`EventReceipt.issuer`, `EventReceipt.event_id`, `EventReceipt.business_identity`, `EventReceipt.payload_fingerprint`, `EventReceipt.processing_state`, `EventReceipt.financial_ref`, `EventReceipt.source_sequence`.

### FinancialException

`FinancialException.id`, `FinancialException.cardholder_id`, `FinancialException.operation_ref`, `FinancialException.source_event_ref`, `FinancialException.observed_principal`, `FinancialException.category`, `FinancialException.resolution_state`, `FinancialException.trusted_resolution_ref`.

### AuditEvent

`AuditEvent.id`, `AuditEvent.recorded_at`, `AuditEvent.expires_at`, `AuditEvent.actor_ref`, `AuditEvent.cardholder_ref`, `AuditEvent.action`, `AuditEvent.outcome`, `AuditEvent.before_after_allowlist`, `AuditEvent.correlation_ref`.

### AuthorityEvidence

`AuthorityEvidence.subject`, `AuthorityEvidence.profile_zone`, `AuthorityEvidence.assignment_state`, `AuthorityEvidence.revocation_state`, `AuthorityEvidence.source_revision`, `AuthorityEvidence.valid_at_commit`.
