import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import clsx from "clsx";
import { formatFullDate, formatINR } from "@/lib/format";
import type { BreakdownRow } from "@/lib/analytics";
import type { Transaction } from "@/lib/types";

export function ChangeText({ change, goodWhen, compareLabel }: { change: number | null; goodWhen: "up" | "down"; compareLabel: string }) {
  if (change === null) return <span className="text-xs text-gray-500">No earlier data to compare</span>;
  if (Math.abs(change) < 0.5) return <span className="text-xs text-gray-500">No change {compareLabel}</span>;
  const up = change > 0;
  const good = up === (goodWhen === "up");
  return (
    <span className={clsx("text-xs font-medium", good ? "text-income" : "text-expense")}>
      {up ? "▲" : "▼"} {Math.abs(change).toFixed(0)}% {compareLabel}
    </span>
  );
}

export function ReportStat({
  label,
  value,
  negative,
  children,
}: {
  label: string;
  value: string;
  negative?: boolean;
  children?: React.ReactNode;
}) {
  return (
    <div className="card p-5">
      <p className="text-sm text-gray-400">{label}</p>
      <p className={clsx("mt-1 truncate text-2xl font-semibold tracking-tight", negative && "text-expense")}>{value}</p>
      <div className="mt-1 min-h-[1rem]">{children}</div>
    </div>
  );
}

export function Panel({ title, children, className }: { title: string; children: React.ReactNode; className?: string }) {
  return (
    <section className={clsx("card p-5", className)} aria-label={title}>
      <h2 className="mb-3 text-base font-semibold">{title}</h2>
      {children}
    </section>
  );
}

export function CategoryBreakdown({ rows, compareLabel }: { rows: BreakdownRow[]; compareLabel?: string }) {
  if (rows.length === 0) return <p className="py-8 text-center text-sm text-gray-400">No expenses in this period.</p>;
  return (
    <ul className="space-y-4">
      {rows.map((row) => (
        <li key={row.key}>
          <div className="flex items-center justify-between gap-3 text-sm">
            <span className="flex min-w-0 items-center gap-2 font-medium">
              <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: row.color }} aria-hidden />
              <span className="truncate">{row.name}</span>
            </span>
            <span className="shrink-0 text-gray-300">
              {formatINR(row.value)} <span className="text-gray-500">· {row.share.toFixed(0)}%</span>
            </span>
          </div>
          <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-white/10">
            <div className="h-full rounded-full" style={{ width: `${Math.min(100, row.share)}%`, background: row.color }} />
          </div>
          {compareLabel && (
            <div className="mt-1">
              <ChangeText change={row.change} goodWhen="down" compareLabel={compareLabel} />
            </div>
          )}
        </li>
      ))}
    </ul>
  );
}

export function TopExpenses({ items }: { items: Transaction[] }) {
  if (items.length === 0) return <p className="py-8 text-center text-sm text-gray-400">No expenses in this period.</p>;
  return (
    <ol className="divide-y divide-white/5">
      {items.map((tx, index) => (
        <li key={tx.id} className="flex items-center gap-3 py-3">
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white/5 text-xs text-gray-400">{index + 1}</span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium">{tx.title}</p>
            <p className="truncate text-xs text-gray-400">
              {tx.categories?.name ?? "Uncategorised"} · {formatFullDate(tx.transaction_date)}
            </p>
          </div>
          <span className="text-sm font-semibold text-expense">{formatINR(tx.amount)}</span>
        </li>
      ))}
    </ol>
  );
}

export function MonthlyTable({ rows }: { rows: { label: string; income: number; expense: number; savings: number }[] }) {
  const total = rows.reduce(
    (sum, row) => ({ income: sum.income + row.income, expense: sum.expense + row.expense, savings: sum.savings + row.savings }),
    { income: 0, expense: 0, savings: 0 }
  );
  const cell = "px-3 py-2.5 text-right";
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[480px] text-sm">
        <thead>
          <tr className="border-b border-white/10 text-gray-400">
            <th className="px-3 py-2.5 text-left font-medium">Month</th>
            <th className={clsx(cell, "font-medium")}>Income</th>
            <th className={clsx(cell, "font-medium")}>Expenses</th>
            <th className={clsx(cell, "font-medium")}>Savings</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-white/5">
          {rows.map((row) => (
            <tr key={row.label}>
              <td className="px-3 py-2.5">{row.label}</td>
              <td className={cell}>{formatINR(row.income)}</td>
              <td className={cell}>{formatINR(row.expense)}</td>
              <td className={clsx(cell, row.savings < 0 && "text-expense")}>{formatINR(row.savings)}</td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr className="border-t border-white/10 font-semibold">
            <td className="px-3 py-2.5">Total</td>
            <td className={cell}>{formatINR(total.income)}</td>
            <td className={cell}>{formatINR(total.expense)}</td>
            <td className={clsx(cell, total.savings < 0 && "text-expense")}>{formatINR(total.savings)}</td>
          </tr>
        </tfoot>
      </table>
    </div>
  );
}

interface ControlsProps {
  view: "monthly" | "yearly";
  periodLabel: string;
  prevHref: string;
  nextHref: string | null; // null when already at the latest period
  monthlyHref: string;
  yearlyHref: string;
}

export function AnalyticsControls({ view, periodLabel, prevHref, nextHref, monthlyHref, yearlyHref }: ControlsProps) {
  const arrow = "rounded-lg p-1.5 text-gray-300 hover:bg-white/5";
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div>
        <h1 className="text-xl font-semibold">Analytics</h1>
        <p className="text-sm text-gray-400">Reports for {periodLabel}.</p>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex rounded-xl border border-white/10 p-0.5" role="group" aria-label="Report type">
          {(
            [
              ["monthly", "Monthly", monthlyHref],
              ["yearly", "Yearly", yearlyHref],
            ] as const
          ).map(([value, label, href]) => (
            <Link
              key={value}
              href={href}
              aria-current={view === value ? "page" : undefined}
              className={clsx(
                "rounded-lg px-3.5 py-1.5 text-sm font-medium transition-colors",
                view === value ? "bg-white/10 text-white" : "text-gray-400 hover:text-white"
              )}
            >
              {label}
            </Link>
          ))}
        </div>
        <div className="flex items-center gap-1 rounded-xl border border-white/10 bg-surface-card px-1 py-1">
          <Link href={prevHref} className={arrow} aria-label={view === "monthly" ? "Previous month" : "Previous year"}>
            <ChevronLeft className="h-4 w-4" />
          </Link>
          <span className="min-w-[8.5rem] text-center text-sm font-medium">{periodLabel}</span>
          {nextHref ? (
            <Link href={nextHref} className={arrow} aria-label={view === "monthly" ? "Next month" : "Next year"}>
              <ChevronRight className="h-4 w-4" />
            </Link>
          ) : (
            <span className={clsx(arrow, "cursor-not-allowed opacity-30")} aria-hidden>
              <ChevronRight className="h-4 w-4" />
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
