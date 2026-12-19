export type FlowIntensityValue = "LIGHT" | "MEDIUM" | "HEAVY";

export type CyclePhase = "MENSTRUAL" | "FOLLICULAR" | "OVULATION" | "LUTEAL";

export type AnalyticsTimeframe = "3M" | "6M" | "1Y" | "ALL";

export interface CycleLogEntry {
  id: string;
  startDate: Date | string;
  endDate: Date | string | null;
  flowIntensity: FlowIntensityValue;
  symptoms: string[];
  notes: string | null;
}

export interface RollingStats {
  averageCycleLength: number;
  averagePeriodLength: number;
  completedCycleCount: number;
}

export interface DashboardPrediction {
  hasLogs: boolean;
  currentCycleDay: number | null;
  daysUntilNextPeriod: number | null;
  nextPredictedStart: Date | null;
  nextPredictedEnd: Date | null;
  ovulationWindow: { start: Date; end: Date } | null;
  currentPhase: CyclePhase | null;
  phaseLabel: string;
  phaseDescription: string;
  averageCycleLength: number;
  averagePeriodLength: number;
  activePeriodLog: CycleLogEntry | null;
}

export interface TrendPoint {
  label: string;
  startDate: string;
  cycleLength: number;
  periodLength: number | null;
  baseline: number;
}

export interface AnalyticsBreakdown {
  timeframe: AnalyticsTimeframe;
  logCount: number;
  cycleCount: number;
  hasSufficientData: boolean;
  averageCycleLength: number | null;
  cycleStdDev: number | null;
  regularityScore: number | null;
  regularityLabel:
    | "Very Regular"
    | "Moderately Regular"
    | "Irregular"
    | "Insufficient Data";
  averagePeriodLength: number | null;
  shortestCycle: number | null;
  longestCycle: number | null;
  trendData: TrendPoint[];
  topSymptoms: { symptom: string; count: number }[];
}

const MS_PER_DAY = 86_400_000;
const MIN_VALID_CYCLE_DAYS = 14;
const MAX_VALID_CYCLE_DAYS = 90;

export function toUtcDay(input: Date | string): Date {
  const d = typeof input === "string" ? new Date(input) : input;
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
}

export function addUtcDays(date: Date, days: number): Date {
  return new Date(date.getTime() + days * MS_PER_DAY);
}

export function diffUtcDays(earlier: Date, later: Date): number {
  const a = toUtcDay(earlier).getTime();
  const b = toUtcDay(later).getTime();
  return Math.round((b - a) / MS_PER_DAY);
}

export function sortLogsAscending(logs: CycleLogEntry[]): CycleLogEntry[] {
  return [...logs].sort(
    (a, b) => toUtcDay(a.startDate).getTime() - toUtcDay(b.startDate).getTime()
  );
}

export function computeRollingStats(
  logs: CycleLogEntry[],
  fallbackCycleDays = 28,
  fallbackPeriodDays = 5
): RollingStats {
  const sorted = sortLogsAscending(logs);
  const cycleLengths: number[] = [];

  for (let i = 0; i < sorted.length - 1; i++) {
    const diff = diffUtcDays(
      toUtcDay(sorted[i].startDate),
      toUtcDay(sorted[i + 1].startDate)
    );
    if (diff >= MIN_VALID_CYCLE_DAYS && diff <= MAX_VALID_CYCLE_DAYS) {
      cycleLengths.push(diff);
    }
  }

  const periodLengths: number[] = [];
  for (const log of sorted) {
    if (log.endDate) {
      const len = diffUtcDays(toUtcDay(log.startDate), toUtcDay(log.endDate)) + 1;
      if (len >= 1 && len <= 20) {
        periodLengths.push(len);
      }
    }
  }

  const averageCycleLength =
    cycleLengths.length > 0
      ? Math.round(
          cycleLengths.reduce((sum, v) => sum + v, 0) / cycleLengths.length
        )
      : fallbackCycleDays;

  const averagePeriodLength =
    periodLengths.length > 0
      ? Math.round(
          periodLengths.reduce((sum, v) => sum + v, 0) / periodLengths.length
        )
      : fallbackPeriodDays;

  return {
    averageCycleLength,
    averagePeriodLength,
    completedCycleCount: cycleLengths.length,
  };
}

