// Tests for the changes listed in context/bugs/001/fix-summary.md.
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, test } from 'vitest';
import { backupData } from '../src/backup.js';
import { run } from '../src/cli.js';
import { addExpense, filterExpenses } from '../src/expenses.js';
import type { Expense } from '../src/store.js';

// The data folder sits inside a private root, so a write that leaves it can be seen.
let root: string;
let dataDir: string;

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), 'bug-001-'));
  dataDir = join(root, 'data');
});

afterEach(() => {
  rmSync(root, { recursive: true, force: true });
});

const cli = (...args: string[]) => run(args, dataDir);
const add = (amount: string, date: string, ...words: string[]) =>
  cli('add', amount, 'food', ...words, '--date', date);
const expense = (id: number, date = '2026-03-01'): Expense => ({
  id,
  date,
  amountCents: 100,
  category: 'food',
  description: '',
});

describe('change 1: the last day of a date range is included', () => {
  const march = ['--from', '2026-03-01', '--to', '2026-03-31'];

  test('lists and totals the expense on the --to date', () => {
    add('10', '2026-03-30');
    add('20', '2026-03-31');

    expect(cli('list', ...march)).toEqual({
      code: 0,
      output: '#1  2026-03-30  10.00  food\n#2  2026-03-31  20.00  food',
    });
    expect(cli('total', ...march)).toEqual({ code: 0, output: 'food: 30.00\ntotal: 30.00' });
  });

  test('includes both boundary days and excludes the days next to them', () => {
    const dates = ['2026-02-28', '2026-03-01', '2026-03-31', '2026-04-01'];
    const expenses = dates.map((date, index) => expense(index + 1, date));

    const found = filterExpenses(expenses, { from: '2026-03-01', to: '2026-03-31' });

    expect(found.map((e) => e.date)).toEqual(['2026-03-01', '2026-03-31']);
  });

  test('finds a single day when --from equals --to', () => {
    add('10', '2026-12-31');
    add('20', '2027-01-01');

    expect(cli('list', '--from', '2026-12-31', '--to', '2026-12-31').output).toBe(
      '#1  2026-12-31  10.00  food',
    );
  });

  test('includes the --to date without --from', () => {
    add('10', '2026-03-31');

    expect(cli('total', '--to', '2026-03-31').output).toBe('food: 10.00\ntotal: 10.00');
  });

  test('finds nothing when --to is before --from', () => {
    add('10', '2026-03-15');

    expect(cli('list', '--from', '2026-03-16', '--to', '2026-03-15').output).toBe('no expenses');
  });

  test.each(['2026-02-30', '2026-3-31', ''])('rejects --to "%s"', (to) => {
    expect(cli('list', `--to=${to}`)).toEqual({
      code: 1,
      output: `error: invalid date "${to}": use YYYY-MM-DD`,
    });
  });
});

describe('change 2: a new expense gets an ID above every existing one', () => {
  test('deleting after a delete and an add removes one expense only', () => {
    add('10', '2026-03-01', 'rent');
    add('20', '2026-03-02', 'milk');
    cli('delete', '1');

    expect(add('30', '2026-03-03', 'bread').output).toBe('added #3');
    expect(cli('delete', '2').code).toBe(0);
    expect(cli('list').output).toBe('#3  2026-03-03  30.00  food  bread');
  });

  test.each([
    { existing: [], next: 1 },
    { existing: [7], next: 8 },
    { existing: [1, 3], next: 4 },
    { existing: [9, 2, 5], next: 10 },
    { existing: [2, 2], next: 3 },
  ])('gives ID $next after IDs $existing', ({ existing, next }) => {
    const expenses = existing.map((id) => expense(id));

    const added = addExpense(expenses, {
      date: '2026-03-02',
      amountCents: 500,
      category: 'food',
      description: 'new',
    });

    expect(added.id).toBe(next);
    expect(expenses.map((e) => e.id)).toEqual([...existing, next]);
  });
});

describe('change 3: the backup name is validated and copied without a shell', () => {
  const invalidName = 'invalid backup name: use only letters, digits, "-" and "_"';

  test.each([
    ['command substitution', (marker: string) => `$(touch "${marker}")`],
    ['backticks', (marker: string) => `\`touch "${marker}"\``],
    ['a closing quote and a second command', (marker: string) => `x"; touch "${marker}"; "`],
  ])('rejects %s and executes nothing', (_case, payload) => {
    add('10', '2026-03-01');

    const result = cli('backup', payload(join(dataDir, 'injected')));

    expect(result).toEqual({ code: 1, output: `error: ${invalidName}` });
    expect(readdirSync(dataDir)).toEqual(['expenses.json']);
    expect(readdirSync(root)).toEqual(['data']);
  });

  test.each(['../escape', '../../escape', 'sub/name', '..', '.', 'a.json', 'a\\b'])(
    'rejects the path-like name "%s" and writes nothing',
    (name) => {
      add('10', '2026-03-01');

      expect(cli('backup', name)).toEqual({ code: 1, output: `error: ${invalidName}` });
      expect(readdirSync(dataDir)).toEqual(['expenses.json']);
      expect(readdirSync(root)).toEqual(['data']);
    },
  );

  test.each(['', ' ', 'two words', 'name\n', 'name\0', 'café', '*', 'a;b'])(
    'rejects the name %j',
    (name) => {
      add('10', '2026-03-01');
      const dataFile = join(dataDir, 'expenses.json');

      expect(() => backupData(dataFile, name)).toThrow(invalidName);
      expect(readdirSync(dataDir)).toEqual(['expenses.json']);
    },
  );

  test('rejects an invalid name even when there is no data', () => {
    expect(cli('backup', '../escape')).toEqual({ code: 1, output: `error: ${invalidName}` });
    expect(existsSync(dataDir)).toBe(false);
  });

  test.each(['a', '7', '_', '-', 'March_2026-v2'])('accepts the name "%s"', (name) => {
    add('10', '2026-03-01');
    const dataFile = join(dataDir, 'expenses.json');

    const target = backupData(dataFile, name);

    expect(target).toBe(join(dataDir, 'backups', `${name}.json`));
    expect(readFileSync(target, 'utf8')).toBe(readFileSync(dataFile, 'utf8'));
  });

  test('replaces an earlier backup of the same name', () => {
    add('10', '2026-03-01');
    cli('backup', 'latest');
    add('20', '2026-03-02');

    expect(cli('backup', 'latest').code).toBe(0);
    expect(readFileSync(join(dataDir, 'backups', 'latest.json'), 'utf8')).toBe(
      readFileSync(join(dataDir, 'expenses.json'), 'utf8'),
    );
  });

  test('does not execute text in the data folder path', () => {
    // The folder name holds a command that a shell would run when building "cp".
    const oddDir = join(root, '$(mkdir injected-by-path-001)');
    mkdirSync(oddDir);
    writeFileSync(join(oddDir, 'expenses.json'), '[]\n');

    expect(run(['backup', 'safe'], oddDir).code).toBe(0);
    expect(readFileSync(join(oddDir, 'backups', 'safe.json'), 'utf8')).toBe('[]\n');
    // A shell would create this in the working directory.
    expect(existsSync('injected-by-path-001')).toBe(false);
  });
});
