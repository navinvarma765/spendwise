import assert from "node:assert/strict";
import { test } from "node:test";
import { getMonthlyReport, getYearlyReport, pctChange, savingsRate } from "../src/lib/analytics";

const ok = (data: unknown) => ({ data, error: null });
const chain = (data: unknown) => {
  const q: any = { select: () => q, eq: () => q, gte: () => q, lte: () => q, order: () => q, limit: () => Promise.resolve(ok(data)) };
  return q;
};
const fake = (rpcs: Record<string, (a: any) => unknown>) =>
  ({ rpc: (n: string, a: any) => Promise.resolve(ok(rpcs[n](a))), from: () => chain([]) }) as any;

const check = (condition: boolean, message: string) => assert.ok(condition, message);

test("analytics reports compute correct totals, changes and trends", async () => {
  // Monthly: Dec 2026 vs Nov 2026
  const m = await getMonthlyReport(fake({
    monthly_totals: () => [
      { month: "2026-11-01", income: "80000", expense: "40000" },
      { month: "2026-12-01", income: "85000", expense: "42350.50" },
    ],
    category_totals: (a) => a.p_from === "2026-12-01"
      ? [{ category_id: "a", name: "Food", color: "#F97316", total: 30000 }, { category_id: null, name: "Uncategorised", color: "#64748B", total: 12350.5 }]
      : [{ category_id: "a", name: "Food", color: "#F97316", total: 20000 }],
    daily_totals: () => [{ day: "2026-12-05", income: 0, expense: 100 }, { day: "2026-12-31", income: 0, expense: 50 }],
  }), { year: 2026, month: 12 });
  check(!!m, "monthly report returns data");
  check(m!.current.expense === 42350.5 && m!.previous.income === 80000, "current/previous split by month");
  check(m!.days.length === 31 && m!.days[4].expense === 100 && m!.days[30].expense === 50 && m!.days[0].expense === 0, "31 days filled, gaps are zero");
  check(m!.categories[0].change === 50, "Food +50% vs last month");
  check(m!.categories[1].change === null && m!.categories[1].key === "none", "uncategorised has no earlier data");
  check(Math.round(m!.categories[0].share) === 71, "category share of total expenses");

  // Feb has 28 days in 2027
  const feb = await getMonthlyReport(fake({ monthly_totals: () => [], category_totals: () => [], daily_totals: () => [] }), { year: 2027, month: 2 });
  check(feb!.days.length === 28, "February 2027 has 28 days");

  // Yearly
  const y = await getYearlyReport(fake({
    monthly_totals: (a) => a.p_from.startsWith("2026")
      ? [{ month: "2026-01-01", income: 50000, expense: 20000 }, { month: "2026-03-01", income: 60000, expense: 45000 }]
      : [{ month: "2025-05-01", income: 90000, expense: 30000 }],
    category_totals: () => [{ category_id: "a", name: "Food", color: "#F97316", total: 40000 }, { category_id: "b", name: "Bills", color: "#EF4444", total: 25000 }],
    category_monthly_totals: () => [
      { month: "2026-01-01", category_id: "a", name: "Food", color: "#F97316", total: 15000 },
      { month: "2026-03-01", category_id: "a", name: "Food", color: "#F97316", total: 25000 },
      { month: "2026-03-01", category_id: "b", name: "Bills", color: "#EF4444", total: 25000 },
    ],
  }), 2026);
  check(!!y, "yearly report returns data");
  check(y!.current.income === 110000 && y!.previous.income === 90000, "year totals vs previous year");
  check(y!.months.length === 12 && y!.months[2].savings === 15000, "12 months, March savings 15000");
  check(y!.highestSpendMonth!.label === "Mar" && y!.bestSavingsMonth!.label === "Jan", "highest spend Mar, best savings Jan (30000)");
  check(y!.averageMonthlyExpense === 32500, "average over active months only");
  check(y!.trendSeries.length === 2 && y!.trendData[2].c0 === 25000 && y!.trendData[1].c0 === 0, "trend data per top category");

  // Errors surface as null
  const bad = await getYearlyReport({ rpc: () => Promise.resolve({ data: null, error: { message: "x" } }) } as any, 2026);
  check(bad === null, "query error returns null");

  check(pctChange(5, 0) === null && pctChange(150, 100) === 50, "pctChange edge cases");
  check(savingsRate(0, 10) === null && savingsRate(100, 60) === 40, "savingsRate edge cases");
});
