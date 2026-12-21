import type { SupabaseClient } from "@supabase/supabase-js";
import { TRANSACTION_COLUMNS } from "./data";
import { monthKey, monthRange, shiftMonth, shortMonth, type YearMonth } from "./months";
import type { Transaction } from "./types";

/** Percent change from previous to current. Null when there is nothing to compare against. */
export function pctChange(current: number, previous: number): number | null {
  if (previous === 0) return null;
  return ((current - previous) / previous) * 100;
}

/** Share of income that was kept. Null when there was no income. */
export function savingsRate(income: number, expense: number): number | null {
  return income > 0 ? ((income - expense) / income) * 100 : null;
}

export interface Totals {
  income: number;
  expense: number;
}

export interface BreakdownRow {
  key: string;
  name: string;
  color: string;
  value: number;
  share: number; // 0-100
  change: number | null; // vs previous period, null if unknown
}

export interface MonthlyReport {
  current: Totals;
  previous: Totals;
  days: { label: string; expense: number }[];
  categories: BreakdownRow[];
  topExpenses: Transaction[];
}

export interface YearlyReport {
  current: Totals;
  previous: Totals;
  months: { label: string; income: number; expense: number; savings: number }[];
  categories: BreakdownRow[];
  trendSeries: { key: string; name: string; color: string }[];
  trendData: Record<string, string | number>[];
  highestSpendMonth: { label: string; expense: number } | null;
  bestSavingsMonth: { label: string; savings: number } | null;
  averageMonthlyExpense: number;
}

interface MonthlyRow {
  month: string;
  income: number | string;
  expense: number | string;
}
interface DailyRow {
  day: string;
  expense: number | string;
}
interface CategoryRow {
  category_id: string | null;
  name: string;
  color: string;
  total: number | string;
}
interface CategoryMonthRow extends CategoryRow {
  month: string;
}

const rowKey = (id: string | null) => id ?? "none";

function totalsFor(rows: MonthlyRow[], prefix: string): Totals {
  const matching = rows.filter((row) => row.month.startsWith(prefix));
  return {
    income: matching.reduce((sum, row) => sum + Number(row.income), 0),
    expense: matching.reduce((sum, row) => sum + Number(row.expense), 0),
  };
}

function toBreakdown(current: CategoryRow[], previous: CategoryRow[] | null): BreakdownRow[] {
  const total = current.reduce((sum, row) => sum + Number(row.total), 0);
  return current.map((row) => {
    const value = Number(row.total);
    const before = previous?.find((item) => rowKey(item.category_id) === rowKey(row.category_id));
    return {
      key: rowKey(row.category_id),
      name: row.name,
      color: row.color,
      value,
      share: total > 0 ? (value / total) * 100 : 0,
      change: previous ? pctChange(value, Number(before?.total ?? 0)) : null,
    };
  });
}

/** Returns null if any query fails, so the page shows an error instead of wrong numbers. */
export async function getMonthlyReport(supabase: SupabaseClient, ym: YearMonth): Promise<MonthlyReport | null> {
  const range = monthRange(ym);
  const prevRange = monthRange(shiftMonth(ym, -1));

  const [monthlyRes, catRes, prevCatRes, dailyRes, topRes] = await Promise.all([
    supabase.rpc("monthly_totals", { p_from: prevRange.from, p_to: range.to }),
    supabase.rpc("category_totals", { p_from: range.from, p_to: range.to }),
    supabase.rpc("category_totals", { p_from: prevRange.from, p_to: prevRange.to }),
    supabase.rpc("daily_totals", { p_from: range.from, p_to: range.to }),
    supabase
      .from("transactions")
      .select(TRANSACTION_COLUMNS)
      .eq("type", "expense")
      .gte("transaction_date", range.from)
      .lte("transaction_date", range.to)
      .order("amount", { ascending: false })
      .order("transaction_date", { ascending: false })
      .limit(5),
  ]);
  if (monthlyRes.error || catRes.error || prevCatRes.error || dailyRes.error || topRes.error) return null;

  const monthly = (monthlyRes.data ?? []) as MonthlyRow[];
  const daily = (dailyRes.data ?? []) as DailyRow[];
  const lastDay = Number(range.to.slice(8));
  const days = Array.from({ length: lastDay }, (_, index) => {
    const date = `${monthKey(ym)}-${String(index + 1).padStart(2, "0")}`;
    const row = daily.find((item) => item.day === date);
    return { label: String(index + 1), expense: Number(row?.expense ?? 0) };
  });

  return {
    current: totalsFor(monthly, monthKey(ym)),
    previous: totalsFor(monthly, monthKey(shiftMonth(ym, -1))),
    days,
    categories: toBreakdown((catRes.data ?? []) as CategoryRow[], (prevCatRes.data ?? []) as CategoryRow[]),
    topExpenses: (topRes.data ?? []) as unknown as Transaction[],
  };
}

export async function getYearlyReport(supabase: SupabaseClient, year: number): Promise<YearlyReport | null> {
  const from = `${year}-01-01`;
  const to = `${year}-12-31`;

  const [monthlyRes, prevMonthlyRes, catRes, trendRes] = await Promise.all([
    supabase.rpc("monthly_totals", { p_from: from, p_to: to }),
    supabase.rpc("monthly_totals", { p_from: `${year - 1}-01-01`, p_to: `${year - 1}-12-31` }),
    supabase.rpc("category_totals", { p_from: from, p_to: to }),
    supabase.rpc("category_monthly_totals", { p_from: from, p_to: to }),
  ]);
  if (monthlyRes.error || prevMonthlyRes.error || catRes.error || trendRes.error) return null;

  const monthly = (monthlyRes.data ?? []) as MonthlyRow[];
  const months = Array.from({ length: 12 }, (_, index) => {
    const ym = { year, month: index + 1 };
    const totals = totalsFor(monthly, monthKey(ym));
    return { label: shortMonth(ym), income: totals.income, expense: totals.expense, savings: totals.income - totals.expense };
  });

  const categories = toBreakdown((catRes.data ?? []) as CategoryRow[], null);
  const top = categories.slice(0, 5);
  const trendRows = (trendRes.data ?? []) as CategoryMonthRow[];
  const trendSeries = top.map((row, index) => ({ key: `c${index}`, name: row.name, color: row.color }));
  const trendData = months.map((month, index) => {
    const prefix = monthKey({ year, month: index + 1 });
    const point: Record<string, string | number> = { label: month.label };
    top.forEach((row, seriesIndex) => {
      const match = trendRows.find((item) => item.month.startsWith(prefix) && rowKey(item.category_id) === row.key);
      point[`c${seriesIndex}`] = Number(match?.total ?? 0);
    });
    return point;
  });

  const active = months.filter((month) => month.income > 0 || month.expense > 0);
  const highest = active.reduce<(typeof months)[number] | null>((best, month) => (!best || month.expense > best.expense ? month : best), null);
  const bestSavings = active.reduce<(typeof months)[number] | null>((best, month) => (!best || month.savings > best.savings ? month : best), null);

  return {
    current: totalsFor(monthly, String(year)),
    previous: totalsFor((prevMonthlyRes.data ?? []) as MonthlyRow[], String(year - 1)),
    months,
    categories,
    trendSeries,
    trendData,
    highestSpendMonth: highest && highest.expense > 0 ? { label: highest.label, expense: highest.expense } : null,
    bestSavingsMonth: bestSavings ? { label: bestSavings.label, savings: bestSavings.savings } : null,
    averageMonthlyExpense: active.length ? active.reduce((sum, month) => sum + month.expense, 0) / active.length : 0,
  };
}
