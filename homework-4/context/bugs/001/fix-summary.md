# Fix Summary: 001

Overall Status: PASS

Baseline before the first change: `npm test`, 15 passed, 0 failed.

The plan notes that no test in `tests/baseline.test.ts` covers the behaviour these changes alter. The passing results show that nothing covered broke, not that the three problems are fixed. The plan's "Cases to test" have no tests yet, and the manual commands below were not run.

## Changes Made

### Change 1: Include the last day of a date range (Problem 1)
- **File**: `src/expenses.ts`
- **Location**: lines 42-42 after the change
- **Before**:

```ts
      (!to || expense.date < to) &&
```

- **After**:

```ts
      (!to || expense.date <= to) &&
```

- **Test result**: `npm test`, 15 passed, 0 failed

### Change 2: Give each new expense an ID above every existing one (Problem 2)
- **File**: `src/expenses.ts`
- **Location**: lines 33-33 after the change
- **Before**:

```ts
  const expense = { id: expenses.length + 1, ...fields };
```

- **After**:

```ts
  const expense = { id: expenses.reduce((max, { id }) => Math.max(max, id), 0) + 1, ...fields };
```

- **Test result**: `npm test`, 15 passed, 0 failed

### Change 3: Validate the backup name and copy without a shell (Problem 3)
- **File**: `src/backup.ts`
- **Location**: lines 1-16 after the change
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

- **Test result**: `npm test`, 15 passed, 0 failed

## Changed Files
src/expenses.ts
src/backup.ts

## Manual Verification

Run from the `homework-4` folder. The commands use a new temporary data folder.

```sh
export EXPENSES_DIR="$(mktemp -d)"

# Problem 2: new IDs
npm start --silent -- add 10 home rent --date 2026-03-30     # added #1
npm start --silent -- add 20 food milk --date 2026-03-31     # added #2
npm start --silent -- delete 1                               # deleted #1
npm start --silent -- add 10 food bread --date 2026-03-30    # added #3

# Problem 1: the last day is included
npm start --silent -- list --from 2026-03-01 --to 2026-03-31    # shows #2 and #3
npm start --silent -- total --from 2026-03-01 --to 2026-03-31   # ends with "total: 30.00"
npm start --silent -- delete 2                                  # deleted #2
npm start --silent -- list                                      # shows only bread as #3

# Problem 3: the backup name is not executed
npm start --silent -- backup '$(touch "$EXPENSES_DIR/injected")'
# error: invalid backup name: use only letters, digits, "-" and "_"  (exit code 1)
ls "$EXPENSES_DIR"                                              # only expenses.json
npm start --silent -- backup march-2026                         # backup written to .../backups/march-2026.json
cmp "$EXPENSES_DIR/expenses.json" "$EXPENSES_DIR/backups/march-2026.json"   # no output
```

## References
- `context/bugs/001/implementation-plan.md`
- `context/bugs/001/research/verified-research.md` (the plan's research; not opened during implementation)
- `context/bugs/001/research/codebase-research.md` (not opened during implementation)
