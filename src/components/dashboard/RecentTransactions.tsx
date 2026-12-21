import Link from "next/link";
import { ArrowDownLeft, ArrowUpRight } from "lucide-react";
import type { Transaction } from "@/lib/types";
import { formatINR, formatShortDate } from "@/lib/format";

export function RecentTransactions({ items }: { items: Transaction[] }) {
  return (
    <section className="card h-full p-5" aria-label="Recent transactions">
      <div className="flex items-center justify-between">
        <h2 className="text-base font-semibold">Recent transactions</h2>
        <Link href="/transactions" className="text-sm text-accent-text hover:underline">
          View all
        </Link>
      </div>

      {items.length === 0 ? (
        <p className="py-10 text-center text-sm text-gray-400">
          No transactions yet. Add your first income or expense from the Transactions page.
        </p>
      ) : (
        <ul className="mt-3 divide-y divide-white/5">
          {items.map((tx) => {
            const isIncome = tx.type === "income";
            return (
              <li key={tx.id} className="flex items-center gap-3 py-3">
                <span
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                    isIncome ? "bg-green-500/15 text-income" : "bg-red-500/15 text-expense"
                  }`}
                >
                  {isIncome ? (
                    <ArrowDownLeft className="h-5 w-5" aria-label="Income" />
                  ) : (
                    <ArrowUpRight className="h-5 w-5" aria-label="Expense" />
                  )}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{tx.title}</p>
                  <p className="text-xs text-gray-400">
                    {tx.categories?.name ?? "Uncategorised"} · {formatShortDate(tx.transaction_date)}
                  </p>
                </div>
                <span className={`text-sm font-semibold ${isIncome ? "text-income" : "text-expense"}`}>
                  {isIncome ? "+" : "-"}
                  {formatINR(tx.amount)}
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
