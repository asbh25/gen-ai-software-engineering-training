---
name: research-quality-measurement
description: Rates the quality of codebase research by checking its file:line references, snippets and claims, and defines the format of verified-research.md.
---

# Research Quality Measurement

## 1. What gets checked

- **Reference**: every `path:line` or `path:start-end` in the research. Count each occurrence that supports a different statement.
- **Claim**: every factual statement about the code (what it does, why a bug happens, where to change it). Opinions and suggestions are not claims.
- **Critical claim**: a claim that states the root cause of a bug or the place to fix it. A **critical reference** is one that supports a critical claim.

## 2. Reference status

| Status | Meaning |
|--------|---------|
| `EXACT` | The file exists and the cited lines hold the quoted snippet. |
| `DRIFTED` | The quoted snippet is in the cited file, but on other lines. Record the correct lines. |
| `MISMATCH` | The file exists, but the quoted snippet is not in it as written. |
| `MISSING` | The cited file does not exist, or the line is past the end of the file and there is no snippet to search for. |

Snippet comparison ignores indentation and trailing whitespace. A line holding only `...` marks omitted code. Any other difference (identifier, operator, literal, order of lines) is a `MISMATCH`.

A reference without a snippet is `EXACT` if the cited lines hold what the text says is there, `DRIFTED` if that code is elsewhere in the file, otherwise `MISMATCH`.

## 3. Claim status

| Status | Meaning |
|--------|---------|
| `CONFIRMED` | The source code shows the claim is true. |
| `REFUTED` | The source code shows the claim is false. |
| `UNVERIFIABLE` | Reading the source cannot settle it (runtime data, external system, intent). |

## 4. Coverage

Coverage is **complete** when every bug and security issue listed in `bug-context.md` has at least one critical claim. Without a `bug-context.md`, record coverage as `not assessed` and treat it as complete.

## 5. Quality levels

Check the rows from top to bottom. The first level with **any** matching condition is the result.

| Level | Result | Applies when any of these is true |
|-------|--------|-----------------------------------|
| `FAILED` | FAIL | A reference is `MISMATCH` or `MISSING` (incorrect reference). A critical claim is `REFUTED`, `UNVERIFIABLE` or has no reference (unsupported conclusion). The research has no references. |
| `NEEDS_REVISION` | FAIL | Coverage is incomplete (missing evidence). A claim that is not critical is `REFUTED` (significant inaccuracy). |
| `GOOD` | PASS | Minor omissions only: a reference is `DRIFTED` or has no snippet, or a claim that is not critical is `UNVERIFIABLE`. |
| `EXCELLENT` | PASS | None of the above: all claims verified, all references accurate and quoted, coverage complete. |

`PASS` means the Bug Planner may build on the research, using the corrected line numbers. `FAIL` means the research must be redone first.

## 6. Format of `verified-research.md`

Use these headings, in this order. The two `Verification Result` and `Research Quality` lines must appear exactly once, at the start of their own line, because the pipeline reads them.

```markdown
# Verified Research: <bug id>

## Verification Summary

Verification Result: PASS | FAIL
Research Quality: EXCELLENT | GOOD | NEEDS_REVISION | FAILED

**Decision reasoning**: <one or two sentences on why this is a PASS or a FAIL, citing discrepancy IDs>

| Metric | Value |
|--------|-------|
| References checked | <n> |
| EXACT / DRIFTED / MISMATCH / MISSING | <a> / <b> / <c> / <d> |
| Claims checked | <n> |
| CONFIRMED / REFUTED / UNVERIFIABLE | <a> / <b> / <c> |
| Coverage | complete | incomplete | not assessed |

## Verified Claims

| ID | Claim | Critical | Status | Evidence (`path:line`) |
|----|-------|----------|--------|------------------------|

## Discrepancies Found

One block per reference that is not `EXACT` and per claim that is not `CONFIRMED`. Write `None.` if there are none.

### D1: <short title>
- **Type**: DRIFTED | MISMATCH | MISSING | REFUTED | UNVERIFIABLE | COVERAGE
- **Research says**: <quote>
- **Source shows**: <actual code with `path:line`>
- **Impact on planning**: <what goes wrong if the planner trusts the research>

## Research Quality Assessment

**Level**: <level>

**Reasoning**: <which conditions of the level matched, citing discrepancy IDs, and why no level higher in the table applies>

## References

| # | Cited as | Status | Correct location |
|---|----------|--------|------------------|
```
