"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Calendar,
  ChevronLeft,
  ChevronRight,
  Droplets,
  Plus,
  Sparkles,
} from "lucide-react";
import { quickLogPeriodAction } from "@/actions/cycle";
import type { DailyNoteEntry, NoteCategoryValue } from "@/actions/notes";
import { DailyNoteModal } from "@/components/daily-note-modal";
import { usePwaSync } from "@/components/pwa-provider";
import type { CycleLogEntry, CyclePhase } from "@/lib/cycle-math";
import { cn, formatDisplayDate, formatUtcDateKey } from "@/lib/utils";

interface SerializedPrediction {
  hasLogs: boolean;
  currentCycleDay: number | null;
  daysUntilNextPeriod: number | null;
  nextPredictedStart: string | null;
  nextPredictedEnd: string | null;
  ovulationWindow: { start: string; end: string } | null;
  currentPhase: CyclePhase | null;
  phaseLabel: string;
  phaseDescription: string;
  averageCycleLength: number;
  averagePeriodLength: number;
  activePeriodLog: CycleLogEntry | null;
}

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function phaseBadgeClasses(phase: CyclePhase | null): string {
  switch (phase) {
    case "MENSTRUAL":
      return "bg-[var(--accent-soft)] text-[var(--accent-soft-text)]";
    case "FOLLICULAR":
      return "bg-[var(--follicular-soft)] text-[var(--follicular-text)]";
    case "OVULATION":
      return "bg-[var(--ovulation-soft)] text-[var(--ovulation-text)]";
    case "LUTEAL":
      return "bg-[var(--luteal-soft)] text-[var(--luteal-text)]";
    default:
      return "bg-[var(--bg-muted)] text-[var(--text-secondary)]";
  }
}

function noteDotClass(category: NoteCategoryValue): string {
  switch (category) {
    case "COMPLICATION":
      return "bg-amber-500";
    case "OBSERVATION":
      return "bg-sky-500";
    default:
      return "bg-violet-500";
  }
}

