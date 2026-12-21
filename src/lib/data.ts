import type { SupabaseClient } from "@supabase/supabase-js";
import { BUDGET_WARNING_RATIO } from "./budget-rules";
import { monthKey, monthRange, shiftMonth, shortMonth, type YearMonth } from "./months";
import type { BudgetAlert, BudgetItem, BudgetRowItem, CategorySpend, MonthlyPoint, Summary, Transaction } from "./types";

export interface DashboardData {
  summary: Summary;
  series: MonthlyPoint[];
  categories: CategorySpend[];
  budgets: BudgetItem[];
  recent: Transaction[];
}

interface MonthlyRow {
  month: string;
  income: number | string;
  expense: number | string;
}
interface CategoryRow {
  category_id: string | null;
  name: string;
  color: string;
  total: number | string;
}
interface BudgetRow {
  category_id: string;
  amount: number | string;
  categories: { name: string } | null;
}

export const TRANSACTION_COLUMNS = "id,title,amount,type,transaction_date,notes,category_id,categories(name,color)";

/** Returns null when any query fails, so the page can show an error instead of wrong numbers. */
export async function getDashboardData(supabase: SupabaseClient, selected: YearMonth): Promise<DashboardData | null> {
  const range = monthRange(selected);
  const seriesStart = monthRange(shiftMonth(selected, -11)).from;

  const [balanceRes, monthlyRes, categoryRes, recentRes, budgetRes] = await Promise.all([
    supabase.rpc("get_balance"),
    supabase.rpc("monthly_totals", { p_from: seriesStart, p_to: range.to }),
    supabase.rpc("category_totals", { p_from: range.from, p_to: range.to }),
    supabase
      .from("transactions")
      .select(TRANSACTION_COLUMNS)
      .order("transaction_date", { ascending: false })
      .order("created_at", { ascending: false })
      .limit(6),
    supabase.from("budgets").select("category_id,amount,categories(name)").eq("month", range.from),
  ]);

  if (balanceRes.error || monthlyRes.error || categoryRes.error || recentRes.error || budgetRes.error) return null;

  const monthly = (monthlyRes.data ?? []) as MonthlyRow[];
  const series: MonthlyPoint[] = Array.from({ length: 12 }, (_, index) => {
    const ym = shiftMonth(selected, index - 11);
    const row = monthly.find((item) => item.month.startsWith(monthKey(ym)));
    return { month: shortMonth(ym), income: Number(row?.income ?? 0), expense: Number(row?.expense ?? 0) };
  });
  const current = series[series.length - 1];

  const categoryRows = (categoryRes.data ?? []) as CategoryRow[];
  const categories: CategorySpend[] = categoryRows.map((row) => ({
    name: row.name,
    value: Number(row.total),
    color: row.color,
  }));

  const budgets: BudgetItem[] = ((budgetRes.data ?? []) as unknown as BudgetRow[]).map((row) => ({
    category: row.categories?.name ?? "Category",
    budget: Number(row.amount),
    spent: Number(categoryRows.find((cat) => cat.category_id === row.category_id)?.total ?? 0),
  }));

  return {
    summary: {
      balance: Number(balanceRes.data ?? 0),
      income: current.income,
      expenses: current.expense,
      savings: current.income - current.expense,
    },
    series,
    categories,
    budgets,
    recent: (recentRes.data ?? []) as unknown as Transaction[],
  };
}

interface BudgetDetailRow {
  id: string;
  category_id: string;
  amount: number | string;
  categories: { name: string; color: string } | null;
}

/** Budgets for one month with what has been spent in each category. Null if a query fails. */
export async function getBudgetItems(supabase: SupabaseClient, ym: YearMonth): Promise<BudgetRowItem[] | null> {
  const range = monthRange(ym);
  const [budgetRes, totalsRes] = await Promise.all([
    supabase.from("budgets").select("id,category_id,amount,categories(name,color)").eq("month", range.from),
    supabase.rpc("category_totals", { p_from: range.from, p_to: range.to }),
  ]);
  if (budgetRes.error || totalsRes.error) return null;

  const totals = (totalsRes.data ?? []) as CategoryRow[];
  return ((budgetRes.data ?? []) as unknown as BudgetDetailRow[])
    .map((row) => ({
      id: row.id,
      categoryId: row.category_id,
      name: row.categories?.name ?? "Category",
      color: row.categories?.color ?? "#64748B",
      budget: Number(row.amount),
      spent: Number(totals.find((item) => item.category_id === row.category_id)?.total ?? 0),
    }))
    .sort((a, b) => a.name.localeCompare(b.name));
}


export function toAlerts(items: BudgetRowItem[]): BudgetAlert[] {
  return items
    .filter((item) => item.spent / item.budget >= BUDGET_WARNING_RATIO)
    .sort((a, b) => b.spent / b.budget - a.spent / a.budget)
    .map(({ name, budget, spent }) => ({ name, budget, spent }));
}
