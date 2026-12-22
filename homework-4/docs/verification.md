# Verification of the pipeline results

Checked on 2026-12-22, with Claude Code, against the committed run (`397db1f`) and the starting commit `e00e9c3` (tag `homework-4-before`). No generated report, fix or test was changed.

| # | Check | Result |
|---|-------|--------|
| 1 | Every generated artifact reviewed | Passed, with the findings below |
| 2 | Research references match the source | Passed |
| 3 | Implementation plan matches the Git diff | Passed |
| 4 | All three defects resolved | Passed |
| 5 | Generated tests cover the changed behaviour | Passed, with three listed cases untested |
| 6 | Regression tests fail on the defective code | Passed |
| 7 | All tests pass on the fixed app | Passed |
| 8 | Reproducible from the documented starting state | Passed |

## Evidence

**1. Artifacts.** All seven files in `context/bugs/001/` were read. Their verdicts, test counts, times and costs agree with each other. The security findings S1 and S2 were reproduced by hand.

**2. References.** The research cites 16 `file:line` references. All point at the right lines of the original sources. 11 have a snippet, and each matches character for character; 5 have no snippet beside them. That is why the verifier rated the research `GOOD` and not `EXCELLENT`, which follows the rubric.

**3. Plan and diff.** Each "before" block occurs exactly once in the original files. Applying the three changes to them gives `src/` byte for byte as committed. `package.json`, the lock file, the baseline tests, the bug report and the demo are unchanged.

**4. Defects.** `demo/reproduce.sh`, the steps in `bug-context.md` and the manual commands in `fix-summary.md` all give the expected output: the end date is included, `delete 2` removes one expense, and the backup name is rejected without running anything.

**5. Coverage.** All 40 new tests belong to one of the three changes (8, 6 and 26). See finding B for the cases without a test.

**6. Defective code.** The 15 baseline tests pass in every row below.

| Source used | New tests failing, of 40 |
|-------------|--------------------------|
| Original code | 28 |
| Only the date fix undone | 4 |
| Only the ID fix undone | 4 |
| Only the backup name check removed | 19 |
| Only the shell copy restored | 1 |

**7. Fixed app.** 55 of 55 tests pass, also in five shuffled runs. Typecheck and build pass.

**8. Reproduction.** On a fresh clone from GitHub, following `HOWTORUN.md`: install, run and test worked; the pipeline refused to start before the reset; after the reset the three defects were back and a real run passed (243 s, $1.21). It fixed all three, with the same verdicts, and 43 tests instead of 55 (22 of them fail on the original code). The only difference in `src/` was how the ID fix is written.

## Findings

**A. One generated test is not repeatable after a failure.** `does not execute text in the data folder path` looks for a folder in the project directory. If the shell copy came back, the test would fail, leave `injected-by-path-001/` behind, and keep failing until someone deletes it. `test-report.md` mentions the leftover folder but still marks Repeatable as `PASS`.

**B. `test-report.md` says "Gaps: None", but three cases listed in the plan have no test:**
- a data folder path containing a double quote (checked by hand: the backup is correct);
- the message for an empty backup name (`backup needs a name`, unchanged behaviour);
- `delete` with a non-numeric ID (unchanged behaviour).

**C. A damaged data file now behaves differently.** With a non-numeric `id` in `expenses.json`, `add` prints `added #NaN` and saves `id: null`. This needs a hand-edited file. The security report lists it as S1 (`INFO`).

**D. Tests after each change are the agent's own claim.** `fix-summary.md` records `npm test` after every change. The pipeline script confirms only the state after the last one.
