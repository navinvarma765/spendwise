"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatCompactINR, formatINR } from "@/lib/format";

export interface ChartSeries {
  key: string;
  name: string;
  color: string;
}

type Row = Record<string, string | number>;

const tooltipProps = {
  formatter: (value: unknown, name: unknown) => [formatINR(Number(value)), String(name)] as [string, string],
  contentStyle: {
    background: "rgb(var(--c-side))",
    border: "1px solid rgb(var(--c-tx) / 0.12)",
    borderRadius: 12,
    color: "rgb(var(--c-tx))",
  },
  labelStyle: { color: "rgb(var(--c-tx))" },
};

function Legend({ series }: { series: ChartSeries[] }) {
  return (
    <ul className="mb-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-gray-400">
      {series.map((item) => (
        <li key={item.key} className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full" style={{ background: item.color }} />
          {item.name}
        </li>
      ))}
    </ul>
  );
}

export function GroupedBars({ data, series, label }: { data: Row[]; series: ChartSeries[]; label: string }) {
  return (
    <div role="img" aria-label={label}>
      <Legend series={series} />
      <div className="h-72">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: 0 }} barGap={3}>
            <CartesianGrid vertical={false} />
            <XAxis dataKey="label" tick={{ fontSize: 12 }} axisLine={false} tickLine={false} interval="preserveStartEnd" />
            <YAxis tickFormatter={formatCompactINR} tick={{ fontSize: 12 }} axisLine={false} tickLine={false} width={52} />
            <Tooltip {...tooltipProps} cursor={{ fill: "rgb(var(--c-tx) / 0.05)" }} />
            {series.map((item) => (
              <Bar key={item.key} dataKey={item.key} name={item.name} fill={item.color} radius={[4, 4, 0, 0]} maxBarSize={36} />
            ))}
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

export function TrendLines({ data, series, label }: { data: Row[]; series: ChartSeries[]; label: string }) {
  return (
    <div role="img" aria-label={label}>
      <Legend series={series} />
      <div className="h-72">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
            <CartesianGrid vertical={false} />
            <XAxis dataKey="label" tick={{ fontSize: 12 }} axisLine={false} tickLine={false} />
            <YAxis tickFormatter={formatCompactINR} tick={{ fontSize: 12 }} axisLine={false} tickLine={false} width={52} />
            <Tooltip {...tooltipProps} cursor={{ stroke: "rgb(var(--c-tx) / 0.15)" }} />
            {series.map((item) => (
              <Line key={item.key} type="monotone" dataKey={item.key} name={item.name} stroke={item.color} strokeWidth={2.5} dot={false} />
            ))}
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
