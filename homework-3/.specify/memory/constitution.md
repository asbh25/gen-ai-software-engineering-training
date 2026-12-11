# Homework 3: Card Spending Limits Constitution

## Core Principles

### I. Explicit Decisions and Uncertainty

Important business rules MUST be decided by the student. The AI assistant MUST explain meaningful
options and consequences without silently selecting a rule. Missing information MUST be requested
or recorded as unresolved. Assumptions MUST be labeled and MUST NOT be presented as confirmed rules.

Questions MUST be asked one at a time, and the assistant MUST wait for the answer before resolving
the corresponding decision. Unresolved decisions MUST remain visible in affected requirements.
This prevents undocumented guesses from becoming policy.

### II. Requirements Traceability

The specification MUST connect the high-level outcome and scope boundary to observable mid-level
objectives, detailed requirements, and low-level tasks. Each task MUST identify its objective.
Each objective MUST have a documented verification method.

Objectives and requirements MUST have stable references so tasks, acceptance criteria, and the
README can refer to them unambiguously. Changes MUST be reviewed for effects on linked requirements,
tasks, verification scenarios, and supporting rules. This makes purpose and coverage reviewable.

### III. Financial Behavior Precision

The specification MUST explicitly define relevant amounts, currencies, precision and rounding,
time periods and boundaries, and operations counted toward a spending limit. Business choices
within these topics remain subject to Principle I.

Repeated requests, concurrent operations, stale information, and partial failures MUST have
documented expected outcomes where relevant. Important flows MUST describe the resulting state,
the user-visible outcome, and relevant audit implications. Unresolved behavior MUST be flagged
rather than replaced by an assumed financial policy. This supports consistent limit decisions.

### IV. Security, Privacy, and Auditability

The specification MUST define access boundaries for end-users and internal operations/compliance
staff, including expected handling of unauthorized actions. Sensitive data boundaries and required
audit events MUST be documented for the chosen feature.

Examples and verification fixtures MUST use synthetic data. Full card numbers, card security
codes, credentials, and other secrets MUST NOT appear in examples or proposed diagnostic logs.
Audit requirements MUST support review without unnecessary sensitive data exposure.

Regulatory applicability MUST be identified as confirmed, assumed, or unresolved. Specific legal
obligations MUST have supporting sources. Documents MUST NOT claim compliance or certification
without evidence. This distinguishes educational assumptions from established obligations.

### V. Verifiable Quality

The specification MUST describe checkable behavior for primary flows and relevant edge cases.
Each mid-level objective MUST have verification expectations. Low-level tasks MUST include
acceptance criteria sufficient to check completion.

Reliability and performance expectations MUST be measurable where relevant, with a metric,
measurement conditions, and target or range. Hypothetical numbers MUST be labeled as assumed
targets and justified. Vague claims such as "fast" MUST NOT substitute for defined expectations.

Verification documentation MUST identify appropriate review steps, test categories, fixtures,
and failure scenarios. Planned tests MUST NOT be reported as executed. Document consistency
checks MUST NOT be presented as proof of application correctness or production performance.

## Project Scope and Constraints

- The project MUST produce a documentation package for card spending limits in a hypothetical
  regulated financial environment.
- The feature MUST consider end-users and internal operations/compliance staff. Their concrete
  permissions and workflows remain business decisions to be elicited.
- Deliverables MUST include `specification.md`, `agents.md`, one set of editor/AI rules, and
  `README.md` under `homework-3/`, as required by `TASKS.md`.
- The layered specification MUST include implementation guardrails, explicit beginning and ending
  context, and substantial task decomposition alongside the requirements above.
- Hypothetical services, files, functions, and tests MAY be described as future implementation
  context. Application code, working APIs, UI, and executable application tests MUST NOT be created.
- Documents MUST be in English. Explanations and questions to the student MUST be in Ukrainian.
- `specification-TEMPLATE-example.md` is a structural example. Its code-generation prompts MUST NOT
  authorize implementation, and its minimal examples MUST NOT replace the depth required by
  `TASKS.md`.

## Documentation Workflow and Review

1. Work MUST remain within the Spec Kit stage requested by the student. The next stage MUST NOT
   be invoked automatically. Stage authorization covers ordinary document work needed to complete
   that stage within the student's instructions.
2. Important business decisions MUST follow the options-and-consequences discussion in Principle I.
   Dependent decisions MUST wait for the student's answer.
3. Document reviews MUST check consistency with confirmed decisions, unresolved questions,
   this constitution, and the homework requirements.
4. Before declaring the package complete, review MUST check traceability, failure behavior,
   access and data boundaries, audit expectations, verification coverage, and quality target rationale.
5. Completion reports MUST identify open questions and assumptions that affect readiness.
   Document readiness MUST be distinguished from implementation validation.
6. Spec Kit working documents MUST be reconciled with the required submission files during an
   explicitly requested documentation stage. Their existence alone MUST NOT be reported as
   completion of the homework deliverables.

## Governance

This constitution governs the specification and supporting documents together with `TASKS.md`
and the student's instructions. Conflicts MUST be surfaced rather than silently resolved through
scope changes or invented business policy.

The student owns business decisions and changes to agreed principles. Substantive amendments MUST
explain their rationale and consequences before adoption by the student. Editorial corrections
that preserve meaning MAY be made within an authorized documentation task. Affected references and
documents MUST be checked for consistency. This workflow MUST NOT modify dependent templates or
commands.

Constitution versions MUST use semantic versioning:

- MAJOR: removal or incompatible redefinition of an adopted principle or governance rule.
- MINOR: addition of a principle, section, or materially expanded obligation.
- PATCH: clarification or editorial correction without a change in meaning.

Amendments MUST update the version and last-amended date, preserve the ratification date, and record
their impact for review. Subsequent document reviews MUST check compliance with these principles.
Initial ratification records the student's acceptance of the five principles and previously stated
documentation workflow.

**Version**: 1.0.0 | **Ratified**: 2026-12-11 | **Last Amended**: 2026-12-11
