import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';

export interface Expense {
  id: number;
  amountCents: number;
  category: string;
  description: string;
  date: string;
}

export function loadExpenses(dataFile: string): Expense[] {
  if (!existsSync(dataFile)) return [];
  const data: unknown = JSON.parse(readFileSync(dataFile, 'utf8'));
  if (!Array.isArray(data)) throw new Error(`${dataFile} does not hold a list of expenses`);
  return data as Expense[];
}

export function saveExpenses(dataFile: string, expenses: Expense[]): void {
  mkdirSync(dirname(dataFile), { recursive: true });
  // Write a temporary file first, so an interrupted run cannot leave half a file.
  const temporary = `${dataFile}.tmp`;
  writeFileSync(temporary, `${JSON.stringify(expenses, null, 2)}\n`);
  renameSync(temporary, dataFile);
}
