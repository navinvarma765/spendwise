import { Landmark, TrendingDown, TrendingUp, Wallet } from "lucide-react";
import type { Summary } from "@/lib/types";
import { formatINR } from "@/lib/format";

export function SummaryCards({ summary, monthName }: { summary: Summary; monthName: string }) {
  const cards = [
    { label: "Total balance", note: "All time", value: summary.balance, icon: Wallet, tint: "bg-accent/15 text-accent-text" },
    { label: "Total income", note: monthName, value: summary.income, icon: TrendingUp, tint: "bg-green-500/15 text-income" },
    { label: "Total expenses", note: monthName, value: summary.expenses, icon: TrendingDown, tint: "bg-red-500/15 text-expense" },
    { label: "Savings", note: `Income minus expenses, ${monthName}`, value: summary.savings, icon: Landmark, tint: "bg-purple-500/15 text-purple-400" },
  ];

  return (
    <section aria-label="Financial summary" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {cards.map(({ label, note, value, icon: Icon, tint }) => (
        <div key={label} className="card flex items-center gap-4 p-5">
          <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${tint}`}>
            <Icon className="h-6 w-6" aria-hidden />
          </span>
          <div className="min-w-0">
            <p className="text-sm text-gray-400">{label}</p>
            <p className={`truncate text-2xl font-semibold tracking-tight ${value < 0 ? "text-expense" : ""}`}>
              {formatINR(value)}
            </p>
            <p className="truncate text-xs text-gray-500">{note}</p>
          </div>
        </div>
      ))}
    </section>
  );
}
