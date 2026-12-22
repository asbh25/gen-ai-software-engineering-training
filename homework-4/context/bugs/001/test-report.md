# Test Report: 001

Test Status: PASS

## Tests Added
| Test file | Test | Change covered |
|-----------|------|----------------|
| `tests/bug-001.test.ts` | lists and totals the expense on the --to date (reported case) | 1 |
| | includes both boundary days and excludes the days next to them | 1 |
| | finds a single day when --from equals --to | 1 |
| | includes the --to date without --from | 1 |
| | finds nothing when --to is before --from | 1 |
| | rejects --to (3 invalid values) | 1 |
| | deleting after a delete and an add removes one expense only (reported case) | 2 |
| | gives the next ID after existing IDs (none, one, gap, unordered, duplicate) | 2 |
| | rejects shell syntax and executes nothing (command substitution, backticks, closing quote) | 3 |
| | rejects a path-like name and writes nothing (7 values) | 3 |
| | rejects a name with other characters (8 values) | 3 |
| | rejects an invalid name even when there is no data | 3 |
| | accepts a valid name (5 values) | 3 |
| | replaces an earlier backup of the same name | 3 |
| | does not execute text in the data folder path | 3 |

## Results

| Command | Passed | Failed |
|---------|--------|--------|
| `npm test` | 55 | 0 |
| `npm test -- --sequence.shuffle --reporter=verbose` (seed 1797972457624) | 55 | 0 |

The total is the 15 baseline tests and 40 new ones. There were no failures.

## FIRST Check

| Principle | Result | Evidence |
|-----------|--------|----------|
| Fast | PASS | Searched the new file for `fetch`, `setTimeout`, `exec` and `spawn`: the only matches are the word "execute" in two test names. Both test files together ran in under 200 ms. |
| Independent | PASS | `beforeEach` makes a new temporary folder and `afterEach` removes it. The only module-level variables are those two paths, reset for every test. The shuffled run passed. |
| Repeatable | PASS | Every `add` passes `--date` and `addExpense` receives a date. No clock, random or environment input in the tests (the temporary folder name is not asserted). Directory listings compared hold one entry. Both runs gave 55 passed. The project's `data/` folder is not used. |
| Self-validating | PASS | Every test asserts output, exit code, return value or files. Rejection tests for change 3 also assert that no file was created. The "fails if reverted" point was judged by reading the old code in `fix-summary.md`; the fixes were not reverted and run. Tests of valid and invalid input that the old code also handled are there as guards. |
| Timely | PASS | Written in the run that followed the fix. Each `describe` block names its change, and changes 1, 2 and 3 all have tests. |

## Gaps
None.

Note: the data folder path test checks the working directory for a folder named `injected-by-path-001`. If the shell copy ever came back, that test would fail and leave this folder behind.
