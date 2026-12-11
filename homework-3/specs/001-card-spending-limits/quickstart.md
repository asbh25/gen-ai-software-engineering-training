# Quickstart and Validation Guide

**Current status**: Documentation only. No backend, frontend, database schema, migration CLI, or
application test suite exists. Only the document check below can be run in the current repository.
Future commands are a proposed validation contract, not executed evidence.

## Validate Today's Documents

From the homework-3 directory:

```sh
python3 - <<'PY'
from pathlib import Path
import re
root = Path("specs/001-card-spending-limits")
required = ["spec.md", "plan.md", "research.md", "data-model.md", "quickstart.md",
            "contracts/budget-interface.md", "contracts/banking-events.md",
            "contracts/dependencies.md", "contracts/service-level-indicators.md"]
for name in required:
    text = (root / name).read_text()
    assert text.strip() and text.endswith("\n"), name
    assert ("[" + "NEEDS CLARIFICATION:") not in text, name
spec = (root / "spec.md").read_text()
requirements = set(re.findall(r"^\| (FR-\d+) \|", spec, re.M))
scenario_rows = "\n".join(re.findall(r"^\| AC-.*$", spec, re.M))
assert len(requirements) == 37
assert requirements <= set(re.findall(r"FR-\d+", scenario_rows))
print("Document presence and product traceability checks passed; no application tests ran.")
PY
```

This check verifies document presence and references, not correctness of the proposed software.

## Future Prerequisites — Not Available Yet

- A separately authorized implementation producing the hypothetical tree in [plan.md](plan.md).
- Go 1.27.5, a patched PostgreSQL 18.x instance, React 19.3 client with locked dependencies.
- Disposable local database only; a locally supplied LIMITS_DATABASE_URL must never reference production.
- Synthetic owner A and owner B; two eligible cards for A on different accounts; assigned reviewer R1
  and unassigned R2; fake coordinator with stable IDs and trusted authority revisions.
- Fixed tzdata/controllable test clock; synchronization barriers for concurrency and midnight cases.
- Future CLI modes: migrate applies disposable schema; seed-fixtures loads deterministic synthetic
  data; serve starts local service. These are proposed cmd/limits responsibilities, not existing commands.
- Never paste real card data, credentials, or bank-source payloads into these fixtures.

## Future Setup and Test Commands

Run only AFTER the corresponding application and harness have been implemented and approved for use.
These commands are NOT runnable against today's documentation-only tree.

```sh
cd backend
go run ./cmd/limits migrate
go run ./cmd/limits seed-fixtures
go test ./internal/...
go test -race ./internal/...
go test ./tests/contract/...
go test ./tests/integration/...
go test ./tests/acceptance/...
```

The future CLI/test harness reads a separately configured local LIMITS_DATABASE_URL and must refuse
non-disposable environments in fixture mode. Migration/fixture code is not supplied here.
Integration tests must use PostgreSQL, not a substitute in-memory store. Expected outcome: all
listed financial/access assertions pass and the fixture DB reconciles counters against operation
and refund records. A Go race run alone does not prove database transaction correctness.

A future local demonstration starts with:

```sh
go run ./cmd/limits serve
```

The future frontend build/start instructions belong to its generated package tooling and must be
documented when it exists; no npm installation or build is claimed now. Until then manual end-to-end
steps below remain a validation specification.

## Future End-to-End Scenarios

