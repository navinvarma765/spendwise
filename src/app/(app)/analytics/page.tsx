import {
  AnalyticsControls,
  CategoryBreakdown,
  ChangeText,
  MonthlyTable,
  Panel,
  ReportStat,
  TopExpenses,
} from "@/components/analytics/ReportParts";
import { GroupedBars, TrendLines } from "@/components/analytics/Charts";
import { getMonthlyReport, getYearlyReport, pctChange, savingsRate, type Totals } from "@/lib/analytics";
import { formatINR } from "@/lib/format";
import { monthKey, monthLabel, parseMonth, shiftMonth } from "@/lib/months";
import { getServerYearMonth } from "@/lib/now";
import { createClient } from "@/lib/supabase/server";

type SearchParams = { view?: string; month?: string; year?: string };

function parseYear(param: string | undefined, currentYear: number): number {
  const year = /^\d{4}$/.test(param ?? "") ? Number(param) : currentYear;
  return Math.min(Math.max(year, 2000), currentYear);
}

function Stats({ current, previous, compareLabel }: { current: Totals; previous: Totals; compareLabel: string }) {
  const savings = current.income - current.expense;
  const rate = savingsRate(current.income, current.expense);
  return (
    <section aria-label="Summary" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <ReportStat label="Income" value={formatINR(current.income)}>
        <ChangeText change={pctChange(current.income, previous.income)} goodWhen="up" compareLabel={compareLabel} />
      </ReportStat>
      <ReportStat label="Expenses" value={formatINR(current.expense)}>
        <ChangeText change={pctChange(current.expense, previous.expense)} goodWhen="down" compareLabel={compareLabel} />
      </ReportStat>
      <ReportStat label="Savings" value={formatINR(savings)} negative={savings < 0}>
        <ChangeText
          change={pctChange(savings, previous.income - previous.expense)}
          goodWhen="up"
          compareLabel={compareLabel}
        />
      </ReportStat>
      <ReportStat label="Savings rate" value={rate === null ? "No income" : `${rate.toFixed(0)}%`} negative={rate !== null && rate < 0}>
        <span className="text-xs text-gray-500">Share of income you kept</span>
      </ReportStat>
    </section>
  );
}

function ErrorCard() {
  return (
    <div className="card p-8 text-center" role="alert">
      <h1 className="text-lg font-semibold">Could not load analytics</h1>
      <p className="mt-2 text-sm text-gray-400">
        Refresh the page to try again. If it keeps failing, check that all five SQL migrations were run in Supabase.
      </p>
    </div>
  );
}

function EmptyReport({ period }: { period: string }) {
  return (
    <div className="card px-4 py-14 text-center">
      <p className="font-medium">No transactions in {period}</p>
      <p className="mt-1 text-sm text-gray-400">Add income or expenses on the Transactions page and your report will appear here.</p>
    </div>
  );
}

