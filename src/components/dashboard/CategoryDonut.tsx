"use client";

import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import type { CategorySpend } from "@/lib/types";
import { formatINR } from "@/lib/format";

export function CategoryDonut({ data }: { data: CategorySpend[] }) {
  const total = data.reduce((sum, item) => sum + item.value, 0);

  return (
    <section className="card h-full p-5" aria-label="Expense categories">
      <h2 className="text-base font-semibold">Expense categories</h2>

      {total === 0 ? (
        <p className="py-16 text-center text-sm text-gray-400">No expenses this month yet.</p>
      ) : (
        <>
          <div className="relative mt-4 h-52">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={data} dataKey="value" nameKey="name" innerRadius={62} outerRadius={88} paddingAngle={3} stroke="none">
                  {data.map((item) => (
                    <Cell key={item.name} fill={item.color} />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(value, name) => [formatINR(Number(value)), String(name)]}
                  contentStyle={{
                    background: "rgb(var(--c-side))",
                    border: "1px solid rgb(var(--c-tx) / 0.12)",
                    borderRadius: 12,
                  }}
                  itemStyle={{ color: "rgb(var(--c-tx))" }}
                />
              </PieChart>
            </ResponsiveContainer>
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-xs text-gray-400">Spent</span>
              <span className="text-lg font-semibold">{formatINR(total)}</span>
            </div>
          </div>

          <ul className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
            {data.map((item) => (
              <li key={item.name} className="flex items-center justify-between gap-2">
                <span className="flex min-w-0 items-center gap-2 text-gray-300">
                  <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: item.color }} />
                  <span className="truncate">{item.name}</span>
                </span>
                <span className="text-gray-400">{Math.round((item.value / total) * 100)}%</span>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
