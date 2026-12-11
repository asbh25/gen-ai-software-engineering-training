# Budget and Oversight Interface Contract

**Status**: Written hypothetical contract, not a working API. References:
[data model](../data-model.md), [banking events](banking-events.md), [dependencies](dependencies.md).
Routes below are design identifiers only; no handlers or schemas were implemented.

## Common Rules

- Same-origin browser session from a trusted identity integration; server verifies identity and role.
  Secure, HttpOnly session cookies and CSRF protection for writes are proposed security choices.
- TLS in any deployed environment. No client-provided owner, reviewer assignment, approval clock,
  period, reserved amount, available amount, or ownership assertion is authoritative.
- Opaque IDs; monetary values are USD decimal strings, not JSON floating-point numbers.
  Exact parsing accepts whole-valued configuration such as "1000" or "1000.00", rejecting "1000.50".
  Text grouping separators, exponents, NaN/infinity, sign tricks, and excess nonzero sub-cent
  values are not accepted. Presentation formatting is separate from canonical wire values.
- Reauthorize every request and every replay/result lookup. Do not expose protected prior results
  after revocation. Subject comes from the authenticated context, never an arbitrary owner ID.

## Owner Commands and Queries

| Method / design path | Input | Success shape / effect | Evidence |
| --- | --- | --- | --- |
| GET /budget | Authenticated owner | Exactly configured_limit and available_allowance as USD objects with currency and decimal amount; mandatory Budget-Configuration-Revision response header. No consumed/reserved/scheduled/history/zone fields. | FR-036; AC-VIEW-001 |
| PUT /budget/limit | request_id, expected_revision, amount (USD whole-dollar string) | Receipt: request_id, accepted_amount, effect IMMEDIATE or NEXT_PERIOD, effective_at, revision, prior_schedule_cleared. This is setting feedback, not an additional budget panel. | FR-015/022/023/027; AC-CHANGE-001/002 |
| GET /budget/commands/{request_id} | Same authorized owner | Historical command receipt or pending/unknown status; not a fresh budget snapshot. | Commit-uncertainty verification. |

GET /budget may perform internal lazy rollover, but the consumer sees one coherent two-value
snapshot. Every successful response MUST include Budget-Configuration-Revision and
Cache-Control: no-store. The revision is the base-10 string representation of
CardholderControl.revision, read in the same transaction as both monetary values after any rollover.
It is metadata, not a third budget value. This configuration revision is NOT an ETag or a cache
validator for the complete budget representation: spending can change available allowance without
changing configuration. This design does not emit an ETag or a 304 response for this query.

The settings client MUST obtain this revision through authenticated GET /budget when opening the
form and after a revision conflict. It copies the header string unchanged into expected_revision;
missing/malformed metadata prevents submission rather than guessing a revision. A missing/malformed
expected_revision is INVALID_REQUEST. A stale revision returns REVISION_CONFLICT without applying the requested settings change.
Any independently due rollover is evaluated first and is not undone by that rejected edit.
Refresh does not automatically submit the previous intent: a new deliberate submission uses a new
request_id. A transport retry or uncertain-result lookup retains the original request_id and payload.
Historical command receipts do not substitute for a fresh configuration revision.

US3 domain/API tests can use seeded current revisions independently. The actual settings browser
flow depends on the US2 GET /budget query, including its authentication and revision metadata;
it does not depend on rendering the US2 BudgetView page. No new revision-only endpoint is introduced.

There is no deactivate/delete/unlimited command. The UI must not present a freeze-card feature
under the zero-limit concept. Budget-error states do not fabricate a zero available amount.

## Assigned Internal Oversight

| Query | Contract |
| --- | --- |
| GET /review/cardholders/{opaque_id}/budget | Reviewer role plus current assignment required; read-only budget values. |
| GET /review/cardholders/{opaque_id}/audit | Same role/assignment check on every page. Return only unexpired allowlisted audit details; fixed ordering by recorded_at then event ID. |

Audit pagination uses an opaque cursor scoped to the reviewer and cardholder; assumed page size
50, maximum 100. Pagination does not bypass expiry or revoked assignments. No ordinary export route
is supplied in this version. Assignment administration is owned by the external identity authority.
No reviewer settings write, counter edit, reconciliation override, or impersonation endpoint exists.

Review access creates audit evidence before protected results are released. If required access/audit
checks cannot be completed, return unavailable rather than leak data or report an empty history.
An actual empty retained window returns an empty page, not a fabricated error.

## Outcome Envelope

| Outcome | Proposed HTTP status | Financial / user-visible meaning |
| --- | --- | --- |
| OK / ACCEPTED | 200 | Read snapshot or committed receipt; this is not a promise that an external payment completed. |
| INVALID_AMOUNT / INVALID_REQUEST | 400 | Explain invalid setting/input without changing effective or scheduled state. |
| UNAUTHENTICATED | 401 | No protected result disclosed. |
| FORBIDDEN | 403 | Owner/assignment/role denied; no protected budget data in the error. |
| REVISION_CONFLICT / IDENTITY_CONFLICT | 409 | No new effect. Same identity with changed payload is never a second command. |
| UNAVAILABLE | 503 | Reliable evaluation/permission/commit outcome not presently available; keep same request identity when reconciling. |
| NOT_FOUND | 404 | Only after authorization/scoping; must not enumerate another owner's commands. |

Business limit rejection occurs on the internal banking interface, not an owner-initiated payment
route here. Rejected settings preserve any valid existing schedule. Client messages show accepted
amount/effective timing without adding excluded standing budget panels.

## Idempotency

request_id is scoped by trusted issuer, actor, command kind, and target. Canonical fingerprint includes
monetary/configuration fields and expected revision. The same committed request returns the same
receipt without a second change, after current authorization. A retryable failure before any decision
committed may be evaluated again with that identity. A permanent committed business rejection is
replayed; a genuinely new attempt uses a new request_id.

Stable financial identities are independent of audit retention. This interface does not introduce
90-day replay-key expiry or automatic permission caching.
