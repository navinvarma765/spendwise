import Link from "next/link";
import { AlertTriangle } from "lucide-react";
import { BUDGET_WARNING_RATIO } from "@/lib/budget-rules";
import type { BudgetItem } from "@/lib/types";
import { formatINR } from "@/lib/format";


export function BudgetOverview({ items, monthParam }: { items: BudgetItem[]; monthParam: string }) {
  const href = `/budgets?month=${monthParam}`;
  return (
    <section className="card h-full p-5" aria-label="Budget overview">
      <div className="flex items-center justify-between">
        <h2 className="text-base font-semibold">Budget overview</h2>
        <Link href={href} className="text-sm text-accent-text hover:underline">
          Manage
        </Link>
      </div>

      {items.length === 0 ? (
        <p className="py-10 text-center text-sm text-gray-400">
          No budgets for this month yet.{" "}
          <Link href={href} className="text-accent-text hover:underline">
            Create one
          </Link>{" "}
          to track your limits.
        </p>
      ) : (
        <ul className="mt-4 space-y-4">
          {items.map((item) => {
            const ratio = item.spent / item.budget;
            const over = ratio > 1;
            const warning = !over && ratio >= BUDGET_WARNING_RATIO;
            const remaining = item.budget - item.spent;
            const barColor = over ? "bg-expense" : warning ? "bg-orange-400" : "bg-income";

            return (
              <li key={item.category}>
                <div className="flex items-center justify-between text-sm">
                  <span className="flex items-center gap-1.5 font-medium">
                    {item.category}
                    {(over || warning) && (
                      <AlertTriangle
                        className={`h-3.5 w-3.5 ${over ? "text-expense" : "text-orange-400"}`}
                        aria-label={over ? "Over budget" : "Close to limit"}
                      />
                    )}
                  </span>
                  <span className="text-gray-400">
                    {formatINR(item.spent)} / {formatINR(item.budget)}
                  </span>
                </div>
                <div
                  className="mt-2 h-2 overflow-hidden rounded-full bg-white/10"
                  role="progressbar"
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={Math.min(100, Math.round(ratio * 100))}
                  aria-label={`${item.category} budget used`}
                >
                  <div className={`h-full rounded-full ${barColor}`} style={{ width: `${Math.min(100, ratio * 100)}%` }} />
                </div>
                <p className={`mt-1 text-xs ${over ? "text-expense" : "text-gray-500"}`}>
                  {over ? `${formatINR(Math.abs(remaining))} over budget` : `${formatINR(remaining)} left`}
                </p>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
