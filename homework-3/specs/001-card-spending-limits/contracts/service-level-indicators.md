# Service-Level Indicators and Evidence Contract

**Status**: Proposed educational measurement design; no monitor or measured availability exists.
**Basis**: [spec.md](../spec.md), NFR-001/002/003 and SC-004; [TD-009](../research.md#td-009--monthly-availability-observation-protocol).
The approved monthly target remains >=99.9%. The protocol below makes measurement assumptions
explicit; it does not redefine financial approval periods or establish production compliance.

## Metric Boundary

| Flow | Successful observation | Deadline |
| --- | --- | --- |
| Internal allowance evaluation | Correct authoritative outcome for a valid eligible synthetic request, with required durable receipt/accounting/audit effects. An expected business limit denial is functioning service. | <=1 second |
| Authenticated owner GET /budget | Correct coherent two-value snapshot and mandatory Budget-Configuration-Revision metadata for the synthetic owner. | <=2 seconds |

These two flows correspond to the existing latency targets. Settings, reviewer access, lifecycle,
security and retention still require their own correctness checks; this protocol does not invent
latency targets for them. Reports MUST identify this limited measurement boundary, environment
and observation point rather than imply coverage of every banking function or user location.

The independent observer times each attempt from sending the request to receiving and validating
the complete response, including deployed network/authentication/authority/database dependencies.
This is a conservative end-to-end observation budget. Record service-ingress-to-outcome timings
separately for the specification's request-processing latency percentiles; do not silently substitute
one latency distribution for the other. No special fast path or authorization/DB bypass is allowed.

## Window and Schedule

- Reporting window: UTC calendar month [month_start, next_month_start), independent of each
  cardholder's profile-zone financial period.
- Divide it into fixed 60-second slots, with one scheduled attempt per flow at each slot start.
  Start both at the same scheduled time without making one conditional on the other's success.
- A future independent scheduler/collector outside the service continues checks during zero user
  traffic. A month contains days_in_month * 1,440 expected slots. Maintenance is not excluded.
- Correlate collector and service clocks; record UTC schedule plus monotonic attempt duration.
  Missing, delayed beyond its slot, duplicated or malformed observations must be detectable.

## Classification and Aggregation

For each flow in each slot retain one primary observation: GOOD, BAD or UNKNOWN.

- GOOD requires the expected authoritative outcome within that flow's deadline. Expected business
  denial is GOOD; an unexpected approval/denial, incorrect body/metadata, 503, deadline breach,
  connection error or trusted identity/authority integration failure is BAD.
- A missing attempt/result, invalid collector data or invalid/unauthorized synthetic fixture is
  UNKNOWN. Caller-invalid tests cannot establish positive availability. Report their cause separately.
- Retries and recovery checks are additional evidence; they never replace the primary failed or
  missing observation. Approval-result recovery still uses the original identity.
- The combined slot is GOOD only when both primary flow observations are GOOD. It is BAD when
  either is BAD, otherwise UNKNOWN. Preserve each flow's classification as well.
- Monthly sampled availability = combined GOOD slots / all expected slots. Also publish each
  flow's GOOD/expected ratio, BAD/UNKNOWN counts, and unknown fraction. Never average the two flow
  percentages or pool request counts to let healthy reads hide failed evaluation.
- UNKNOWN remains in the denominator and is non-good for this conservative sampled estimate.
  Collector failure does not justify removing an interval or declaring service health.

Persist the expected schedule independently of received results so process/service downtime cannot
shrink the denominator. Reconcile duplicate observations by stable slot/flow identity; conflicting
collector records are UNKNOWN pending investigation, not arbitrarily selected successes.

## Safe Synthetic Evaluation Fixture

This is a future controlled educational environment, with dedicated synthetic owner/card/authority
and coordinator fixtures. Never debit real external funds or mutate live-user accounts. These
identities use the normal financial checks; no production bypass flag is introduced.

Use a UTC-profile owner with the normal USD 1,000 default, two supported cards and no unrelated
activity or settings changes. Submit one USD 0.01 eligible evaluation per minute with a stable
issuer/request/operation identity derived from the scheduled slot. A 31-day month reserves at most
USD 446.40; normal monthly rollover keeps periods separate. Do not clear or expire reservations
just to make a probe pass. If the synthetic coordinator definitively settles/cancels, apply the
normal lifecycle contract, never fabricate finality.

The observer's durable identity ledger and expected budget must account for committed, denied and
uncertain approvals. A lost response is BAD for that slot even if later reconciliation recovers an
approval. Reconcile it before asserting later budget correctness; unresolved expected state makes
the later correctness observation UNKNOWN. Never create a replacement approval under a new identity
to hide an uncertain commit. Correlate simultaneous reads to a valid committed state, not a guessed
ordering between the two probes. Run expected-denial fixtures separately to verify their classifier.

## Evidence and Limits

Required evidence: complete expected schedule, per-flow observations and outcome/latency counts,
fixture/environment/clock revisions, collector health, missing/conflicting samples, known incidents,
recovery records and aggregation output. Use synthetic identifiers and allowlisted diagnostics;
do not retain sensitive request bodies or credentials. Observation and service-log retention need
an explicit operational disposition policy before deployment; this document does not extend the
90-day detailed-audit policy to every metric or log.

A complete calendar-month report compares the conservative sampled result with >=99.9% and labels
coverage explicitly. Missing evidence prevents an unqualified readiness pass, even when the numeric
sampled ratio exceeds the target. A one-minute sampling result is not proof of uninterrupted uptime:
short failures can occur between probes. Known inter-probe incidents must be reported and reconciled
with request/incident evidence; they cannot be silently counted as healthy time or double-counted
as independent extra downtime. Report observed incident intervals separately. The continuous-time
monthly objective remains unverified when the available evidence cannot establish it.

The 30-minute 100-user load test checks latency and accounting under its stated load. It cannot
establish full-month availability, monitoring completeness or real dependency guarantees.

## Future Validation Expectations

Deterministic collector/aggregation tests must cover a 28/29/30/31-day UTC month; no user traffic;
both flows healthy; evaluation-only and read-only failure; expected denial; slow/incorrect response;
missing/late/conflicting samples; monitor outage; recovery retries; uncertain approval reconciliation;
and a known incident between probes. Verify an unchanged denominator and conservative combined
result. These are planned checks, not executable tests created or run in this homework.
