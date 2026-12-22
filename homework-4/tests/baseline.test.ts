// Behaviour that works before the pipeline runs and must keep working after it.
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, test } from 'vitest';
import { run } from '../src/cli.js';

let dataDir: string;

beforeEach(() => {
  dataDir = mkdtempSync(join(tmpdir(), 'expenses-'));
});

afterEach(() => {
  rmSync(dataDir, { recursive: true, force: true });
});

const cli = (...args: string[]) => run(args, dataDir);

function addSample(): void {
  cli('add', '12.50', 'food', 'lunch', '--date', '2026-03-01');
  cli('add', '0.10', 'food', '--date', '2026-03-02');
  cli('add', '40', 'transport', 'train ticket', '--date', '2026-03-05');
}

describe('add and list', () => {
  test('stores expenses and lists them', () => {
    addSample();

    expect(cli('list').output.split('\n')).toEqual([
      '#1  2026-03-01  12.50  food  lunch',
      '#2  2026-03-02  0.10  food',
      '#3  2026-03-05  40.00  transport  train ticket',
    ]);
  });

  test('reports an empty list', () => {
    expect(cli('list')).toEqual({ code: 0, output: 'no expenses' });
  });

  test('filters by start date and category', () => {
    addSample();

    expect(cli('list', '--from', '2026-03-02', '--category', 'food').output).toBe(
      '#2  2026-03-02  0.10  food',
    );
  });

  test.each(['0', '1.234', 'ten', ''])('rejects the amount "%s"', (amount) => {
    expect(cli('add', amount, 'food').code).toBe(1);
  });

  test.each(['2026-02-30', '01.03.2026'])('rejects the date "%s"', (date) => {
    expect(cli('add', '5', 'food', '--date', date).code).toBe(1);
  });
});

describe('total', () => {
  test('sums by category without rounding errors', () => {
    addSample();

    expect(cli('total').output).toBe('food: 12.60\ntransport: 40.00\ntotal: 52.60');
  });
});

describe('delete', () => {
  test('removes the chosen expense only', () => {
    addSample();

    expect(cli('delete', '2').code).toBe(0);
    expect(cli('list').output).not.toContain('#2');
    expect(cli('list').output.split('\n')).toHaveLength(2);
  });

  test('fails for an unknown id', () => {
    expect(cli('delete', '7')).toEqual({ code: 1, output: 'error: no expense #7' });
  });
});

describe('backup', () => {
  test('copies the data under the given name', () => {
    addSample();

    expect(cli('backup', 'march-2026').code).toBe(0);
    const copy = join(dataDir, 'backups', 'march-2026.json');
    expect(readFileSync(copy, 'utf8')).toBe(readFileSync(join(dataDir, 'expenses.json'), 'utf8'));
  });

  test('fails when there is no data', () => {
    expect(cli('backup', 'empty').code).toBe(1);
    expect(existsSync(join(dataDir, 'backups'))).toBe(false);
  });
});

test('fails for an unknown command', () => {
  expect(cli('remove').code).toBe(1);
});