| Group | Fixture / action | Expected result / spec references |
| --- | --- | --- |
| Initial/read | Enroll new owner A on day 20 with valid profile zone; open budget. | Effective USD 1,000 and available USD 1,000 only; no proration; AC-INIT-001/VIEW-001. |
| Settings | Schedule 800 from current 1,000, then accept 1,200; repeat active amount with a pending decrease. | Immediate/scheduled semantics and cancellation follow AC-LIMIT/CHANGE. Invalid/fractional values preserve both active/scheduled state. |
| Settings revision | Open settings via authenticated GET /budget; advance a scheduled-change boundary or accept a competing edit; submit the stale revision. | Mandatory Budget-Configuration-Revision matches the snapshot; stale edit does not apply the requested change or undo independently due rollover. Refresh requires a new deliberate command, while uncertain transport replay keeps the original identity. |
| Cross-card | Approve 600 on A1 then transfer 300 on A2 to another owner. | Shared available 100; no per-card reset; AC-SHARED-001. |
| Exclusions | Withdraw cash, pay fee, transfer to verified own account; repeat with unknown destination ownership. | Principal/fees excluded as agreed; unknown recipient transfer counts; unknown source attribution is unavailable. |
| Equality/overage | Remaining 300; request 300, reset fixture, request 500. | First can reserve exactly; second rejected without reservation; AC-ENFORCE-001/002. |
| Concurrent approvals | Separate DB sessions request 300 and 400 against shared remaining 500, synchronized before lock. | Never both approved; aggregate counters reconcile; AC-ENFORCE-003. |
| Lock wait at midnight | Request starts before boundary but acquires root after it. | Approval belongs to post-lock decision period, not transaction-start time. |
| Lifecycle | Same-principal settle, duplicate settle, cancellation, duplicate cancellation, unknown/timeout. | Exactly one effect; no release on elapsed time; AC-RES. |
| Month boundary | Approve January 31, debit February 2; or retain January unknown reservation into February. | Original period keeps consumption/reservation; February allowance unaffected; AC-PERIOD. |
| Zone transition | Update profile zone; race settings/approval at boundary using frozen clock. | No active-period reassignment, no gap/overlap, single boundary ownership; AC-TZ/ZONE. Nonunique local boundary fails closed. |
| Refund | Refund 0.35 of a 2.35 settled purchase; repeat same refund; refund original-period operation in later month. | Exact cents and original-period adjustment only; AC-MONEY/REF. |
| Long-lived correctness | Reservation/refund/duplicate financial event older than 90 days after its audit detail expires. | Financial identities and effects remain correct; no timeout release, double consumption, or broken links. |
| Uncertainty | Lose response after commit; retry same request. Then reuse its identity with different amount. | Committed outcome recovered without another reservation; conflicting payload rejected as conflict. |
| Exceptions | Changed final principal; refund before known settlement; contradictory terminal event. | Preserve exception, no guessed adjustment; new approvals fail closed if allowance unreliable; AC-EXCEPTION. |
| Access/replay | R1 reads assigned user; revoke assignment; replay old request/cursor; R2 reads unassigned user. | Every current authorization check denies revoked/unassigned access; no cached success bypass. |
| Audit/restore | At exact 90-day cutoff inspect ordinary review, queues/copies, then restored disposable backup before exposure. | Expired audit detail inaccessible/purged under retention procedure; counters and financial identity remain intact; AC-AUDIT. |
| Minimal display | Open owner view after fractional spending and a scheduled change. | Only effective limit and available monetary values; setting receipt explains timing, but no extra permanent panels. |

Do not manipulate a production clock or expose test-only time controls through public routes.

## Future Load and Availability Evidence

Use TD-007's reproducible 30-minute 100-active-user profile, including two cards per user and seeded
1,000,000 operations. Evaluate both broadly distributed ownership and hot-owner contention. Record
request rate, successful/denied/unavailable outcomes, p50/p95/p99, lock-wait time, connection pool
saturation, and reconciliation/duplicate errors. Never exclude slow/unavailable calls to improve
percentiles; report incorrect outcomes as failures.

Proposed future harness invocation:

```sh
go test ./tests/load/... -run TestAssumedHundredUserProfile -count=1 -timeout 40m
```

Expected targets: p95 limit decision ≤1 s and budget read ≤2 s. Monthly availability ≥99.9% requires
calendar-month operational evidence; the load run cannot establish it. The canonical proposed
observation protocol is [service-level-indicators.md](contracts/service-level-indicators.md).

For a future validation of the monitoring design:

1. Establish the protocol's safe synthetic owner/coordinator and independent collector. No external
   funds move. Both normal evaluation and owner-read paths are exercised every 60 seconds even
   without user traffic; no bypass or fabricated reservation expiry is allowed.
2. Test deterministic month schedules, expected denials, one-flow failures, missing/conflicting
   observations, uncertain commits, late results and recovery retries. Record expected classifications
   and denominator; retries must not replace failed primary observations.
3. Collect the complete UTC calendar month; publish per-flow and combined results, unknown evidence,
   monitoring coverage and known inter-probe incidents. An incomplete window is provisional.
4. Compare the conservative sampled estimate with the unchanged target, explicitly retaining the
   protocol's sampling limitation. No unqualified continuous-time availability or readiness claim
   follows from sparse/unknown observations or the short load test.

The requested tasks refresh now defines future monitor files and its run/report CLI in T057/T058.
After a separately authorized implementation, the proposed commands from backend/ are
`go run ./cmd/limits-monitor run` and `go run ./cmd/limits-monitor report --month YYYY-MM`.
They are NOT runnable in today's documentation-only repository. Required safe configuration and
observation storage/recovery instructions belong to the future backend/docs/monitoring-guide.md;
T063 will reconcile actual commands and evidence. These are plans, not test results.

## Evidence to Retain From a Future Run

Toolchain/dependency versions, fixture/clock/tzdata revisions, environment capacity, command/test
results, latency histograms, invariant reconciliation report, permission matrix results, audit
cutoff/restore evidence, and all failures. Use synthetic identifiers and allowlisted diagnostics.
Link reports to MO-001–005 and SC-001–005; never label planned tests as passed tests.