export default async function AnalyticsPage({ searchParams }: { searchParams: SearchParams }) {
  const supabase = createClient();
  const now = getServerYearMonth();
  const view = searchParams.view === "yearly" ? "yearly" : "monthly";
  const selected = parseMonth(searchParams.month, now);
  const year = parseYear(searchParams.year, now.year);

  const monthlyHref = `/analytics?view=monthly${view === "yearly" && year < now.year ? `&month=${year}-12` : ""}`;
  const yearlyHref = `/analytics?view=yearly&year=${view === "monthly" ? selected.year : year}`;

  if (view === "yearly") {
    const report = await getYearlyReport(supabase, year);
    const controls = (
      <AnalyticsControls
        view="yearly"
        periodLabel={String(year)}
        prevHref={`/analytics?view=yearly&year=${year - 1}`}
        nextHref={year < now.year ? `/analytics?view=yearly&year=${year + 1}` : null}
        monthlyHref={monthlyHref}
        yearlyHref={yearlyHref}
      />
    );
    if (!report) return <div className="space-y-6">{controls}<ErrorCard /></div>;
    const empty = report.current.income === 0 && report.current.expense === 0;

    return (
      <div className="space-y-6">
        {controls}
        {empty ? (
          <EmptyReport period={String(year)} />
        ) : (
          <>
            <Stats current={report.current} previous={report.previous} compareLabel={`vs ${year - 1}`} />
            <Panel title="Income vs expenses by month">
              <GroupedBars
                label={`Income and expenses for each month of ${year}`}
                data={report.months}
                series={[
                  { key: "income", name: "Income", color: "rgb(var(--c-inc))" },
                  { key: "expense", name: "Expenses", color: "rgb(var(--c-exp))" },
                ]}
              />
            </Panel>
            <div className="grid gap-6 xl:grid-cols-5">
              <Panel title="Category trends" className="xl:col-span-3">
                {report.trendSeries.length === 0 ? (
                  <p className="py-12 text-center text-sm text-gray-400">No expenses to chart this year.</p>
                ) : (
                  <TrendLines label={`Monthly spending in your top categories for ${year}`} data={report.trendData} series={report.trendSeries} />
                )}
              </Panel>
              <Panel title="Where the money went" className="xl:col-span-2">
                <CategoryBreakdown rows={report.categories} />
              </Panel>
            </div>
            <div className="grid gap-6 xl:grid-cols-3">
              <Panel title="Highlights">
                <dl className="space-y-4 text-sm">
                  <div>
                    <dt className="text-gray-400">Highest spending month</dt>
                    <dd className="mt-0.5 font-medium">
                      {report.highestSpendMonth ? `${report.highestSpendMonth.label}, ${formatINR(report.highestSpendMonth.expense)}` : "None yet"}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-gray-400">Best savings month</dt>
                    <dd className="mt-0.5 font-medium">
                      {report.bestSavingsMonth ? `${report.bestSavingsMonth.label}, ${formatINR(report.bestSavingsMonth.savings)}` : "None yet"}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-gray-400">Average monthly spending</dt>
                    <dd className="mt-0.5 font-medium">{formatINR(report.averageMonthlyExpense)}</dd>
                  </div>
                </dl>
              </Panel>
              <Panel title="Month by month" className="xl:col-span-2">
                <MonthlyTable rows={report.months} />
              </Panel>
            </div>
          </>
        )}
      </div>
    );
  }

  const report = await getMonthlyReport(supabase, selected);
  const prev = shiftMonth(selected, -1);
  const isLatest = monthKey(selected) >= monthKey(now);
  const controls = (
    <AnalyticsControls
      view="monthly"
      periodLabel={monthLabel(selected)}
      prevHref={`/analytics?view=monthly&month=${monthKey(prev)}`}
      nextHref={isLatest ? null : `/analytics?view=monthly&month=${monthKey(shiftMonth(selected, 1))}`}
      monthlyHref={monthlyHref}
      yearlyHref={yearlyHref}
    />
  );
  if (!report) return <div className="space-y-6">{controls}<ErrorCard /></div>;
  const empty = report.current.income === 0 && report.current.expense === 0;

  return (
    <div className="space-y-6">
      {controls}
      {empty ? (
        <EmptyReport period={monthLabel(selected)} />
      ) : (
        <>
          <Stats current={report.current} previous={report.previous} compareLabel="vs last month" />
          <div className="grid gap-6 xl:grid-cols-5">
            <Panel title="Daily spending" className="xl:col-span-3">
              <GroupedBars
                label={`Expenses for each day of ${monthLabel(selected)}`}
                data={report.days}
                series={[{ key: "expense", name: "Expenses", color: "rgb(var(--c-exp))" }]}
              />
            </Panel>
            <Panel title={`${monthLabel(prev)} vs ${monthLabel(selected)}`} className="xl:col-span-2">
              <GroupedBars
                label="Income and expenses compared with last month"
                data={[
                  { label: "Income", previous: report.previous.income, current: report.current.income },
                  { label: "Expenses", previous: report.previous.expense, current: report.current.expense },
                ]}
                series={[
                  { key: "previous", name: monthLabel(prev), color: "rgb(var(--c-g500))" },
                  { key: "current", name: monthLabel(selected), color: "rgb(var(--c-acc))" },
                ]}
              />
            </Panel>
          </div>
          <div className="grid gap-6 xl:grid-cols-5">
            <Panel title="Spending by category" className="xl:col-span-3">
              <CategoryBreakdown rows={report.categories} compareLabel="vs last month" />
            </Panel>
            <Panel title="Biggest expenses" className="xl:col-span-2">
              <TopExpenses items={report.topExpenses} />
            </Panel>
          </div>
        </>
      )}
    </div>
  );
}
