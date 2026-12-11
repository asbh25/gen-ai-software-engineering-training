# Homework 3 — Shared Monthly Card Spending Limit

## Student and Task Summary

**Student:** Andrii Suboch
**Assignment:** Specification-Driven Design
**Date:** 2026-12-11

This documentation package specifies a shared monthly USD spending limit across a new cardholder's
personal debit cards. It covers principal reservation/settlement/refunds, owner configuration and
budget visibility, and assigned read-only internal oversight. It was developed through explicitly
requested constitution, specification, planning, task-generation and consistency-analysis stages,
then consolidated into the submission files. No application was implemented.

## Submission Files

| Required deliverable | File | Content |
| --- | --- | --- |
| Layered specification | [specification.md](specification.md) | High-level outcome, five observable objectives, 37 FR, 40 acceptance scenarios, six NFR, five success criteria, guardrails, context and all 64 future tasks. |
| Agent guidelines | [agents.md](agents.md) | Decision ownership, proposed stack/conventions, domain/security rules, edge cases and verification/evidence expectations. |
| Editor/AI rules | [.github/copilot-instructions.md](.github/copilot-instructions.md) | Project naming, architecture, verification and FinTech-sensitive defaults linked to the specification and contracts. |
| Explanation and rationale | [README.md](README.md) | Student/task summary, design rationale, practice mapping and submission limits. |

The source [working artifacts](specs/001-card-spending-limits/plan.md),
[constitution](.specify/memory/constitution.md), [assignment](TASKS.md) and
[structural example](specification-TEMPLATE-example.md) are retained. The example's implementation
prompt is not authorization to build an application.

## Rationale

### Scope and Layering

The feature is small enough to reason about while exposing meaningful financial edge cases.
One shared budget prevents changing cards from multiplying allowance. USD-only personal debit
scope avoids adding unapproved conversion, credit or joint-ownership policies. Controlled
pre-authorization flows make the hard cap explicit; changed final principal is an exception rather
than an invented correction algorithm. Internal oversight supplies the second required stakeholder
without granting unapproved financial write authority.

The specification layers outcome → MO objectives → FR/NFR → acceptance scenarios → technical
guardrails → context → small tasks with Done when criteria. Stable identifiers let an engineer,
reviewer or AI agent explain why each task exists. All 64 tasks are included in specification.md
so the graded artifact contains the decomposition itself. Working artifacts retain canonical field
constraints and detailed contracts; the root submission and affected source sections must remain
synchronized when authorized changes occur.

The task list separates shared prerequisites and four user stories. US1 can demonstrate the core
budget with synthetic defaults; the complete scope still includes all four stories. US3 domain/API
checks can seed revisions, while its actual browser form explicitly depends on US2's query T038.
This captures a real dependency without making it wait for the US2 page.

### Performance and Verification Depth

The student approved assumed targets of 100 concurrent active users, p95 evaluation <=1 second,
p95 budget read <=2 seconds and monthly availability >=99.9%. The decision target supports responsive
spending feedback; the read target supports timely owner feedback. The availability number makes
reliability reviewable as an educational objective; it is not a measured bank SLO or certification.

The proposed 30-minute workload fixes 80 evaluation and 20 read users at one request/second each,
two cards per user and 1,000,000 reference operations. These are engineering reproducibility
assumptions. It covers contention and latency, not a calendar month of uptime. A separate observation
contract defines scheduled checks, both-flow aggregation, missing evidence and sampling limitations.

Verification depth follows consequence: exact-money boundaries need arithmetic checks; shared-budget
concurrency needs separate real PostgreSQL sessions; uncertain commits need identity-based replay;
read-only oversight needs a revoked-permission matrix; 90-day audit expiry needs old financial facts
and restore checks. Mock-only tests or a race detector cannot prove database invariants. Planned
checks, document validation and future measured behavior are explicitly distinguished.

### Technical and Data Choices

The proposed Go/PostgreSQL modular service provides one inspectable transactional owner; React
serves the minimal browser views. Version baselines are planning assumptions and need compatibility/
security rechecking before any future implementation. There is no claim that dependencies are
installed. [Research](specs/001-card-spending-limits/research.md) records alternatives and supporting
references for these choices.

