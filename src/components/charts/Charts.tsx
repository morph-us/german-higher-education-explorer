"use client";

import {
  Area,
  AreaChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ReferenceDot,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { CHART } from "@/lib/constants";
import { formatNumber, formatPct } from "@/lib/formatters";

type Row = Record<string, string | number | boolean | null | undefined>;

function tooltipValue(value: unknown, name?: unknown) {
  const label = String(name ?? "");
  if (value == null || value === "") return ["No data", label];
  const n = Number(value);
  if (
    label.toLowerCase().includes("share") ||
    label.toLowerCase().includes("%") ||
    label.toLowerCase().includes("index")
  ) {
    return [formatPct(n), label];
  }
  return [formatNumber(n), label];
}

export function EnrollmentLineChart({
  data,
  series,
  xKey = "semester",
  markPeak,
  markLatest,
}: {
  data: Row[];
  series: Array<{ key: string; label: string; color: string; dashed?: boolean }>;
  xKey?: string;
  markPeak?: { x: string; y: number } | null;
  markLatest?: { x: string; y: number } | null;
}) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <LineChart data={data} margin={{ top: 8, right: 12, left: 8, bottom: 0 }}>
        <CartesianGrid stroke="var(--line)" strokeDasharray="3 3" />
        <XAxis dataKey={xKey} tick={{ fontSize: 11 }} interval="preserveStartEnd" minTickGap={24} />
        <YAxis
          tick={{ fontSize: 11 }}
          tickFormatter={(v) => formatNumber(v)}
          width={64}
        />
        <Tooltip
          formatter={tooltipValue}
          contentStyle={{ background: "var(--card)", border: "1px solid var(--line)" }}
        />
        <Legend />
        {series.map((s) => (
          <Line
            key={s.key}
            type="monotone"
            dataKey={s.key}
            name={s.label}
            stroke={s.color}
            strokeWidth={s.key === "total" ? 2.4 : 1.8}
            strokeDasharray={s.dashed ? "5 4" : undefined}
            dot={false}
            connectNulls={false}
            isAnimationActive={false}
          />
        ))}
        {markPeak ? (
          <ReferenceDot
            x={markPeak.x}
            y={markPeak.y}
            r={5}
            fill={CHART.peak}
            stroke="none"
            label={{ value: "Peak", position: "top", fontSize: 11, fill: CHART.peak }}
          />
        ) : null}
        {markLatest ? (
          <ReferenceDot
            x={markLatest.x}
            y={markLatest.y}
            r={4}
            fill={CHART.latest}
            stroke="none"
            label={{ value: "Latest", position: "top", fontSize: 11 }}
          />
        ) : null}
      </LineChart>
    </ResponsiveContainer>
  );
}

export function ShareAreaChart({
  data,
  areas,
  percent = false,
}: {
  data: Row[];
  areas: Array<{ key: string; label: string; color: string }>;
  percent?: boolean;
}) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <AreaChart data={data} margin={{ top: 8, right: 12, left: 8, bottom: 0 }}>
        <CartesianGrid stroke="var(--line)" strokeDasharray="3 3" />
        <XAxis dataKey="semester" tick={{ fontSize: 11 }} interval="preserveStartEnd" minTickGap={24} />
        <YAxis
          tick={{ fontSize: 11 }}
          tickFormatter={(v) => (percent ? `${v}%` : formatNumber(v))}
          domain={percent ? [0, 100] : ["auto", "auto"]}
          width={56}
        />
        <Tooltip
          formatter={tooltipValue}
          contentStyle={{ background: "var(--card)", border: "1px solid var(--line)" }}
        />
        <Legend />
        {areas.map((a) => (
          <Area
            key={a.key}
            type="monotone"
            dataKey={a.key}
            name={a.label}
            stackId="s"
            stroke={a.color}
            fill={a.color}
            fillOpacity={0.55}
            connectNulls={false}
            isAnimationActive={false}
          />
        ))}
      </AreaChart>
    </ResponsiveContainer>
  );
}

export function CompareLineChart({
  data,
  series,
  yFormat = "number",
}: {
  data: Row[];
  series: Array<{ key: string; label: string; color: string }>;
  yFormat?: "number" | "pct" | "index";
}) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <LineChart data={data} margin={{ top: 8, right: 12, left: 8, bottom: 0 }}>
        <CartesianGrid stroke="var(--line)" strokeDasharray="3 3" />
        <XAxis dataKey="semester" tick={{ fontSize: 11 }} interval="preserveStartEnd" minTickGap={24} />
        <YAxis
          tick={{ fontSize: 11 }}
          tickFormatter={(v) =>
            yFormat === "number" ? formatNumber(v) : `${Number(v).toFixed(0)}${yFormat === "index" ? "" : "%"}`
          }
          width={56}
        />
        <Tooltip
          formatter={tooltipValue}
          contentStyle={{ background: "var(--card)", border: "1px solid var(--line)" }}
        />
        <Legend />
        {series.map((s, i) => (
          <Line
            key={s.key}
            type="monotone"
            dataKey={s.key}
            name={s.label}
            stroke={s.color}
            strokeWidth={2}
            dot={false}
            connectNulls={false}
            isAnimationActive={false}
            strokeDasharray={i > 2 ? "4 3" : undefined}
          />
        ))}
      </LineChart>
    </ResponsiveContainer>
  );
}

export { CHART };