export function determineCyclePhase(
  cycleDay: number,
  averageCycleLength: number,
  periodLength: number
): { phase: CyclePhase; label: string; description: string } {
  const ovulationDay = Math.max(periodLength + 2, averageCycleLength - 14);
  const ovulationStart = Math.max(periodLength + 1, ovulationDay - 2);
  const ovulationEnd = ovulationDay + 2;

  if (cycleDay <= periodLength) {
    return {
      phase: "MENSTRUAL",
      label: "Menstrual Phase",
      description:
        "Active shedding phase. Prioritize rest, hydration, and iron-rich foods.",
    };
  }

  if (cycleDay < ovulationStart) {
    return {
      phase: "FOLLICULAR",
      label: "Follicular Phase",
      description:
        "Estrogen rises as follicles mature. Energy and focus typically climb.",
    };
  }

  if (cycleDay <= ovulationEnd) {
    return {
      phase: "OVULATION",
      label: "Ovulation Window",
      description:
        "Peak fertility window around ovulation. Basal temperature may shift slightly.",
    };
  }

  return {
    phase: "LUTEAL",
    label: "Luteal Phase",
    description:
      "Progesterone rises to prepare for the next cycle. Watch for PMS cues.",
  };
}

export function getDashboardPrediction(
  logs: CycleLogEntry[],
  referenceDate: Date = new Date(),
  fallbackCycleDays = 28,
  fallbackPeriodDays = 5
): DashboardPrediction {
  const today = toUtcDay(referenceDate);
  const stats = computeRollingStats(
    logs,
    fallbackCycleDays,
    fallbackPeriodDays
  );

  if (logs.length === 0) {
    return {
      hasLogs: false,
      currentCycleDay: null,
      daysUntilNextPeriod: null,
      nextPredictedStart: null,
      nextPredictedEnd: null,
      ovulationWindow: null,
      currentPhase: null,
      phaseLabel: "No Cycle Logged Yet",
      phaseDescription:
        "Log your first period start date to unlock cycle day tracking and predictions.",
      averageCycleLength: stats.averageCycleLength,
      averagePeriodLength: stats.averagePeriodLength,
      activePeriodLog: null,
    };
  }

  const sorted = sortLogsAscending(logs);
  const pastOrTodayLogs = sorted.filter(
    (l) => toUtcDay(l.startDate).getTime() <= today.getTime()
  );
  const latestLog =
    pastOrTodayLogs.length > 0
      ? pastOrTodayLogs[pastOrTodayLogs.length - 1]
      : sorted[0];

  const latestStart = toUtcDay(latestLog.startDate);
  const rawCycleDay = diffUtcDays(latestStart, today) + 1;
  const currentCycleDay = rawCycleDay >= 1 ? rawCycleDay : 1;

  // Determine effective period length for the current cycle
  const currentPeriodLength = latestLog.endDate
    ? Math.max(1, diffUtcDays(latestStart, toUtcDay(latestLog.endDate)) + 1)
    : stats.averagePeriodLength;

  // Check if user is currently in an active logged period
  const isOngoingOpen =
    !latestLog.endDate &&
    currentCycleDay >= 1 &&
    currentCycleDay <= Math.max(stats.averagePeriodLength + 3, 10);
  const isWithinLoggedDates =
    Boolean(latestLog.endDate) &&
    today.getTime() >= latestStart.getTime() &&
    today.getTime() <= toUtcDay(latestLog.endDate!).getTime();

  const activePeriodLog =
    isOngoingOpen || isWithinLoggedDates ? latestLog : null;

  const nextPredictedStart = addUtcDays(latestStart, stats.averageCycleLength);
  const nextPredictedEnd = addUtcDays(
    nextPredictedStart,
    stats.averagePeriodLength - 1
  );
  const daysUntilNextPeriod = diffUtcDays(today, nextPredictedStart);

  const ovulationCenter = addUtcDays(nextPredictedStart, -14);
  const ovulationWindow = {
    start: addUtcDays(ovulationCenter, -2),
    end: addUtcDays(ovulationCenter, 2),
  };

  const phaseInfo = determineCyclePhase(
    currentCycleDay,
    stats.averageCycleLength,
    currentPeriodLength
  );

  return {
    hasLogs: true,
    currentCycleDay,
    daysUntilNextPeriod,
    nextPredictedStart,
    nextPredictedEnd,
    ovulationWindow,
    currentPhase: phaseInfo.phase,
    phaseLabel: phaseInfo.label,
    phaseDescription: phaseInfo.description,
    averageCycleLength: stats.averageCycleLength,
    averagePeriodLength: stats.averagePeriodLength,
    activePeriodLog,
  };
}

