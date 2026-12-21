import { redirect } from "next/navigation";
import { BudgetsClient } from "@/components/budgets/BudgetsClient";
import { getBudgetItems } from "@/lib/data";
import { monthLabel, monthRange, parseMonth, shiftMonth } from "@/lib/months";
import { getServerYearMonth } from "@/lib/now";
import { createClient } from "@/lib/supabase/server";
import type { Category } from "@/lib/types";

export default async function BudgetsPage({ searchParams }: { searchParams: { month?: string } }) {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const selected = parseMonth(searchParams.month, getServerYearMonth());
  const { from } = monthRange(selected);
  const previousFrom = monthRange(shiftMonth(selected, -1)).from;

  const [items, categoriesRes, previousRes] = await Promise.all([
    getBudgetItems(supabase, selected),
    supabase.from("categories").select("id,name,type,color").eq("type", "expense").order("name"),
    supabase.from("budgets").select("category_id,amount").eq("month", previousFrom),
  ]);

  if (!items || categoriesRes.error || previousRes.error) {
    return (
      <div className="card p-8 text-center" role="alert">
        <h1 className="text-lg font-semibold">Could not load budgets</h1>
        <p className="mt-2 text-sm text-gray-400">Refresh the page to try again.</p>
      </div>
    );
  }

  return (
    <BudgetsClient
      userId={user.id}
      monthStart={from}
      monthName={monthLabel(selected)}
      items={items}
      expenseCategories={(categoriesRes.data ?? []) as Category[]}
      previous={(previousRes.data ?? []).map((row) => ({ category_id: row.category_id as string, amount: Number(row.amount) }))}
    />
  );
}
