# Tasks: Shared Monthly Card Spending Limit

**Input**: [spec.md](spec.md), [plan.md](plan.md), [research.md](research.md),
[data-model.md](data-model.md), [budget contract](contracts/budget-interface.md),
[SLI contract](contracts/service-level-indicators.md), and [quickstart.md](quickstart.md).
**Template**: Resolved tasks-template from Spec Kit setup; project-relative paths below are hypothetical.
**Status**: Refreshed against TD-008/009 and the plan I1/U1 handoff; all implementation tasks remain pending.
**Authorization**: This homework session creates documents only. Do not execute these tasks, create
the referenced code/schema/UI/tests, install packages, deploy, or enter another Spec Kit stage.

**Tests**: The feature specification and constitution explicitly require documented verification
categories and acceptance coverage. Test tasks below describe future work; no TDD process was
separately imposed by the student. For story test tasks, define meaningful scenario tests before
the associated implementation; establish expected behavioral failure after prerequisites exist.
Do not report compile/setup failures as proof that a financial rule was tested.

**Organization**: US1 and US2 are P1, US3 P2, US4 P3, matching the proposed ordering in spec.md.
These are documentation/implementation slices, not an approved release schedule. All four are
required for the full feature; MVP is only a synthetic demonstration subset.

## Format and Path Conventions

Each task uses `- [ ] Tnnn [P?] [USn?] action with exact file paths`.
Story labels appear only in story phases. `[P]` means different-file work can run concurrently
within its named parallel set, once ALL listed prerequisites are complete. It never means ignore
a dependency or run every marked task at once.

