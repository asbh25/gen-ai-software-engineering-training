# Codebase Research: 001

All findings come from reading the code. Nothing was executed.

## Problem 1: The last day of a date range is missing (bug)

**Root cause**: `filterExpenses` compares the upper bound with `<` instead of `<=`, so an expense dated exactly `--to` is dropped. Both `list` and `total` use this function.

**Evidence**: `src/expenses.ts:38-45`

```ts
export function filterExpenses(expenses: Expense[], { from, to, category }: Filter): Expense[] {
  return expenses.filter(
    (expense) =>
      (!from || expense.date >= from) &&
      (!to || expense.date < to) &&
      (!category || expense.category === category),
  );
}
```

Path from the input: `--to` is validated and returned unchanged by `parseDate`, then passed in `filter`.

`src/cli.ts:55-59`

```ts
  const filter: Filter = {
    from: values.from === undefined ? undefined : parseDate(values.from),
    to: values.to === undefined ? undefined : parseDate(values.to),
    category: values.category,
  };
```

`src/cli.ts:76`

```ts
      const found = filterExpenses(loadExpenses(dataFile), filter);
```

`src/cli.ts:85`

```ts
      const totals = totalByCategory(filterExpenses(loadExpenses(dataFile), filter));
```

The documented behaviour is inclusive, `src/cli.ts:24`:

```ts
Dates in --from and --to are inclusive.
```

Inference: comparing the strings is sound, because `parseDate` (`src/expenses.ts:17-24`) only accepts `YYYY-MM-DD` for both stored and filter dates.

**Related code**: none found. I searched `src/` for comparisons against `from` and `to`. The only other one is the `>=` on `src/expenses.ts:41`, which is correctly inclusive.

## Problem 2: Deleting one expense can remove two (bug)

**Root cause**: a new ID is the number of stored expenses plus one. After a deletion that leaves a gap, this repeats an ID that is still in use. `delete` then removes every record with that ID.

**Evidence**: `src/expenses.ts:32-36`

```ts
export function addExpense(expenses: Expense[], fields: Omit<Expense, 'id'>): Expense {
  const expense = { id: expenses.length + 1, ...fields };
  expenses.push(expense);
  return expense;
}
```

`src/cli.ts:96`

```ts
      const kept = expenses.filter((expense) => expense.id !== Number(id));
```

Inference, tracing the report's steps: after adding IDs 1 and 2 and deleting 1, the list holds only ID 2. Its length is 1, so `bread` also gets ID 2, and `delete 2` filters out both.

The first line is the cause. The filter on `src/cli.ts:96` behaves correctly when IDs are unique.

**Related code**: none found. I searched `src/` for `.length + 1` and `.id`. `addExpense` is the only place that assigns an ID, and `src/cli.ts:66` is its only caller in `src/`.

## Problem 3: The backup name can run shell commands (security)

**Root cause**: the backup name from the command line is put unchecked into a command string that `execSync` runs through a shell. Double quotes do not stop `$(...)` or backticks from being expanded. The name is also not restricted before it is used in a path.

**Evidence**: `src/backup.ts:11-12`

```ts
  const target = join(backupDir, `${name}.json`);
  execSync(`cp "${dataFile}" "${target}"`, { stdio: 'pipe' });
```

Path from the input: the only check on the name is that it is not empty.

`src/cli.ts:101-105`

```ts
    case 'backup': {
      const [name] = rest;
      if (!name) throw new Error('backup needs a name');
      return `backup written to ${backupData(dataFile, name)}`;
    }
```

Inferences:

- With the reported name, the shell runs `touch`, the substitution expands to nothing, and `cp` writes `backups/.json`. This is why the command reports success.
- A name containing `"` can also close the quoted string, so `;` and other shell operators become usable.
- A name such as `../../x` is normalised by `join`, so the copy can land outside the backups folder. This needs no shell syntax, so replacing the shell call alone would not fix it. The name also has to be validated against the report's rule: only letters, digits, `-` and `_`.
- The existing test name `march-2026` (`tests/baseline.test.ts:84`) satisfies that rule.

**Related code**: the same command string also interpolates `dataFile`, which comes from `EXPENSES_DIR`. A data folder path containing `$(...)`, backticks or `"` would be interpreted by the shell too. Validating the name does not cover this. Copying without a shell (for example `copyFileSync`) would.

`src/index.ts:3`

```ts
const { code, output } = run(process.argv.slice(2), process.env.EXPENSES_DIR ?? 'data');
```

`src/cli.ts:34`

```ts
    return { code: 0, output: execute(args, join(dataDir, 'expenses.json')) };
```

I searched `src/` for `exec`, `execSync`, `execFile`, `spawn`, `child_process`, `eval` and `new Function`. `src/backup.ts` is the only match. I also searched for `join(` to find other paths built from input: no other one includes a command-line argument.

## Open questions

- Data files already written by the current code may hold duplicate IDs. Fixing ID assignment does not repair them, and `delete` would still remove all records sharing an ID. The report does not say whether they must be handled.
- The report asks for an ID higher than every existing one. Using the highest existing ID plus one meets this, but would reuse the ID of a deleted newest expense. The report does not say whether IDs must never be reused.
