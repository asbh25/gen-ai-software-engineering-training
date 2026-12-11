# Hypothetical Dependency Contracts

No listed integration is known to exist in this repository. These are design prerequisites.
A real implementation must validate them before authorizing live spending.

| Authority | Required information / guarantee | Failure behavior |
| --- | --- | --- |
| Identity/session issuer | Verifiable actor and service identity; role and revocation state; protected session lifecycle. | Unauthenticated/forbidden or unavailable; never trust browser-supplied roles. |
| Eligibility/funding registry | Card owner, account funding attribution, personal debit/USD eligibility, revision, closure/replacement relation. | Unknown source attribution → unavailable. Ineligible instrument → outside supported normal flow, never an implicit bypass. |
| Destination ownership registry | Positive verified common ownership or unknown/different owner. | Unknown destination owner counts as another recipient, under normal allowance checks. |
| Profile authority | Valid IANA zone and monotonically versioned updates. | Missing initial zone blocks first use. Freeze active period; use valid current profile at serialized next boundary. |
| Reviewer assignment authority | Current assigned cardholder set, revision, revocation acknowledgment. | Deny unassigned access. If current permission cannot be established, fail closed. |
| Banking coordinator | Stable operation/request identities, independent checks, no execution without durable allowed outcome, idempotent execution/lookup. | Uncertain outcome is reconciled with same identity, not bypassed by new operation IDs. |
| Financial lifecycle source | Stable operation/refund semantic identity, exact principal/fee distinction, definitive status/credited time, replayable evidence. | Out-of-order or conflicting evidence becomes a preserved exception; no invented finality. |
| Reconciliation authority | Evidence-backed corrections and authorized external resolution; no reviewer write privilege. | Reliability remains blocked while financial state cannot be trusted. |

## Freshness and Commit Guarantee

Educational integration choice: authoritative profile, funding/eligibility, and assignment revisions
are mirrored transactionally or share an atomic local revision fence. Their changes coordinate with
the same cardholder root before the authority acknowledges them effective. Evidence fetched before
locking must still match the current local authoritative revision after locking.

This is stronger than an arbitrary five-second cache TTL. A remote cache without a guaranteed
revocation/ownership fence does not satisfy this assumption. If the upstream system cannot supply
it, the integration gate fails: do not approve live operations or disclose reviewer data based on
an unverified stale snapshot. No synchronous remote call is held inside a financial lock.

Initial enrollment requires an authoritative new-user/no-prior-system-operations fact. Duplicate
enrollment is idempotent; a second card or retry cannot create another USD 1,000 budget. Previously
active users and migration are outside the approved version.

## Financial Records Versus Audit Records

The source must preserve/replay the minimum operation/refund facts needed to reconcile pending
reservations and accepted historical adjustments, and must not replay retired identities as fresh
operations. Operation/reference retirement requires an adopted replay/disposition contract.
Until such a production contract exists, the educational design has no destructive financial-reference
purge. Minimize fields; do not treat this as indefinite retention approval for every personal field.

The 90-day policy applies to audit detail only. Normal budget/event processing must still work for:
a reservation older than 90 days, a credited refund of an old operation, and duplicate financial
messages after audit expiration. Reviewers see only retained audit detail for assigned cardholders.
Audits, application logs, queues/exports, backup restores, and finance references have separate
disposal responsibilities; no cascade from an expired audit row is permitted.

## Environment and Release Gates

Hypothetical identity/provider URLs, signing and encryption keys, operational storage/backup policies,
source service agreements, legal jurisdiction, financial record retention, and external correction
authority must be supplied and assessed before a real deployment. They are deliberately not fabricated
credentials or compliance findings. This documentation exercise can validate the design against fixtures;
it cannot certify these authorities or their availability.
