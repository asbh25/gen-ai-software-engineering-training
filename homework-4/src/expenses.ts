import type { Expense } from './store.js';

export interface Filter {
  from?: string;
  to?: string;
  category?: string;
}

export function parseAmount(text: string): number {
  const cents = /^\d+(\.\d{1,2})?$/.test(text) ? Math.round(Number(text) * 100) : 0;
  if (cents <= 0 || !Number.isSafeInteger(cents)) {
    throw new Error(`invalid amount "${text}": use a positive number with up to two decimals`);
  }
  return cents;
}

export function parseDate(text: string): string {
  const time = /^\d{4}-\d{2}-\d{2}$/.test(text) ? Date.parse(`${text}T00:00:00Z`) : NaN;
  // Date.parse rolls 2026-02-30 over to March, so compare with the round trip.
  if (Number.isNaN(time) || new Date(time).toISOString().slice(0, 10) !== text) {
    throw new Error(`invalid date "${text}": use YYYY-MM-DD`);
  }
  return text;
}

export function parseLabel(name: string, text: string): string {
  const value = text.trim();
  if (/\p{Cc}/u.test(value)) throw new Error(`${name} must not contain control characters`);
  return value;
}

export function addExpense(expenses: Expense[], fields: Omit<Expense, 'id'>): Expense {
  const expense = { id: expenses.reduce((max, { id }) => Math.max(max, id), 0) + 1, ...fields };
  expenses.push(expense);
  return expense;
}

export function filterExpenses(expenses: Expense[], { from, to, category }: Filter): Expense[] {
  return expenses.filter(
    (expense) =>
      (!from || expense.date >= from) &&
      (!to || expense.date <= to) &&
      (!category || expense.category === category),
  );
}

export function totalByCategory(expenses: Expense[]): Map<string, number> {
  const totals = new Map<string, number>();
  for (const { category, amountCents } of expenses) {
    totals.set(category, (totals.get(category) ?? 0) + amountCents);
  }
  return totals;
}

export function formatAmount(cents: number): string {
  return (cents / 100).toFixed(2);
}