Integer cents and decimal-string interfaces preserve exact money. A permanent cardholder root
serializes current and historical effects, not merely one card or current month. Required audit
shares financial commits, while expiring detailed audit remains separate from long-lived correctness
identities. This reduces duplicate-effect and retention hazards without inventing legal obligations.

## Industry Practices and Where They Appear

The table maps practices adopted in this educational design; it does not claim regulatory approval.

| Practice | Where in the submission | Detailed working evidence |
| --- | --- | --- |
| Requirements traceability and reviewable decomposition | [Mid-Level Objectives](specification.md#mid-level-objectives), [Low-Level Tasks](specification.md#low-level-tasks); MO/FR/AC/T links and Done when criteria. | [tasks.md](specs/001-card-spending-limits/tasks.md) |
| Exact monetary representation and explicit validation | [Implementation Notes](specification.md#implementation-notes), FR-021–024 and AC-MONEY/VALID. | [data-model.md](specs/001-card-spending-limits/data-model.md#representation-and-invariants) |
| Atomic financial effects and concurrency control | Implementation Notes: Money, Identity and Atomicity; FR-019/020; T012, T021, T029. | [serialization protocol](specs/001-card-spending-limits/data-model.md#serialization-and-mutation-protocol) |
| Idempotency and uncertain-result recovery | Implementation Notes; AC-RES/REF; T009, T026, T032. | [banking contract](specs/001-card-spending-limits/contracts/banking-events.md) |
| Explicit period ownership and immutable history | FR-005/006/018/034; AC-TZ/PERIOD; T015, T023. | [period/configuration state](specs/001-card-spending-limits/data-model.md#period-and-configuration-state) |
| Optimistic configuration edits with a defined revision source | Periods and Configuration Revisions; T038, T043, T046–048. | [owner interface](specs/001-card-spending-limits/contracts/budget-interface.md#owner-commands-and-queries) |
| Least privilege and authorization on every replay/page | Stakeholders and Access Boundaries; FR-001/029; T013, T050, T060. | [dependency guarantees](specs/001-card-spending-limits/contracts/dependencies.md#freshness-and-commit-guarantee) |
| Synthetic examples, data minimization and protected audit | FR-003/004; Security, Data and Audit Boundaries; T003, T010, T060. | [agents.md](agents.md#security-privacy-and-compliance) |
| Separate audit retention from financial correctness | FR-037; T016, T061; Assumptions and Deployment Gates. | [retention decision](specs/001-card-spending-limits/research.md#td-006--retention-and-evidence) |
| Measurable SLOs with honest evidence boundaries | [Verification and Evidence](specification.md#verification-and-evidence); NFR-001–003; T056–058, T062–064. | [SLI contract](specs/001-card-spending-limits/contracts/service-level-indicators.md) |
| Failure-mode and recovery verification | [Edge Cases and Failure Modes](specification.md#edge-cases-and-failure-modes), Error and Exception Semantics and acceptance scenarios. | [quickstart](specs/001-card-spending-limits/quickstart.md) |
| Explicit compliance applicability and deployment gates | [Assumptions and Deployment Gates](specification.md#assumptions-and-deployment-gates). | [external dependencies](specs/001-card-spending-limits/contracts/dependencies.md#environment-and-release-gates) |

## Review Status and Limitations

The latest working-artifact analysis reported no outstanding findings after revision delivery and
monthly observation were clarified. Submission assembly additionally checks required files, links,
identifier/field coverage, task-copy consistency and document formatting. These are document properties.
All 64 implementation tasks remain unchecked; no application, database, browser, load, recovery or
monthly availability tests have been executed for this feature.

No unresolved educational business decision is hidden by the package. Real provider contracts,
jurisdiction/legal applicability, financial-source/monitoring disposition, backup physical disposal,
dependency compatibility and actual runtime results remain deployment qualifications. Detailed
audit's 90-day policy is educational, not a proven statutory obligation.

For submission, retain these four deliverables together with their linked working artifacts.
Repository delivery may use a reviewed commit and pull request. Deployment and submission to an
external course system are separate actions.