export function getAnalyticsBreakdown(
  logs: CycleLogEntry[],
  timeframe: AnalyticsTimeframe,
  referenceDate: Date = new Date(),
  fallbackCycleDays = 28,
  fallbackPeriodDays = 5
): AnalyticsBreakdown {
  const today = toUtcDay(referenceDate);
  const lookbackDays =
    timeframe === "3M"
      ? 90
      : timeframe === "6M"
        ? 180
        : timeframe === "1Y"
          ? 365
          : null;
  const cutoff = lookbackDays !== null ? addUtcDays(today, -lookbackDays) : null;

  const sorted = sortLogsAscending(logs).filter((log) => {
    const start = toUtcDay(log.startDate);
    if (start.getTime() > today.getTime()) return false;
    return cutoff ? start.getTime() >= cutoff.getTime() : true;
  });

  const periodLengths: number[] = [];
  const symptomCounts = new Map<string, number>();

  for (const log of sorted) {
    if (log.endDate) {
      const len = diffUtcDays(toUtcDay(log.startDate), toUtcDay(log.endDate)) + 1;
      if (len >= 1 && len <= 20) {
        periodLengths.push(len);
      }
    }
    for (const s of log.symptoms) {
      const trimmed = s.trim();
      if (trimmed) {
        symptomCounts.set(trimmed, (symptomCounts.get(trimmed) ?? 0) + 1);
      }
    }
  }

  const cycleIntervals: {
    startDate: Date;
    cycleLength: number;
    periodLength: number | null;
  }[] = [];

  for (let i = 0; i < sorted.length - 1; i++) {
    const startA = toUtcDay(sorted[i].startDate);
    const startB = toUtcDay(sorted[i + 1].startDate);
    const diff = diffUtcDays(startA, startB);
    if (diff >= MIN_VALID_CYCLE_DAYS && diff <= MAX_VALID_CYCLE_DAYS) {
      const pLen = sorted[i].endDate
        ? diffUtcDays(startA, toUtcDay(sorted[i].endDate!)) + 1
        : null;
      cycleIntervals.push({
        startDate: startA,
        cycleLength: diff,
        periodLength: pLen && pLen >= 1 && pLen <= 20 ? pLen : null,
      });
    }
  }

  const averagePeriodLength =
    periodLengths.length > 0
      ? Math.round(
          (periodLengths.reduce((a, b) => a + b, 0) / periodLengths.length) * 10
        ) / 10
      : null;

  const topSymptoms = Array.from(symptomCounts.entries())
    .map(([symptom, count]) => ({ symptom, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 6);

  if (cycleIntervals.length < 2) {
    const singleAvg =
      cycleIntervals.length === 1 ? cycleIntervals[0].cycleLength : null;
    const singleTrend: TrendPoint[] = cycleIntervals.map((item) => ({
      label: item.startDate.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        timeZone: "UTC",
      }),
      startDate: item.startDate.toISOString().slice(0, 10),
      cycleLength: item.cycleLength,
      periodLength: item.periodLength,
      baseline: fallbackCycleDays,
    }));

    return {
      timeframe,
      logCount: sorted.length,
      cycleCount: cycleIntervals.length,
      hasSufficientData: false,
      averageCycleLength: singleAvg,
      cycleStdDev: null,
      regularityScore: null,
      regularityLabel: "Insufficient Data",
      averagePeriodLength,
      shortestCycle: singleAvg,
      longestCycle: singleAvg,
      trendData: singleTrend,
      topSymptoms,
    };
  }

  const lengths = cycleIntervals.map((c) => c.cycleLength);
  const mean = lengths.reduce((a, b) => a + b, 0) / lengths.length;
  const variance =
    lengths.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) /
    lengths.length;
  const stdDev = Math.round(Math.sqrt(variance) * 10) / 10;
  const avgRounded = Math.round(mean * 10) / 10;
  const shortestCycle = Math.min(...lengths);
  const longestCycle = Math.max(...lengths);

  const regularityScore = Math.max(
    0,
    Math.min(100, Math.round(100 - stdDev * 10))
  );
  const regularityLabel =
    stdDev <= 2.5
      ? "Very Regular"
      : stdDev <= 5
        ? "Moderately Regular"
        : "Irregular";

  const trendData: TrendPoint[] = cycleIntervals.map((item) => ({
    label: item.startDate.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      timeZone: "UTC",
    }),
    startDate: item.startDate.toISOString().slice(0, 10),
    cycleLength: item.cycleLength,
    periodLength: item.periodLength,
    baseline: fallbackCycleDays || fallbackPeriodDays,
  }));

  return {
    timeframe,
    logCount: sorted.length,
    cycleCount: cycleIntervals.length,
    hasSufficientData: true,
    averageCycleLength: avgRounded,
    cycleStdDev: stdDev,
    regularityScore,
    regularityLabel,
    averagePeriodLength,
    shortestCycle,
    longestCycle,
    trendData,
    topSymptoms,
  };
}
