# Verified Research: 001

## Verification Summary

Verification Result: PASS
Research Quality: GOOD

**Decision reasoning**: All 16 references point to the right lines, every claim is confirmed by the source, and all three reported problems are covered, so there are no discrepancy IDs to cite. The level is GOOD rather than EXCELLENT only because some references have no snippet (references 6, 11 and 14).

| Metric | Value |
|--------|-------|
| References checked | 16 |
| EXACT / DRIFTED / MISMATCH / MISSING | 16 / 0 / 0 / 0 |
| Claims checked | 28 |
| CONFIRMED / REFUTED / UNVERIFIABLE | 28 / 0 / 0 |
| Coverage | complete |

## Verified Claims

| ID | Claim | Critical | Status | Evidence (`path:line`) |
|----|-------|----------|--------|------------------------|
| C1 | `filterExpenses` compares the upper bound with `<`, so an expense dated exactly `--to` is dropped | yes | CONFIRMED | `src/expenses.ts:42` |
| C2 | Both `list` and `total` use this function | no | CONFIRMED | `src/cli.ts:76`, `src/cli.ts:85` |
| C3 | `--to` is validated and returned unchanged by `parseDate`, then passed in `filter` | no | CONFIRMED | `src/cli.ts:57`, `src/expenses.ts:23` |
| C4 | The documented behaviour is inclusive | no | CONFIRMED | `src/cli.ts:24` |
| C5 | String comparison is sound because `parseDate` only accepts `YYYY-MM-DD` for stored and filter dates | no | CONFIRMED | `src/expenses.ts:18-23`, `src/cli.ts:56-57`, `src/cli.ts:70`. Holds for dates written by the CLI; `loadExpenses` does not validate the file (`src/store.ts:14-16`) |
| C6 | The only other range comparison is the inclusive `>=` | no | CONFIRMED | `src/expenses.ts:41`; search of `src/` |
| C7 | A new ID is the number of stored expenses plus one | yes | CONFIRMED | `src/expenses.ts:33` |
| C8 | After a deletion that leaves a gap, this repeats an ID still in use | yes | CONFIRMED | `src/expenses.ts:33`. True for one deletion from a contiguous list; after several deletions the collision may come only on a later `add` (IDs 2 and 4 left: next is 3, then 4) |
| C9 | `delete` removes every record with the given ID | yes | CONFIRMED | `src/cli.ts:96-98` |
| C10 | Trace: after adding 1 and 2 and deleting 1, `bread` gets ID 2 and `delete 2` removes both | no | CONFIRMED | `src/expenses.ts:33-34`, `src/cli.ts:96` |
| C11 | The ID assignment is the cause; the `delete` filter is correct when IDs are unique | yes | CONFIRMED | `src/expenses.ts:33`, `src/cli.ts:96`. The research says "the first line"; the faulty statement is line 33, the second line of its snippet, not the signature on line 32 |
| C12 | `addExpense` is the only place that assigns an ID, and has one caller in `src/` | no | CONFIRMED | `src/expenses.ts:33`, `src/cli.ts:66`; search of `src/` |
| C13 | The backup name is put unchecked into a command string that `execSync` runs through a shell | yes | CONFIRMED | `src/backup.ts:11-12`, `src/cli.ts:102-104` |
| C14 | Double quotes do not stop `$(...)` or backticks | yes | CONFIRMED | `src/backup.ts:12`; POSIX shell quoting rules |
| C15 | The name is not restricted before it is used in a path | yes | CONFIRMED | `src/backup.ts:11` |
| C16 | The only check on the name is that it is not empty | no | CONFIRMED | `src/cli.ts:103`; `src/backup.ts:6` checks only the data file |
| C17 | With the reported name, `touch` runs, the substitution is empty and `cp` writes `backups/.json`, so the command reports success | no | CONFIRMED | `src/backup.ts:11-13` |
| C18 | A name containing `"` can close the quoted string and make shell operators usable | no | CONFIRMED | `src/backup.ts:12` |
| C19 | `../../x` is normalised by `join`, so the copy can land outside the backups folder | no | CONFIRMED | `src/backup.ts:8`, `src/backup.ts:11` |
| C20 | Replacing the shell call alone would not fix the path problem; the name must also be validated | yes | CONFIRMED | `src/backup.ts:11` |
| C21 | The existing test name `march-2026` satisfies the naming rule | no | CONFIRMED | `tests/baseline.test.ts:84` |
| C22 | The command string also interpolates `dataFile`, which comes from `EXPENSES_DIR` | yes | CONFIRMED | `src/index.ts:3`, `src/cli.ts:34`, `src/cli.ts:104`, `src/backup.ts:12` |
| C23 | Validating the name does not cover `dataFile`; copying without a shell would | yes | CONFIRMED | `src/backup.ts:12` |
| C24 | `src/backup.ts` is the only file that matches the search for command or code execution | no | CONFIRMED | `src/backup.ts:1`, `src/backup.ts:12`. Holds for whole identifiers; a plain substring search for `exec` also hits the unrelated function `execute` (`src/cli.ts:34`, `src/cli.ts:40`) |
| C25 | No other path built with `join(` includes a command-line argument | no | CONFIRMED | `src/cli.ts:34`, `src/backup.ts:8`; the other `join(` calls in `src/cli.ts` (69, 82, 90) join text, not paths |
| C26 | Existing files may hold duplicate IDs, and `delete` would still remove all records sharing one | no | CONFIRMED | `src/cli.ts:96`, `src/store.ts:12-17` |
| C27 | Highest existing ID plus one meets the report's rule, but reuses the ID of a deleted newest expense | no | CONFIRMED | `src/cli.ts:96-98`: deleted records leave no trace of their ID |
| C28 | The report does not say whether existing duplicates must be handled or whether IDs may be reused | no | CONFIRMED | `context/bugs/001/bug-context.md:39` states only "higher than every existing one" |

