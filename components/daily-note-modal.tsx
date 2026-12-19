"use client";

import { useEffect, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CalendarPlus, Trash2, X } from "lucide-react";
import {
  deleteDailyNote,
  upsertDailyNote,
  type DailyNoteEntry,
  type NoteCategoryValue,
} from "@/actions/notes";
import { usePwaSync } from "@/components/pwa-provider";
import { cn, formatDisplayDate } from "@/lib/utils";

const CATEGORIES: {
  value: NoteCategoryValue;
  label: string;
  dotClass: string;
}[] = [
  { value: "OBSERVATION", label: "Observation", dotClass: "bg-sky-500" },
  { value: "COMPLICATION", label: "Complication", dotClass: "bg-amber-500" },
  { value: "GENERAL", label: "General", dotClass: "bg-violet-500" },
];

export function DailyNoteModal({
  dateKey,
  existingNote,
  dayStatusLabel,
  onClose,
}: {
  dateKey: string;
  existingNote?: DailyNoteEntry | null;
  dayStatusLabel: string;
  onClose: () => void;
}) {
  const router = useRouter();
  const { isOnline, enqueueMutation } = usePwaSync();
  const [isPending, startTransition] = useTransition();

  const [category, setCategory] = useState<NoteCategoryValue>(
    existingNote?.category ?? "GENERAL"
  );
  const [content, setContent] = useState(existingNote?.content ?? "");
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(
    null
  );

  useEffect(() => {
    setCategory(existingNote?.category ?? "GENERAL");
    setContent(existingNote?.content ?? "");
    setFeedback(null);
  }, [dateKey, existingNote]);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = content.trim();
    if (!trimmed) {
      setFeedback({ ok: false, text: "Please enter a note before saving." });
      return;
    }

    if (!isOnline) {
      enqueueMutation({
        id: crypto.randomUUID(),
        type: "UPSERT_NOTE",
        createdAt: new Date().toISOString(),
        payload: { date: dateKey, category, content: trimmed },
      });
      setFeedback({
        ok: true,
        text: "Offline: Daily note queued for sync.",
      });
      return;
    }

    startTransition(async () => {
      const res = await upsertDailyNote(dateKey, category, trimmed);
      setFeedback({ ok: res.success, text: res.message });
      if (res.success) {
        router.refresh();
        onClose();
      }
    });
  };

  const handleDelete = () => {
    if (!isOnline) {
      enqueueMutation({
        id: crypto.randomUUID(),
        type: "DELETE_NOTE",
        date: dateKey,
        createdAt: new Date().toISOString(),
      });
      setFeedback({
        ok: true,
        text: "Offline: Note deletion queued for sync.",
      });
      return;
    }

    startTransition(async () => {
      const res = await deleteDailyNote(dateKey);
      setFeedback({ ok: res.success, text: res.message });
      if (res.success) {
        router.refresh();
        onClose();
      }
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-0 backdrop-blur-xs sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="daily-note-title"
    >
      <div className="w-full max-w-lg rounded-t-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-xl sm:rounded-3xl sm:p-6">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
              {dayStatusLabel}
            </p>
            <h2
              id="daily-note-title"
              className="mt-0.5 font-display text-xl font-semibold text-[var(--text-primary)]"
            >
              {formatDisplayDate(`${dateKey}T00:00:00.000Z`)}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close daily note modal"
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:bg-[var(--bg-muted)] hover:text-[var(--text-primary)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSave} className="mt-5 space-y-4">
          {feedback && (
            <div
              role="status"
              className={cn(
                "rounded-xl border px-3.5 py-2 text-xs font-medium",
                feedback.ok
                  ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                  : "border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-300"
              )}
            >
              {feedback.text}
            </div>
          )}

          <div>
            <span className="block text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
              Category
            </span>
            <div className="mt-2 grid grid-cols-3 gap-2">
              {CATEGORIES.map((cat) => {
                const active = category === cat.value;
                return (
                  <button
                    key={cat.value}
                    type="button"
                    onClick={() => setCategory(cat.value)}
                    className={cn(
                      "flex items-center justify-center gap-1.5 rounded-xl border px-2.5 py-2 text-xs font-semibold transition-colors",
                      active
                        ? "border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--accent-soft-text)]"
                        : "border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:bg-[var(--bg-muted)]"
                    )}
                  >
                    <span className={cn("h-2 w-2 rounded-full", cat.dotClass)} />
                    {cat.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between">
              <label
                htmlFor="daily-note-content"
                className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]"
              >
                Daily Note
              </label>
              <span className="text-xs text-[var(--text-secondary)]">
                {content.length}/500
              </span>
            </div>
            <textarea
              id="daily-note-content"
              rows={4}
              maxLength={500}
              required
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Record observations, side effects, spotting, or reminders..."
              className="mt-1.5 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/70 focus:border-[var(--accent-primary)] focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <Link
              href={`/log?date=${dateKey}`}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--accent-primary)] hover:underline"
            >
              <CalendarPlus className="h-3.5 w-3.5" />
              Log Period for {dateKey}
            </Link>

            <div className="flex items-center gap-2">
              {existingNote && (
                <button
                  type="button"
                  onClick={handleDelete}
                  disabled={isPending}
                  className="inline-flex items-center gap-1 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-500/20 disabled:opacity-60 dark:text-rose-300"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Delete
                </button>
              )}
              <button
                type="submit"
                disabled={isPending}
                className="rounded-xl bg-[var(--accent-primary)] px-4 py-2 text-xs font-semibold text-[var(--accent-foreground)] hover:bg-[var(--accent-hover)] disabled:opacity-60"
              >
                {isPending ? "Saving..." : "Save Note"}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