Paths start at homework-3/. CREATE/UPDATE targets are future artifacts, not existing implementation
claims. Each task's body is part of its description: dependencies, objective/requirement trace,
canonical constrained-field citations where applicable, and checkable completion criteria.
FR/MO/SC/NFR/AC references resolve to [spec.md](spec.md); TD references to [research.md](research.md).
Canonical field links resolve to [data-model.md](data-model.md#canonical-field-references); the
entity table, representation rules, and state sections define their constraints. Tasks cite those
constraints instead of copying them or narrowing financial rules.

## Beginning and Ending Context

**Before future execution**: the design documents exist; a separately authorized implementer must
establish the pinned disposable environment and synthetic sources from the plan. No live provider,
credentials, application, schema, or successful runtime evidence is assumed.

**After future execution**: the plan's hypothetical source tree, verified fixtures, transaction and
access flows, and measured evidence exist. No deployment or legal-compliance finding follows merely
from completing a checkbox. Production prerequisites remain in the plan and dependency contract.

**Current homework result**: synchronized task documentation, subsequently integrated into the
requested root [submission specification](../../specification.md). All implementation tasks remain pending.

## Phase 1: Setup (Shared Infrastructure)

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

## Phase 2: Foundational (Blocking Prerequisites)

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

  **Canonical fields implemented**: [CardholderControl.cardholder_id](data-model.md#cardholdercontrol), [CardholderControl.configured_cents](data-model.md#cardholdercontrol), [CardholderControl.scheduled_cents](data-model.md#cardholdercontrol), [CardholderControl.scheduled_period_label](data-model.md#cardholdercontrol), [CardholderControl.active_period_id](data-model.md#cardholdercontrol), [CardholderControl.revision](data-model.md#cardholdercontrol), [CardholderControl.reliability_state](data-model.md#cardholdercontrol), [CardholderControl.reliability_reason_ref](data-model.md#cardholdercontrol). Constraints resolve to the named entity definition and its referenced invariant/state sections.

  **Done when**: Canonical control constraints are enforced; unique initialization cannot create a second budget; active-period FK is completed by the period migration, not referenced before its table exists.

- [ ] T008 Create Period persistence, adjacency integrity and control-to-period linkage in `backend/migrations/002_period.sql`, `backend/internal/postgres/period.go`.

  **Depends on**: T007. **Trace**: MO-001, MO-003; FR-005, FR-006, FR-017, FR-018, FR-034.

  **Canonical fields implemented**: [Period.id](data-model.md#period), [Period.cardholder_id](data-model.md#period), [Period.calendar_label](data-model.md#period), [Period.zone_id](data-model.md#period), [Period.tzdata_version](data-model.md#period), [Period.starts_at](data-model.md#period), [Period.ends_at](data-model.md#period), [Period.limit_cents](data-model.md#period), [Period.net_debited_cents](data-model.md#period), [Period.reserved_cents](data-model.md#period), [Period.status](data-model.md#period). Constraints resolve to the named entity definition and its referenced invariant/state sections.

  **Done when**: Canonical period constraints and same-owner relationships hold; transactional initialization can commit its control/period pair; no overlapping or duplicate target month can persist.

- [ ] T009 [P] Create durable CommandReceipt storage and scoped replay/fingerprint comparisons in `backend/migrations/003_command_receipt.sql`, `backend/internal/postgres/command_receipt.go`.

  **Depends on**: T008. **Trace**: MO-001, MO-002, MO-004; FR-001, FR-015, FR-026, FR-027.

  **Canonical fields implemented**: [CommandReceipt.issuer](data-model.md#commandreceipt), [CommandReceipt.request_id](data-model.md#commandreceipt), [CommandReceipt.actor_scope](data-model.md#commandreceipt), [CommandReceipt.command_kind](data-model.md#commandreceipt), [CommandReceipt.target_ref](data-model.md#commandreceipt), [CommandReceipt.fingerprint](data-model.md#commandreceipt), [CommandReceipt.outcome](data-model.md#commandreceipt), [CommandReceipt.receipt_fields](data-model.md#commandreceipt), [CommandReceipt.financial_ref](data-model.md#commandreceipt), [CommandReceipt.decided_at](data-model.md#commandreceipt). Constraints resolve to the named entity definition and its referenced invariant/state sections.

  **Parallel set**: F1; prerequisites must be complete before launch.

  **Done when**: Identical committed command replays one result, conflicting fingerprint is a conflict, and pre-commit unavailable is not stored as permanent business rejection.

- [ ] T010 [P] Create the AuditEvent store and allowlisted transaction-bound evidence writer in `backend/migrations/004_audit.sql`, `backend/internal/audit/writer.go`.

  **Depends on**: T008. **Trace**: MO-005; FR-003, FR-004, FR-037; AC-AUDIT-002.

  **Canonical fields implemented**: [AuditEvent.id](data-model.md#auditevent), [AuditEvent.recorded_at](data-model.md#auditevent), [AuditEvent.expires_at](data-model.md#auditevent), [AuditEvent.actor_ref](data-model.md#auditevent), [AuditEvent.cardholder_ref](data-model.md#auditevent), [AuditEvent.action](data-model.md#auditevent), [AuditEvent.outcome](data-model.md#auditevent), [AuditEvent.before_after_allowlist](data-model.md#auditevent), [AuditEvent.correlation_ref](data-model.md#auditevent). Constraints resolve to the named entity definition and its referenced invariant/state sections.

  **Parallel set**: F1; prerequisites must be complete before launch.

  **Done when**: Required evidence shares the financial transaction; prohibited headers/secrets/raw payloads are excluded; required write failure rolls the mutation back.

- [ ] T011 [P] Implement versioned eligibility and authority-evidence adapters with local revision fencing in `backend/migrations/005_authority.sql`, `backend/internal/authority/evidence.go`, `backend/internal/postgres/authority.go`.

  **Depends on**: T008, T006. **Trace**: MO-001, MO-003, MO-004; FR-001, FR-008, FR-009, FR-026, FR-029, FR-030, FR-031, FR-033.

  **Canonical fields implemented**: [CardEligibility.issuer](data-model.md#cardeligibility), [CardEligibility.card_id](data-model.md#cardeligibility), [CardEligibility.cardholder_id](data-model.md#cardeligibility), [CardEligibility.account_ref](data-model.md#cardeligibility), [CardEligibility.is_personal](data-model.md#cardeligibility), [CardEligibility.is_debit](data-model.md#cardeligibility), [CardEligibility.currency](data-model.md#cardeligibility), [CardEligibility.physical_or_virtual](data-model.md#cardeligibility), [CardEligibility.source_revision](data-model.md#cardeligibility), [AuthorityEvidence.subject](data-model.md#authorityevidence), [AuthorityEvidence.profile_zone](data-model.md#authorityevidence), [AuthorityEvidence.assignment_state](data-model.md#authorityevidence), [AuthorityEvidence.revocation_state](data-model.md#authorityevidence), [AuthorityEvidence.source_revision](data-model.md#authorityevidence), [AuthorityEvidence.valid_at_commit](data-model.md#authorityevidence). Constraints resolve to the named entity definition and its referenced invariant/state sections.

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

## Phase 3: User Story 1 — Spend Within a Shared Budget (P1, MVP)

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

  **Canonical fields implemented**: [Operation.issuer](data-model.md#operation), [Operation.operation_id](data-model.md#operation), [Operation.cardholder_id](data-model.md#operation), [Operation.source_card_ref](data-model.md#operation), [Operation.period_id](data-model.md#operation), [Operation.approved_at](data-model.md#operation), [Operation.principal_cents](data-model.md#operation), [Operation.currency](data-model.md#operation), [Operation.lifecycle_state](data-model.md#operation), [Operation.refunded_cents](data-model.md#operation), [Operation.reconciliation_state](data-model.md#operation), [Operation.fingerprint](data-model.md#operation). Constraints resolve to the named entity definition and its referenced invariant/state sections.

  **Done when**: Canonical operation constraints and original owner/period/time immutability are enforced; each financial operation has at most one approved principal.

- [ ] T025 [US1] Create Refund persistence and linked cumulative-refund checks in `backend/migrations/007_refund.sql`, `backend/internal/postgres/refund.go`.

  **Depends on**: T024. **Trace**: MO-001, MO-003; FR-013, FR-014, FR-018, FR-024.

  **Canonical fields implemented**: [Refund.issuer](data-model.md#refund), [Refund.refund_id](data-model.md#refund), [Refund.operation_id](data-model.md#refund), [Refund.principal_cents](data-model.md#refund), [Refund.credited_at](data-model.md#refund), [Refund.payload_fingerprint](data-model.md#refund). Constraints resolve to the named entity definition and its referenced invariant/state sections.

  **Done when**: Canonical refund constraints resolve the original namespaced operation; concurrent/duplicate credits cannot exceed settled principal or update another period.

- [ ] T026 [US1] Create EventReceipt persistence and semantic-versus-delivery deduplication in `backend/migrations/008_event_receipt.sql`, `backend/internal/postgres/event_receipt.go`.

  **Depends on**: T025. **Trace**: MO-001, MO-003; FR-011, FR-012, FR-013, FR-026.

  **Canonical fields implemented**: [EventReceipt.issuer](data-model.md#eventreceipt), [EventReceipt.event_id](data-model.md#eventreceipt), [EventReceipt.business_identity](data-model.md#eventreceipt), [EventReceipt.payload_fingerprint](data-model.md#eventreceipt), [EventReceipt.processing_state](data-model.md#eventreceipt), [EventReceipt.financial_ref](data-model.md#eventreceipt), [EventReceipt.source_sequence](data-model.md#eventreceipt). Constraints resolve to the named entity definition and its referenced invariant/state sections.

  **Done when**: A new delivery ID for the same financial event is still deduplicated; conflicting fingerprints and impossible ordering are preserved for reconciliation.

- [ ] T027 [US1] Create FinancialException persistence and reliability flag orchestration in `backend/migrations/009_financial_exception.sql`, `backend/internal/postgres/exception.go`.

  **Depends on**: T026. **Trace**: MO-001, MO-003, MO-005; FR-026, FR-035.

  **Canonical fields implemented**: [FinancialException.id](data-model.md#financialexception), [FinancialException.cardholder_id](data-model.md#financialexception), [FinancialException.operation_ref](data-model.md#financialexception), [FinancialException.source_event_ref](data-model.md#financialexception), [FinancialException.observed_principal](data-model.md#financialexception), [FinancialException.category](data-model.md#financialexception), [FinancialException.resolution_state](data-model.md#financialexception), [FinancialException.trusted_resolution_ref](data-model.md#financialexception). Constraints resolve to the named entity definition and its referenced invariant/state sections.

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

## Phase 4: User Story 2 — View Current Budget (P1)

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

## Phase 5: User Story 3 — Change My Limit (P2)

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

## Phase 6: User Story 4 — Review Assigned Cardholders (P3)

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

## Phase 7: Polish & Cross-Cutting Concerns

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

## Dependencies & Execution Order

### Phase and Story Graph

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

### Shared File Ownership and Parallel Barriers

- T001 owns initial Go dependency/entry scaffold; T055 updates assembled entry only later.
- T002 owns initial frontend app entry; story tasks stay in their own directories until T055.
- Foundation owns common schemas/adapters/helpers; a story changing a shared interface must coordinate
  and update its consumers, not silently broaden a parallel task.
- Each parallel set writes different paths. Integration suites use isolated disposable databases.
- Initial story acceptance may use contract doubles/seeded state for other slices, but invariant tests
  that claim PostgreSQL behavior must use real PostgreSQL.

## Parallel Examples per User Story

| Story | After prerequisites | Safe parallel writing example | Join before implementation |
| --- | --- | --- | --- |
| US1 | T019 | T020, T021, T022, T023 (distinct contract/integration files) | T024 waits for all four scenario definitions. |
| US2 | T019 | T035, T036 (owner query contract versus DB snapshot cases) | T037 waits for both. |
| US3 | T019 | T042, T043 (settings API contract versus scheduling integration cases) | T044 waits for both; browser T046 also waits for T038. |
| US4 | T019 | T049, T050 (review contract versus retained/expired data cases) | T051 waits for both. |

Other available sets: S1 at setup, F1 after T008, and X1 after route assembly.
Parallel opportunities are descriptions of future work, not instructions to spawn implementation
agents or execute code during this documentation stage.

## Requirement and Objective Coverage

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

## Implementation Strategy

### MVP First — Hypothetical Future Execution Only

1. Finish Setup and the complete Foundation, including mandatory audit, trusted evidence,
   fail-closed outcomes, and retention separation.
2. Complete US1 and validate its synthetic coordinator flow without needing owner/settings/reviewer UI.
3. Stop for evidence review. This proves only a scoped implementation increment; it does not satisfy
   the complete feature or authorize deployment.
4. Add US2 and US4 as independent increments; add US3 domain/API work independently and its
   browser flow after T038. Then assemble and run the cross-cutting phase.

### Incremental Delivery

Develop the two P1 stories first when working sequentially, followed by P2 settings and P3 oversight.
If work is staffed in parallel, use the explicit dependency graph and separate file ownership;
US3 browser integration waits for the US2 query rather than the US2 page.
After every story, demonstrate its independent test criteria and rerun affected shared invariants.
No instruction in this document advances the current session to implementation.

### Completion and Evidence Rules

A future task is complete only when its Done when criteria and referenced verification evidence hold.
Record actual outcomes, commands, environment/fixture revisions, failures and limitations. Do not
precheck tasks because their descriptions have been written. The current list intentionally contains
no completed checkboxes. Monthly availability, physical backup disposal, provider guarantees and
legal applicability require their own evidence; a short load run or documentation check cannot prove them.

## Notes

**Refresh scope**: TD-008 is reflected in foundation rollover, query metadata, setting tests and
US3 browser dependency. TD-009 is reflected in T056–T058 and downstream evidence gates.
T001–T056 retain their IDs; previous T057–T062 are now T059–T064. No business rule or canonical
field constraint changed during this refresh. All 64 tasks remain unchecked.

**Generation validation**: The task descriptions cover all 37 functional requirements and all
40 acceptance-scenario IDs, with explicit resolving citations for all 86 canonical model fields.
Checklist syntax, story labels, lower-numbered prerequisites, local links and parallel-set file
ownership were checked as document properties. This is not application verification or a separate
Spec Kit analysis-stage invocation.

This list describes 64 future tasks, not 64 completed changes. Test tasks exist because
verification is explicitly required by the product specification/constitution. No application code,
migration, UI, package lock, executable application test, or benchmark was created during generation.
No commits, deployment, automatic analysis, or next Spec Kit stage is authorized by this file.
