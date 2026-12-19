import type { DailyNoteEntry } from "@/actions/notes";
import {
  addUtcDays,
  diffUtcDays,
  toUtcDay,
  type AnalyticsTimeframe,
  type CycleLogEntry,
} from "@/lib/cycle-math";
import { withUserContext } from "@/lib/db-scoped";
import { formatUtcDateKey } from "@/lib/utils";

export type ReportRange = "3m" | "6m" | "1y" | "all";

export interface EnrichedCycleRow {
  id: string;
  startDate: string;
  endDate: string | null;
  periodDurationDays: number | null;
  cycleLengthDays: number | null;
  flowIntensity: "LIGHT" | "MEDIUM" | "HEAVY";
  symptoms: string[];
  notes: string | null;
}

export interface ScopedReportData {
  range: ReportRange;
  rangeLabel: string;
  userName: string;
  cycleGoalDays: number;
  periodLengthDays: number;
  logs: CycleLogEntry[];
  enrichedCycles: EnrichedCycleRow[];
  dailyNotes: DailyNoteEntry[];
}

export function parseReportRange(raw: string | null): ReportRange {
  const normalized = (raw ?? "all").trim().toLowerCase();
  if (normalized === "3m" || normalized === "6m" || normalized === "1y") {
    return normalized;
  }
  return "all";
}

export function rangeToAnalyticsTimeframe(
  range: ReportRange
): AnalyticsTimeframe {
  switch (range) {
    case "3m":
      return "3M";
    case "6m":
      return "6M";
    case "1y":
      return "1Y";
    default:
      return "ALL";
  }
}

export function getRangeLabel(range: ReportRange): string {
  switch (range) {
    case "3m":
      return "Last 3 Months (90 days)";
    case "6m":
      return "Last 6 Months (180 days)";
    case "1y":
      return "Last 12 Months (365 days)";
    default:
      return "All Recorded History";
  }
}

export async function fetchScopedReportData(
  userId: string,
  range: ReportRange
): Promise<ScopedReportData | null> {
  const today = toUtcDay(new Date());
  const lookbackDays =
    range === "3m" ? 90 : range === "6m" ? 180 : range === "1y" ? 365 : null;
  const cutoff = lookbackDays !== null ? addUtcDays(today, -lookbackDays) : null;

  const user = await withUserContext(userId, (tx) =>
    tx.user.findUnique({
      where: { id: userId },
      select: {
        name: true,
        cycleGoalDays: true,
        periodLengthDays: true,
        cycleLogs: {
          where: {
            userId,
            ...(cutoff ? { startDate: { gte: cutoff } } : {}),
          },
          orderBy: { startDate: "asc" },
        },
        dailyNotes: {
          where: {
            userId,
            ...(cutoff ? { date: { gte: cutoff } } : {}),
          },
          orderBy: { date: "asc" },
        },
      },
    })
  );

  if (!user) return null;

  const logs: CycleLogEntry[] = user.cycleLogs.map((l) => ({
    id: l.id,
    startDate: l.startDate.toISOString(),
    endDate: l.endDate ? l.endDate.toISOString() : null,
    flowIntensity: l.flowIntensity,
    symptoms: l.symptoms,
    notes: l.notes,
  }));

  const enrichedCycles: EnrichedCycleRow[] = logs.map((log, idx) => {
    const start = toUtcDay(log.startDate);
    const periodDurationDays = log.endDate
      ? diffUtcDays(start, toUtcDay(log.endDate)) + 1
      : null;

    let cycleLengthDays: number | null = null;
    if (idx < logs.length - 1) {
      const nextStart = toUtcDay(logs[idx + 1].startDate);
      const diff = diffUtcDays(start, nextStart);
      if (diff >= 14 && diff <= 90) {
        cycleLengthDays = diff;
      }
    }

    return {
      id: log.id,
      startDate: formatUtcDateKey(log.startDate),
      endDate: log.endDate ? formatUtcDateKey(log.endDate) : null,
      periodDurationDays:
        periodDurationDays !== null && periodDurationDays >= 1
          ? periodDurationDays
          : null,
      cycleLengthDays,
      flowIntensity: log.flowIntensity,
      symptoms: log.symptoms,
      notes: log.notes,
    };
  });

  const dailyNotes: DailyNoteEntry[] = user.dailyNotes.map((n) => ({
    id: n.id,
    date: n.date.toISOString().slice(0, 10),
    category: n.category,
    content: n.content,
    updatedAt: n.updatedAt.toISOString(),
  }));

  return {
    range,
    rangeLabel: getRangeLabel(range),
    userName: user.name?.trim() || "CyclerKount User",
    cycleGoalDays: user.cycleGoalDays,
    periodLengthDays: user.periodLengthDays,
    logs,
    enrichedCycles,
    dailyNotes,
  };
}

export function escapeCsvCell(
  value: string | number | null | undefined
): string {
  if (value === null || value === undefined) return "";
  const str = String(value);
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}
