"use client";

import { useState } from "react";
import clsx from "clsx";
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { MonthlyPoint } from "@/lib/types";
import { formatCompactINR, formatINR } from "@/lib/format";

const RANGES = [
  { label: "6 months", count: 6 },
  { label: "12 months", count: 12 },
];

export function SpendingOverview({ data }: { data: MonthlyPoint[] }) {
  const [range, setRange] = useState(6);
  const visible = data.slice(-range);

  return (
    <section className="card h-full p-5" aria-label="Spending overview">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold">Spending overview</h2>
          <div className="mt-1 flex items-center gap-4 text-xs text-gray-400">
            <span className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-income" /> Income
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-expense" /> Expenses
            </span>
          </div>
        </div>
        <div className="flex rounded-xl border border-white/10 p-0.5" role="group" aria-label="Chart range">
          {RANGES.map(({ label, count }) => (
            <button
              key={count}
              type="button"
              onClick={() => setRange(count)}
              aria-pressed={range === count}
              className={clsx(
                "rounded-lg px-3 py-1 text-xs font-medium transition-colors",
                range === count ? "bg-white/10 text-white" : "text-gray-400 hover:text-white"
              )}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-4 h-72">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={visible} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
            <CartesianGrid vertical={false} />
            <XAxis dataKey="month" tick={{ fontSize: 12 }} axisLine={false} tickLine={false} />
            <YAxis tickFormatter={formatCompactINR} tick={{ fontSize: 12 }} axisLine={false} tickLine={false} width={52} />
            <Tooltip
              formatter={(value, name) => [formatINR(Number(value)), String(name)]}
              contentStyle={{
                background: "rgb(var(--c-side))",
                border: "1px solid rgb(var(--c-tx) / 0.12)",
                borderRadius: 12,
                color: "rgb(var(--c-tx))",
              }}
              labelStyle={{ color: "rgb(var(--c-tx))" }}
              cursor={{ stroke: "rgb(var(--c-tx) / 0.15)" }}
            />
            <Line type="monotone" dataKey="income" name="Income" stroke="rgb(var(--c-inc))" strokeWidth={2.5} dot={false} />
            <Line type="monotone" dataKey="expense" name="Expenses" stroke="rgb(var(--c-exp))" strokeWidth={2.5} dot={false} />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
}
