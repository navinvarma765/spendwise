import { redirect } from "next/navigation";
import { TransactionsClient } from "@/components/transactions/TransactionsClient";
import { TRANSACTION_COLUMNS } from "@/lib/data";
import { escapeLike, filtersToSearch, parseFilters } from "@/lib/filters";
import { createClient } from "@/lib/supabase/server";
import type { Category, Transaction } from "@/lib/types";

const PAGE_SIZE = 15;

export default async function TransactionsPage({
  searchParams,
}: {
  searchParams: Record<string, string | string[] | undefined>;
}) {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const filters = parseFilters(searchParams);
  const rangeFrom = (filters.page - 1) * PAGE_SIZE;

  let query = supabase
    .from("transactions")
    .select(TRANSACTION_COLUMNS, { count: "exact" })
    .order("transaction_date", { ascending: false })
    .order("created_at", { ascending: false })
    .range(rangeFrom, rangeFrom + PAGE_SIZE - 1);
  if (filters.q) query = query.ilike("title", `%${escapeLike(filters.q)}%`);
  if (filters.type) query = query.eq("type", filters.type);
  if (filters.category) query = query.eq("category_id", filters.category);
  if (filters.from) query = query.gte("transaction_date", filters.from);
  if (filters.to) query = query.lte("transaction_date", filters.to);

  const [txRes, catRes] = await Promise.all([
    query,
    supabase.from("categories").select("id,name,type,color").order("name"),
  ]);

  // The page number can point past the end after deleting the last item on a page.
  if (txRes.error && filters.page > 1) redirect(`/transactions${filtersToSearch({ ...filters, page: 1 })}`);
  if (!txRes.error && (txRes.data?.length ?? 0) === 0 && filters.page > 1) {
    redirect(`/transactions${filtersToSearch({ ...filters, page: 1 })}`);
  }

  if (txRes.error || catRes.error) {
    return (
      <div className="card p-8 text-center" role="alert">
        <h1 className="text-lg font-semibold">Could not load transactions</h1>
        <p className="mt-2 text-sm text-gray-400">Refresh the page to try again.</p>
      </div>
    );
  }

  return (
    <TransactionsClient
      userId={user.id}
      transactions={(txRes.data ?? []) as unknown as Transaction[]}
      categories={(catRes.data ?? []) as Category[]}
      total={txRes.count ?? 0}
      pageSize={PAGE_SIZE}
      filters={filters}
    />
  );
}
