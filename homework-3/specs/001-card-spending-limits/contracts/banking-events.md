# Banking Evaluation and Lifecycle Contract

**Status**: Hypothetical trusted integration only. No payment execution or event consumer exists.
Basis: [spec.md](../spec.md), [data-model.md](../data-model.md), [dependencies](dependencies.md).

## Evaluation Boundary

A trusted banking coordinator performs independent banking checks and requests a spending-limit
decision before it permits execution. It authenticates as an allowlisted service (proposed mTLS
plus service identity). The budget service does not act as a banking ledger or execute transfers.

Evaluation input:
- issuer, request_id (one evaluation attempt), operation_id (stable financial operation);
- source_card_ref, source_account_ref, authoritative cardholder/funding evidence revisions;
- kind PURCHASE, CARD_TRANSFER, or IBAN_TRANSFER; principal amount as exact USD decimal string;
- independently identified fee amount, destination reference and trusted ownership evidence;
- coordinator correlation reference. No PAN, security code, secret, or client-selected approval time.

Principal and fee must be distinguishable. Verified own-transfer principal, all fees, and cash
withdrawal principal receive NOT_APPLICABLE_TO_ALLOWANCE classification, not unconditional banking
approval. Unknown recipient ownership counts as another recipient. Unknown funding/cardholder
identity makes reliable evaluation impossible and returns unavailable.

Normal positive cent principal is validated without floating-point conversion. Sub-cent, non-USD,
malformed, or contradictory inputs cannot be silently normalized into approval.

## Evaluation Outcomes

| Outcome | Required coordinator behavior |
| --- | --- |
| ALLOWANCE_RESERVED | Receipt contains operation_id, approval reference, approved principal, original period reference and approved_at. Reservation and audit are committed before response. Coordinator may proceed only after all other banking checks; this is not evidence of executed payment. |
| LIMIT_EXCEEDED | Whole request rejected by this control; no reservation or partial approval. |
| NOT_APPLICABLE_TO_ALLOWANCE | The approved scope excludes principal/fee classification. Continue independent banking policy; do not interpret it as an override. |
| INVALID_REQUEST / UNSUPPORTED | No normal financial effect. Record necessary sanitized evidence; do not bypass the control. |
| IDENTITY_CONFLICT | Same stable identity differs in financial fields; require reconciliation. |
| UNAVAILABLE / COMMIT_UNCERTAIN | Do not start unchecked execution or create a fresh identity to bypass the uncertainty. Look up/retry the same request and operation identity. |

Only the durable approval instant sampled after the root lock determines approval period. Client
time and later final-debit time do not choose the period. The service returns business outcomes;
transport mapping may use 200 for a durable ALLOWANCE_RESERVED/LIMIT_EXCEEDED decision, 409 for
identity conflict, and 503 for unavailable. Transport timeout is not cancellation.

A coordinator must not execute the same operation twice when replaying a response. Required
coordinator idempotency and durable lookup are integration prerequisites; PostgreSQL alone does not
guarantee remote exactly-once payment execution. No unsolicited refund/cancellation is sent by this
planning workflow.

## Lifecycle Envelope

Each message includes trusted issuer, delivery event_id, business operation_id, event_kind,
source sequence/version, occurred_at, received correlation, principal/currency, canonical payload
fingerprint, and, for a refund, stable refund_id and actual credited_at. Untrusted actors cannot
invoke this channel.

| Event kind | Required evidence | Effect |
| --- | --- | --- |
| FINAL_DEBIT | Original operation link and unchanged principal; definitive source outcome | RESERVED → DEBITED in the original period, once. |
| FULL_CANCELLATION | Definitive source cancellation, before final debit | Release original reservation once. |
| DEFINITIVE_FAILURE | Final failed outcome, not a timeout | Release original reservation once. |
| UNKNOWN / TIMEOUT | Non-terminal status | Keep reservation. |
| PRINCIPAL_REFUND_CREDITED | Actual credit plus original debited operation and stable refund identity | Reduce original-period net principal by verified refunded amount, once. Never restore another period. |
| MISMATCH / CONTRADICTION | Preserve observed raw fact through sanitized allowlisted evidence | Exception, no automatic counter correction; fail closed if allowance cannot be trusted. |

Fees never become negative principal or principal refunds. Full principal refunded total cannot exceed
original settled principal; excess/unmatched refund data is an exception. Changed final principal,
partial capture, refund reversals, and contradictory terminal events are outside the normal automatic
transition set, not silently discarded.

Duplicate delivery with a new event_id but the same semantic final-debit/refund identity still has
one effect. Earlier/later arrival does not authorize impossible transitions. Store deferred evidence
for reconciliation; after valid prerequisites arrive, deterministic dedup processing may resume.
A timeout after commit is resolved through the operation identity, not a second approval.

## Reconciliation and Audit

Same-amount lifecycle application, event receipt, period counters, and required audit evidence share
one transaction. Changed/ambiguous facts create a separate financial exception and reliability flag.
Read-only reviewers can inspect permitted evidence but cannot edit financial state.

The external trusted reconciliation authority owns resolution evidence; no public correction route
is designed here. A future integration must prove identity/authority, no duplicate correction, preserved
original period, and corrected aggregate reconciliation before removing an unreliable flag.

Audit-detail expiration after 90 days does not expire event/refund/operation identities or release
reservations. Long-lived references and source replay commitments are described in dependencies.
