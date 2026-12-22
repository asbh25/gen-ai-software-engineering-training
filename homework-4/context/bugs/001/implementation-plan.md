# Implementation Plan: 001

Plan Status: READY

Test command: `npm test`

The changes are independent; apply them in the order given and run the tests after each one. Line numbers refer to the files before any change. No change adds or removes lines above a later change in the same file. No dependency is added.

## Change 1: Include the last day of a date range (Problem 1)

- **File**: `src/expenses.ts`
- **Location**: lines 42-42
- **Before**:

```ts
      (!to || expense.date < to) &&
```

- **After**:

```ts
      (!to || expense.date <= to) &&
```

- **Expected behaviour**: `list` and `total` include expenses dated exactly `--to`. In the reported case both expenses are listed and the total is `30.00`.
- **Cases to test**:
  - Reported case: expenses on 2026-03-30 and 2026-03-31 with `--from 2026-03-01 --to 2026-03-31`; `list` shows both and `total` ends with `total: 30.00`.
  - Boundary: `--from` and `--to` set to the same day return the expenses of that day.
  - Boundary: an expense dated the day after `--to` (2026-04-01) and one dated the day before `--from` are excluded.
  - `--to` without `--from` includes the last day.
  - Invalid input: `--to 2026-02-30` still fails with code 1.

## Change 2: Give each new expense an ID above every existing one (Problem 2)

- **File**: `src/expenses.ts`
- **Location**: lines 33-33
- **Before**:

```ts
  const expense = { id: expenses.length + 1, ...fields };
```

- **After**:

```ts
  const expense = { id: expenses.reduce((max, { id }) => Math.max(max, id), 0) + 1, ...fields };
```

- **Expected behaviour**: in the reported case `bread` gets ID 3, and `delete 2` removes `milk` only. The first expense in an empty list still gets ID 1.
- **Cases to test**:
  - Reported case: add `rent` and `milk`, delete 1, add `bread`; the output is `added #3`. After `delete 2`, `list` shows only `bread` as `#3`.
  - Boundary: the first expense in an empty data folder gets ID 1.
  - Several deletions: with IDs 1 to 4, delete 1 and 3, then add twice; the new IDs are 5 and 6.
  - Unsorted list passed to `addExpense`: existing IDs 5 and 2 give a new ID of 6.
  - Invalid input: `delete` with an unknown or non-numeric ID still fails with code 1 and removes nothing.

## Change 3: Validate the backup name and copy without a shell (Problem 3)

- **File**: `src/backup.ts`
- **Location**: lines 1-14 (the whole file)
- **Before**:

```ts
import { execSync } from 'node:child_process';
import { existsSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';

export function backupData(dataFile: string, name: string): string {
  if (!existsSync(dataFile)) throw new Error('there is nothing to back up yet');

  const backupDir = join(dirname(dataFile), 'backups');
  mkdirSync(backupDir, { recursive: true });

  const target = join(backupDir, `${name}.json`);
  execSync(`cp "${dataFile}" "${target}"`, { stdio: 'pipe' });
  return target;
}
```

- **After**:

```ts
import { copyFileSync, existsSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';

export function backupData(dataFile: string, name: string): string {
  if (!/^[A-Za-z0-9_-]+$/.test(name)) {
    throw new Error('invalid backup name: use only letters, digits, "-" and "_"');
  }
  if (!existsSync(dataFile)) throw new Error('there is nothing to back up yet');

  const backupDir = join(dirname(dataFile), 'backups');
  mkdirSync(backupDir, { recursive: true });

  const target = join(backupDir, `${name}.json`);
  copyFileSync(dataFile, target);
  return target;
}
```

- **Expected behaviour**: a name with any other character fails with code 1 and `error: invalid backup name: use only letters, digits, "-" and "_"`. Nothing is executed, and no file or `backups` folder is created. Valid names work as before. Because no shell is used, special characters in the `EXPENSES_DIR` path are not executed either.
- **Cases to test**:
  - Reported case: with one expense stored, `backup '$(touch "$EXPENSES_DIR/injected")'` fails with code 1, and neither `injected` nor `backups` exists. In a test that calls `run` directly, put the real data folder path in the name, because `EXPENSES_DIR` may not be set.
  - Valid names: `march-2026`, `March_2026` and the single character `a` produce an exact copy of the data file.
  - Invalid names: `../outside`, `a/b`, `a.b`, `a b`, `a"b`, a name with backticks, `a;b`, `é`, and `march` followed by a newline all fail with code 1 and create nothing.
  - Empty name: still fails with `error: backup needs a name`.
  - Data folder whose path contains `$(...)` or `"`: the backup is an exact copy and nothing is executed.
  - Valid name without data: still fails with code 1 and creates no `backups` folder.

## Existing tests

Read, not run. No test in `tests/baseline.test.ts` covers behaviour that these changes alter: none uses `--to`, the sample expenses still get IDs 1 to 3, and the backup names `march-2026` and `empty` satisfy the naming rule.

## Out of scope

- Data files that already hold duplicate IDs are not repaired; `delete` still removes every record sharing such an ID. The bug report does not ask for a migration.
- The ID of a deleted newest expense can be used again. This meets the report's rule, "higher than every existing one", and cannot make two stored expenses share an ID.
