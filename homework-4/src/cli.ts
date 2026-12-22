import { join } from 'node:path';
import { parseArgs } from 'node:util';
import { backupData } from './backup.js';
import {
  addExpense,
  filterExpenses,
  formatAmount,
  parseAmount,
  parseDate,
  parseLabel,
  totalByCategory,
  type Filter,
} from './expenses.js';
import { loadExpenses, saveExpenses } from './store.js';

const HELP = `Usage: expenses <command>

  add <amount> <category> [description] [--date YYYY-MM-DD]
  list  [--from YYYY-MM-DD] [--to YYYY-MM-DD] [--category <name>]
  total [--from YYYY-MM-DD] [--to YYYY-MM-DD] [--category <name>]
  delete <id>
  backup <name>

Dates in --from and --to are inclusive.
Data is stored in $EXPENSES_DIR, or in ./data if it is not set.`;

export interface Result {
  code: number;
  output: string;
}

export function run(args: string[], dataDir: string): Result {
  try {
    return { code: 0, output: execute(args, join(dataDir, 'expenses.json')) };
  } catch (error) {
    return { code: 1, output: `error: ${error instanceof Error ? error.message : String(error)}` };
  }
}

function execute(args: string[], dataFile: string): string {
  const { values, positionals } = parseArgs({
    args,
    allowPositionals: true,
    options: {
      date: { type: 'string' },
      from: { type: 'string' },
      to: { type: 'string' },
      category: { type: 'string' },
      help: { type: 'boolean', short: 'h' },
    },
  });
  const [command, ...rest] = positionals;
  if (values.help || !command || command === 'help') return HELP;

  const filter: Filter = {
    from: values.from === undefined ? undefined : parseDate(values.from),
    to: values.to === undefined ? undefined : parseDate(values.to),
    category: values.category,
  };

  switch (command) {
    case 'add': {
      const [amount, category, ...words] = rest;
      if (!amount || !category?.trim()) throw new Error('add needs an amount and a category');
      const expenses = loadExpenses(dataFile);
      const expense = addExpense(expenses, {
        amountCents: parseAmount(amount),
        category: parseLabel('category', category),
        description: parseLabel('description', words.join(' ')),
        date: parseDate(values.date ?? today()),
      });
      saveExpenses(dataFile, expenses);
      return `added #${expense.id}`;
    }
    case 'list': {
      const found = filterExpenses(loadExpenses(dataFile), filter);
      if (found.length === 0) return 'no expenses';
      return found
        .map((e) =>
          `#${e.id}  ${e.date}  ${formatAmount(e.amountCents)}  ${e.category}  ${e.description}`.trimEnd(),
        )
        .join('\n');
    }
    case 'total': {
      const totals = totalByCategory(filterExpenses(loadExpenses(dataFile), filter));
      const lines = [...totals].sort(([a], [b]) => a.localeCompare(b));
      const sum = lines.reduce((total, [, cents]) => total + cents, 0);
      return [...lines, ['total', sum] as const]
        .map(([category, cents]) => `${category}: ${formatAmount(cents)}`)
        .join('\n');
    }
    case 'delete': {
      const [id] = rest;
      if (!id || !/^\d+$/.test(id)) throw new Error('delete needs a numeric id');
      const expenses = loadExpenses(dataFile);
      const kept = expenses.filter((expense) => expense.id !== Number(id));
      if (kept.length === expenses.length) throw new Error(`no expense #${id}`);
      saveExpenses(dataFile, kept);
      return `deleted #${id}`;
    }
    case 'backup': {
      const [name] = rest;
      if (!name) throw new Error('backup needs a name');
      return `backup written to ${backupData(dataFile, name)}`;
    }
    default:
      throw new Error(`unknown command "${command}", see "help"`);
  }
}

function today(): string {
  const now = new Date();
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}
