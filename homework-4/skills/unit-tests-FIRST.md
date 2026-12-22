---
name: unit-tests-FIRST
description: Defines the FIRST principles for unit tests, how to check each one, and how to record the check in test-report.md.
---

# FIRST Unit Tests

Every new test must satisfy all five principles. Check them after writing the tests, not only while writing.

## Fast
No unnecessary external operations.

- No network, no sleeps or timers, no processes started by the test itself.
- Call the code directly (for this app, `run(args, dataDir)`), not through `npm start` or a shell.
- Use temporary files only when the behaviour under test reads or writes files.

**Check**: search the new tests for `fetch`, `setTimeout`, `exec` and `spawn`. The new test files together run in under 2 seconds.

## Independent
No shared mutable test state.

- Each test creates its own data in `beforeEach` or in the test, and removes it in `afterEach`.
- No test depends on another having run, and no module-level value is changed by one test and read by another.

**Check**: every test would pass when run alone and in any order. Confirm with `npm test -- --sequence.shuffle`.

## Repeatable
Deterministic inputs and results.

- Give every date explicitly. Never rely on today's date, the time zone, random values or the order of a directory listing.
- Never read or write the project's own `data/` folder or depend on environment variables of the machine.

**Check**: running `npm test` twice gives the same result, and no test input comes from the clock or the machine.

## Self-validating
Explicit assertions.

- Every test has at least one `expect` on an observable result: output, exit code or file content.
- Assert the exact value where it is known. No snapshots that are accepted without reading, no `console.log` to be read by a person.
- A test of rejected input also asserts that nothing harmful happened.

**Check**: each test would fail if the fix it covers were reverted, or it guards behaviour that the fix could break.

## Timely
Tests are generated alongside the fixes.

- Written in the same pipeline run as the fix, before the fix is accepted.
- Cover the changed code only, taken from `fix-summary.md`: the reported case, its boundaries and invalid input.

**Check**: every new test names a change from `fix-summary.md`, and every change there has at least one test.

## Recording the check

Add this table to `test-report.md`. `Evidence` states what you looked at or ran. Use `NOT CHECKED` for anything you could not verify; never mark it `PASS`.

```markdown
## FIRST Check

| Principle | Result | Evidence |
|-----------|--------|----------|
| Fast | PASS / FAIL / NOT CHECKED | |
| Independent | | |
| Repeatable | | |
| Self-validating | | |
| Timely | | |
```
