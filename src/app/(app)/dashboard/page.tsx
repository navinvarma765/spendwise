import { SummaryCards } from "@/components/dashboard/SummaryCards";
import { SpendingOverview } from "@/components/dashboard/SpendingOverview";
import { BudgetOverview } from "@/components/dashboard/BudgetOverview";
import { CategoryDonut } from "@/components/dashboard/CategoryDonut";
import { RecentTransactions } from "@/components/dashboard/RecentTransactions";
import { getDashboardData } from "@/lib/data";
import { monthKey, monthLabel, parseMonth } from "@/lib/months";
import { getServerYearMonth } from "@/lib/now";
import { createClient } from "@/lib/supabase/server";

export default async function DashboardPage({ searchParams }: { searchParams: { month?: string } }) {
  const selected = parseMonth(searchParams.month, getServerYearMonth());
  const data = await getDashboardData(createClient(), selected);

  if (!data) {
    return (
      <div className="card p-8 text-center" role="alert">
        <h1 className="text-lg font-semibold">Could not load your dashboard</h1>
        <p className="mt-2 text-sm text-gray-400">
          Refresh the page to try again. If it keeps failing, check that all four SQL migrations were run in Supabase.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <SummaryCards summary={data.summary} monthName={monthLabel(selected)} />
      <div className="grid gap-6 xl:grid-cols-3">
        <div className="xl:col-span-2">
          <SpendingOverview data={data.series} />
        </div>
        <BudgetOverview items={data.budgets} monthParam={monthKey(selected)} />
      </div>
      <div className="grid gap-6 xl:grid-cols-5">
        <div className="xl:col-span-2">
          <CategoryDonut data={data.categories} />
        </div>
        <div className="xl:col-span-3">
          <RecentTransactions items={data.recent} />
        </div>
      </div>
    </div>
  );
}