## Discrepancies Found

None.

## Research Quality Assessment

**Level**: GOOD

**Reasoning**: `FAILED` does not apply: no reference is `MISMATCH` or `MISSING`, and every critical claim is confirmed and referenced. `NEEDS_REVISION` does not apply: coverage is complete (problem 1: C1; problem 2: C7-C9, C11; problem 3: C13-C15, C20, C22-C23) and no claim is refuted. `GOOD` matches because references 6 (`src/expenses.ts:17-24`), 11 (`src/cli.ts:66`) and 14 (`tests/baseline.test.ts:84`) have no code snippet. References 7 and 10 have none beside them either, but their lines are quoted elsewhere in the research.

Three confirmed claims carry a precision note in the table: C8 (when the collision occurs), C11 (the faulty line is 33) and C24 (search wording). None changes a root cause or a place to fix.

This verification was done by reading the source; nothing was executed.

## References

| # | Cited as | Status | Correct location |
|---|----------|--------|------------------|
| 1 | `src/expenses.ts:38-45` | EXACT | same |
| 2 | `src/cli.ts:55-59` | EXACT | same |
| 3 | `src/cli.ts:76` | EXACT | same |
| 4 | `src/cli.ts:85` | EXACT | same |
| 5 | `src/cli.ts:24` | EXACT | same |
| 6 | `src/expenses.ts:17-24` (no snippet) | EXACT | same |
| 7 | `src/expenses.ts:41` (no adjacent snippet) | EXACT | same |
| 8 | `src/expenses.ts:32-36` | EXACT | same |
| 9 | `src/cli.ts:96` | EXACT | same |
| 10 | `src/cli.ts:96` (second use, no adjacent snippet) | EXACT | same |
| 11 | `src/cli.ts:66` (no snippet) | EXACT | same |
| 12 | `src/backup.ts:11-12` | EXACT | same |
| 13 | `src/cli.ts:101-105` | EXACT | same |
| 14 | `tests/baseline.test.ts:84` (no snippet) | EXACT | same |
| 15 | `src/index.ts:3` | EXACT | same |
| 16 | `src/cli.ts:34` | EXACT | same |
