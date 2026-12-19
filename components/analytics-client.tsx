"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Bar,
  CartesianGrid,
  ComposedChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Activity, AlertCircle, BarChart3, CalendarRange } from "lucide-react";
import { ExportReportControls } from "@/components/export-report-controls";
import type { AnalyticsBreakdown } from "@/lib/cycle-math";
import type { ReportRange } from "@/lib/reports";
import { cn } from "@/lib/utils";

type AnalyticsViewTimeframe = "3M" | "6M" | "1Y";

const TABS: { key: AnalyticsViewTimeframe; label: string }[] = [
  { key: "3M", label: "Quarterly (3M)" },
  { key: "6M", label: "6 Months (6M)" },
  { key: "1Y", label: "Yearly (1Y)" },
];

export function AnalyticsClient({
  breakdowns,
  cycleGoalDays,
}: {
  breakdowns: Record<AnalyticsViewTimeframe, AnalyticsBreakdown>;
  cycleGoalDays: number;
}) {
  const [timeframe, setTimeframe] = useState<AnalyticsViewTimeframe>("3M");
  const data = breakdowns[timeframe];
  const reportRange = timeframe.toLowerCase() as ReportRange;

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-display text-2xl font-semibold text-[var(--text-primary)] sm:text-3xl">
            Pattern Analyzer
          </h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Statistical breakdown of cycle regularity, duration, and variance.
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Analytics timeframe"
          className="inline-flex rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1"
        >
          {TABS.map((tab) => {
            const active = timeframe === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setTimeframe(tab.key)}
                className={cn(
                  "rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors sm:text-sm",
                  active
                    ? "bg-[var(--accent-primary)] text-[var(--accent-foreground)]"
                    : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                )}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      <ExportReportControls range={reportRange} />

      {/* Key Metrics */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
          <p className="text-xs font-medium uppercase tracking-wider text-[var(--text-secondary)]">
            Avg Cycle Length
          </p>
          <p className="mt-2 font-display text-3xl font-semibold text-[var(--text-primary)]">
            {data.averageCycleLength !== null
              ? `${data.averageCycleLength}d`
              : "—"}
          </p>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">
            Goal baseline: {cycleGoalDays}d
          </p>
        </div>

        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
          <p className="text-xs font-medium uppercase tracking-wider text-[var(--text-secondary)]">
            Regularity Score
          </p>
          <p className="mt-2 font-display text-3xl font-semibold text-[var(--text-primary)]">
            {data.regularityScore !== null ? `${data.regularityScore}%` : "—"}
          </p>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">
            {data.cycleStdDev !== null
              ? `${data.regularityLabel} (σ = ${data.cycleStdDev}d)`
              : "Needs ≥ 2 completed cycles"}
          </p>
        </div>

        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
          <p className="text-xs font-medium uppercase tracking-wider text-[var(--text-secondary)]">
            Avg Period Duration
          </p>
          <p className="mt-2 font-display text-3xl font-semibold text-[var(--text-primary)]">
            {data.averagePeriodLength !== null
              ? `${data.averagePeriodLength}d`
              : "—"}
          </p>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">
            From {data.logCount} {data.logCount === 1 ? "log" : "logs"} in window
          </p>
        </div>

        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
          <p className="text-xs font-medium uppercase tracking-wider text-[var(--text-secondary)]">
            Shortest vs. Longest
          </p>
          <p className="mt-2 font-display text-3xl font-semibold text-[var(--text-primary)]">
            {data.shortestCycle !== null && data.longestCycle !== null
              ? `${data.shortestCycle}d / ${data.longestCycle}d`
              : "—"}
          </p>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">
            {data.cycleCount} completed{" "}
            {data.cycleCount === 1 ? "cycle" : "cycles"}
          </p>
        </div>
      </div>

      {/* Trend Chart or Insufficient Data */}
      <section className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-sm sm:p-6">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <BarChart3 className="h-5 w-5 text-[var(--accent-primary)]" />
            <h2 className="font-display text-xl font-semibold text-[var(--text-primary)]">
              Cycle Length Variance
            </h2>
          </div>
          <span className="text-xs text-[var(--text-secondary)]">
            Dashed line = {cycleGoalDays}d goal
          </span>
        </div>

        {!data.hasSufficientData ? (
          <div className="mt-6 flex flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-6 py-12 text-center">
            <AlertCircle className="h-8 w-8 text-[var(--accent-primary)]" />
            <h3 className="mt-3 text-base font-semibold text-[var(--text-primary)]">
              Insufficient Data for {timeframe} Variance
            </h3>
            <p className="mt-1 max-w-md text-sm text-[var(--text-secondary)]">
              Log at least 3 period start dates (2 completed cycle intervals)
              within this timeframe to unlock regularity scoring and trend
              charts.
            </p>
            <Link
              href="/log"
              className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[var(--accent-primary)] px-4 py-2 text-sm font-semibold text-[var(--accent-foreground)] hover:bg-[var(--accent-hover)]"
            >
              <CalendarRange className="h-4 w-4" />
              Log Cycle Dates
            </Link>
          </div>
        ) : (
          <div className="mt-6 h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart
                data={data.trendData}
                margin={{ top: 10, right: 16, left: -12, bottom: 0 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="var(--border-subtle)"
                  vertical={false}
                />
                <XAxis
                  dataKey="label"
                  tick={{ fill: "var(--text-secondary)", fontSize: 12 }}
                  axisLine={{ stroke: "var(--border-subtle)" }}
                  tickLine={false}
                />
                <YAxis
                  domain={["dataMin - 4", "dataMax + 4"]}
                  tick={{ fill: "var(--text-secondary)", fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                  unit="d"
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "var(--bg-surface)",
                    borderColor: "var(--border-subtle)",
                    borderRadius: "12px",
                    color: "var(--text-primary)",
                    fontSize: "12px",
                  }}
                />
                <ReferenceLine
                  y={cycleGoalDays}
                  stroke="var(--text-secondary)"
                  strokeDasharray="4 4"
                />
                <Bar
                  dataKey="cycleLength"
                  name="Cycle Length (days)"
                  fill="var(--accent-primary)"
                  radius={[8, 8, 0, 0]}
                  maxBarSize={44}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        )}
      </section>

      {/* Top Symptoms */}
      <section className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-sm sm:p-6">
        <div className="flex items-center gap-2">
          <Activity className="h-5 w-5 text-[var(--accent-primary)]" />
          <h2 className="font-display text-xl font-semibold text-[var(--text-primary)]">
            Frequent Symptoms ({timeframe})
          </h2>
        </div>

        {data.topSymptoms.length === 0 ? (
          <p className="mt-3 text-sm text-[var(--text-secondary)]">
            No symptoms recorded in this timeframe yet.
          </p>
        ) : (
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {data.topSymptoms.map((item) => (
              <div
                key={item.symptom}
                className="flex items-center justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-4 py-3"
              >
                <span className="text-sm font-medium text-[var(--text-primary)]">
                  {item.symptom}
                </span>
                <span className="rounded-full bg-[var(--accent-soft)] px-2.5 py-0.5 text-xs font-semibold text-[var(--accent-soft-text)]">
                  {item.count}×
                </span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