export function DashboardClient({
  userName,
  serverNowIso,
  logs,
  dailyNotes,
  prediction,
}: {
  userName: string;
  serverNowIso: string;
  logs: CycleLogEntry[];
  dailyNotes: DailyNoteEntry[];
  prediction: SerializedPrediction;
}) {
  const router = useRouter();
  const { isOnline, enqueueMutation } = usePwaSync();
  const [isPending, startTransition] = useTransition();
  const [feedback, setFeedback] = useState<string | null>(null);
  const [selectedDateKey, setSelectedDateKey] = useState<string | null>(null);

  const notesByDate = useMemo(() => {
    const map = new Map<string, DailyNoteEntry>();
    for (const note of dailyNotes) {
      map.set(note.date, note);
    }
    return map;
  }, [dailyNotes]);

  const now = useMemo(() => new Date(serverNowIso), [serverNowIso]);
  const [viewYear, setViewYear] = useState(now.getUTCFullYear());
  const [viewMonth, setViewMonth] = useState(now.getUTCMonth());

  const todayKey = formatUtcDateKey(now);

  // Build lookup sets for calendar day highlighting
  const { loggedDays, predictedDays, ovulationDays } = useMemo(() => {
    const logged = new Set<string>();
    const predicted = new Set<string>();
    const ovulation = new Set<string>();

    for (const log of logs) {
      const start = new Date(log.startDate);
      const end = log.endDate
        ? new Date(log.endDate)
        : new Date(start.getTime() + (prediction.averagePeriodLength - 1) * 86_400_000);

      for (
        let t = Date.UTC(start.getUTCFullYear(), start.getUTCMonth(), start.getUTCDate());
        t <= Date.UTC(end.getUTCFullYear(), end.getUTCMonth(), end.getUTCDate());
        t += 86_400_000
      ) {
        logged.add(formatUtcDateKey(new Date(t)));
      }
    }

    if (prediction.nextPredictedStart && prediction.nextPredictedEnd) {
      const pStart = new Date(prediction.nextPredictedStart);
      const pEnd = new Date(prediction.nextPredictedEnd);
      for (
        let t = pStart.getTime();
        t <= pEnd.getTime();
        t += 86_400_000
      ) {
        const key = formatUtcDateKey(new Date(t));
        if (!logged.has(key)) {
          predicted.add(key);
        }
      }
    }

    if (prediction.ovulationWindow) {
      const oStart = new Date(prediction.ovulationWindow.start);
      const oEnd = new Date(prediction.ovulationWindow.end);
      for (
        let t = oStart.getTime();
        t <= oEnd.getTime();
        t += 86_400_000
      ) {
        const key = formatUtcDateKey(new Date(t));
        if (!logged.has(key) && !predicted.has(key)) {
          ovulation.add(key);
        }
      }
    }

    return {
      loggedDays: logged,
      predictedDays: predicted,
      ovulationDays: ovulation,
    };
  }, [logs, prediction]);

  const calendarCells = useMemo(() => {
    const firstDayOfMonth = new Date(Date.UTC(viewYear, viewMonth, 1));
    const startWeekday = firstDayOfMonth.getUTCDay();
    const daysInMonth = new Date(Date.UTC(viewYear, viewMonth + 1, 0)).getUTCDate();

    const cells: (null | { day: number; key: string })[] = [];
    for (let i = 0; i < startWeekday; i++) {
      cells.push(null);
    }
    for (let d = 1; d <= daysInMonth; d++) {
      const key = `${viewYear}-${String(viewMonth + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
      cells.push({ day: d, key });
    }
    return cells;
  }, [viewYear, viewMonth]);

  const monthLabel = new Date(Date.UTC(viewYear, viewMonth, 1)).toLocaleDateString(
    "en-US",
    { month: "long", year: "numeric", timeZone: "UTC" }
  );

  const handlePrevMonth = () => {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const handleQuickLog = () => {
    if (!isOnline) {
      enqueueMutation({
        id: crypto.randomUUID(),
        type: "QUICK_LOG",
        createdAt: new Date().toISOString(),
      });
      setFeedback("Offline: Quick period log queued for sync.");
      return;
    }

    startTransition(async () => {
      const res = await quickLogPeriodAction();
      setFeedback(res.message);
      if (res.success) {
        router.refresh();
      }
    });
  };

  const isPeriodActive = Boolean(prediction.activePeriodLog && !prediction.activePeriodLog.endDate);

  const countdownText = useMemo(() => {
    if (prediction.daysUntilNextPeriod === null) return "Log a cycle to predict";
    if (prediction.daysUntilNextPeriod > 1) {
      return `In ${prediction.daysUntilNextPeriod} days`;
    }
    if (prediction.daysUntilNextPeriod === 1) return "Tomorrow";
    if (prediction.daysUntilNextPeriod === 0) return "Expected today";
    const lateBy = Math.abs(prediction.daysUntilNextPeriod);
    return `${lateBy} ${lateBy === 1 ? "day" : "days"} past expected`;
  }, [prediction.daysUntilNextPeriod]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-semibold text-[var(--text-primary)] sm:text-3xl">
            Hello, {userName}
          </h1>
          <p className="text-sm text-[var(--text-secondary)]">
            {formatDisplayDate(now)} • Rolling baseline:{" "}
            {prediction.averageCycleLength}d cycle /{" "}
            {prediction.averagePeriodLength}d period
          </p>
        </div>

        <Link
          href="/log"
          className="inline-flex items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-2 text-sm font-semibold text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-muted)]"
        >
          <Plus className="h-4 w-4" />
          Detailed Log
        </Link>
      </div>

      {/* Hero Status Card */}
      <section className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 shadow-sm sm:p-8">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-center">
          <div className="space-y-3">
            <span
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold",
                phaseBadgeClasses(prediction.currentPhase)
              )}
            >
              <Sparkles className="h-3.5 w-3.5" />
              {prediction.phaseLabel}
            </span>

            <div className="flex items-baseline gap-3">
              <p className="font-display text-5xl font-semibold tracking-tight text-[var(--text-primary)] sm:text-6xl">
                {prediction.currentCycleDay !== null
                  ? `Day ${prediction.currentCycleDay}`
                  : "Day —"}
              </p>
              {prediction.hasLogs && (
                <span className="text-sm font-medium text-[var(--text-secondary)]">
                  of ~{prediction.averageCycleLength} days
                </span>
              )}
            </div>

            <p className="max-w-xl text-sm leading-relaxed text-[var(--text-secondary)]">
              {prediction.phaseDescription}
            </p>
          </div>

          <div className="flex flex-col items-stretch gap-3 sm:min-w-[240px]">
            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4">
              <p className="text-xs font-medium uppercase tracking-wider text-[var(--text-secondary)]">
                Next Predicted Period
              </p>
              <p className="mt-1 text-lg font-semibold text-[var(--text-primary)]">
                {countdownText}
              </p>
              {prediction.nextPredictedStart && (
                <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                  Est. {formatDisplayDate(prediction.nextPredictedStart)}
                </p>
              )}
            </div>

            <button
              type="button"
              onClick={handleQuickLog}
              disabled={isPending}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-[var(--accent-primary)] px-5 py-3 text-sm font-semibold text-[var(--accent-foreground)] transition-colors hover:bg-[var(--accent-hover)] disabled:opacity-60"
            >
              <Droplets className="h-4 w-4" />
              {isPending
                ? "Saving..."
                : isPeriodActive
                  ? "Log Period End"
                  : "Log Period Start"}
            </button>
          </div>
        </div>

        {feedback && (
          <p className="mt-4 rounded-xl bg-[var(--bg-muted)] px-3.5 py-2 text-xs font-medium text-[var(--text-primary)]">
            {feedback}
          </p>
        )}
      </section>

      {/* Interactive Monthly Calendar */}
      <section className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-sm sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Calendar className="h-5 w-5 text-[var(--accent-primary)]" />
            <h2 className="font-display text-xl font-semibold text-[var(--text-primary)]">
              {monthLabel}
            </h2>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handlePrevMonth}
              aria-label="Previous month"
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-primary)] hover:bg-[var(--bg-muted)]"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => {
                setViewYear(now.getUTCFullYear());
                setViewMonth(now.getUTCMonth());
              }}
              className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-muted)]"
            >
              Today
            </button>
            <button
              type="button"
              onClick={handleNextMonth}
              aria-label="Next month"
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-primary)] hover:bg-[var(--bg-muted)]"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-7 gap-1.5 text-center">
          {WEEKDAYS.map((day) => (
            <div
              key={day}
              className="py-1.5 text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]"
            >
              {day}
            </div>
          ))}

          {calendarCells.map((cell, idx) => {
            if (!cell) {
              return <div key={`empty-${idx}`} className="h-11 sm:h-12" />;
            }

            const isToday = cell.key === todayKey;
            const isLogged = loggedDays.has(cell.key);
            const isPredicted = predictedDays.has(cell.key);
            const isOvulation = ovulationDays.has(cell.key);
            const dayNote = notesByDate.get(cell.key);

            return (
              <button
                key={cell.key}
                type="button"
                onClick={() => setSelectedDateKey(cell.key)}
                className={cn(
                  "relative flex h-11 flex-col items-center justify-center rounded-xl text-sm font-medium transition-colors sm:h-12",
                  isLogged
                    ? "bg-[var(--accent-primary)] text-[var(--accent-foreground)]"
                    : isPredicted
                      ? "border border-dashed border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--accent-soft-text)]"
                      : isOvulation
                        ? "bg-[var(--ovulation-soft)] text-[var(--ovulation-text)]"
                        : "bg-[var(--bg-canvas)] text-[var(--text-primary)] hover:bg-[var(--bg-muted)]",
                  isToday && "ring-2 ring-[var(--text-primary)] ring-offset-2 ring-offset-[var(--bg-surface)]"
                )}
                title={`View or add note for ${cell.key}`}
              >
                <span>{cell.day}</span>
                {dayNote && (
                  <span
                    className={cn(
                      "absolute bottom-1.5 h-1.5 w-1.5 rounded-full ring-1 ring-[var(--bg-surface)]",
                      noteDotClass(dayNote.category)
                    )}
                    aria-label={`${dayNote.category} note`}
                  />
                )}
              </button>
            );
          })}
        </div>

        {/* Legend */}
        <div className="mt-5 flex flex-wrap items-center gap-4 border-t border-[var(--border-subtle)] pt-4 text-xs text-[var(--text-secondary)]">
          <div className="flex items-center gap-2">
            <span className="h-3 w-3 rounded-full bg-[var(--accent-primary)]" />
            <span>Logged Period</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="h-3 w-3 rounded-full border border-dashed border-[var(--accent-primary)] bg-[var(--accent-soft)]" />
            <span>Predicted Window</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="h-3 w-3 rounded-full bg-[var(--ovulation-soft)]" />
            <span>Ovulation Window</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-sky-500" />
            <span>Observation Note</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-amber-500" />
            <span>Complication Note</span>
          </div>
        </div>
      </section>

      {selectedDateKey && (
        <DailyNoteModal
          dateKey={selectedDateKey}
          existingNote={notesByDate.get(selectedDateKey) ?? null}
          dayStatusLabel={
            loggedDays.has(selectedDateKey)
              ? "Logged Period Day"
              : predictedDays.has(selectedDateKey)
                ? "Predicted Period Window"
                : ovulationDays.has(selectedDateKey)
                  ? "Ovulation Window"
                  : "Calendar Day"
          }
          onClose={() => setSelectedDateKey(null)}
        />
      )}
    </div>
  );
}
