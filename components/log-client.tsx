"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Check, Edit3, Plus, StickyNote, Trash2 } from "lucide-react";
import {
  createCycleLogAction,
  deleteCycleLogAction,
  updateCycleLogAction,
} from "@/actions/cycle";
import type { DailyNoteEntry } from "@/actions/notes";
import { DailyNoteModal } from "@/components/daily-note-modal";
import { usePwaSync } from "@/components/pwa-provider";
import type { CycleLogEntry, FlowIntensityValue } from "@/lib/cycle-math";
import { cn, formatDisplayDate, formatUtcDateKey } from "@/lib/utils";

const SYMPTOM_OPTIONS = [
  "Cramps",
  "Fatigue",
  "Headache",
  "Bloating",
  "Mood Swings",
  "Tender Breasts",
  "Backache",
  "Acne",
  "Nausea",
  "Insomnia",
];

const FLOW_OPTIONS: { value: FlowIntensityValue; label: string }[] = [
  { value: "LIGHT", label: "Light" },
  { value: "MEDIUM", label: "Medium" },
  { value: "HEAVY", label: "Heavy" },
];

export function LogClient({
  initialLogs,
  initialNotes,
  initialDate,
}: {
  initialLogs: CycleLogEntry[];
  initialNotes: DailyNoteEntry[];
  initialDate?: string;
}) {
  const router = useRouter();
  const { isOnline, enqueueMutation } = usePwaSync();
  const [isPending, startTransition] = useTransition();
  const [noteModalDate, setNoteModalDate] = useState<string | null>(null);

  const todayStr = formatUtcDateKey(new Date());
  const [editingId, setEditingId] = useState<string | null>(null);
  const [startDate, setStartDate] = useState(initialDate ?? todayStr);
  const [endDate, setEndDate] = useState("");
  const [flowIntensity, setFlowIntensity] =
    useState<FlowIntensityValue>("MEDIUM");
  const [symptoms, setSymptoms] = useState<string[]>([]);
  const [notes, setNotes] = useState("");
  const [statusMessage, setStatusMessage] = useState<{
    ok: boolean;
    text: string;
  } | null>(null);

  const resetForm = () => {
    setEditingId(null);
    setStartDate(todayStr);
    setEndDate("");
    setFlowIntensity("MEDIUM");
    setSymptoms([]);
    setNotes("");
  };

  const toggleSymptom = (symptom: string) => {
    setSymptoms((prev) =>
      prev.includes(symptom)
        ? prev.filter((s) => s !== symptom)
        : [...prev, symptom]
    );
  };

  const handleEdit = (log: CycleLogEntry) => {
    setEditingId(log.id);
    setStartDate(formatUtcDateKey(log.startDate));
    setEndDate(log.endDate ? formatUtcDateKey(log.endDate) : "");
    setFlowIntensity(log.flowIntensity);
    setSymptoms(log.symptoms);
    setNotes(log.notes ?? "");
    setStatusMessage(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      startDate,
      endDate: endDate || null,
      flowIntensity,
      symptoms,
      notes: notes.trim() || null,
    };

    if (!isOnline) {
      if (editingId) {
        enqueueMutation({
          id: crypto.randomUUID(),
          type: "UPDATE_LOG",
          targetId: editingId,
          createdAt: new Date().toISOString(),
          payload,
        });
      } else {
        enqueueMutation({
          id: crypto.randomUUID(),
          type: "CREATE_LOG",
          createdAt: new Date().toISOString(),
          payload,
        });
      }
      setStatusMessage({
        ok: true,
        text: "Saved to offline queue. Sync when back online.",
      });
      resetForm();
      return;
    }

    startTransition(async () => {
      const res = editingId
        ? await updateCycleLogAction(editingId, payload)
        : await createCycleLogAction(payload);

      setStatusMessage({ ok: res.success, text: res.message });
      if (res.success) {
        resetForm();
        router.refresh();
      }
    });
  };

  const handleDelete = (id: string) => {
    if (!isOnline) {
      enqueueMutation({
        id: crypto.randomUUID(),
        type: "DELETE_LOG",
        targetId: id,
        createdAt: new Date().toISOString(),
      });
      setStatusMessage({
        ok: true,
        text: "Delete queued offline. Sync when back online.",
      });
      return;
    }

    startTransition(async () => {
      const res = await deleteCycleLogAction(id);
      setStatusMessage({ ok: res.success, text: res.message });
      if (res.success) {
        if (editingId === id) resetForm();
        router.refresh();
      }
    });
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-semibold text-[var(--text-primary)] sm:text-3xl">
          Cycle Logger
        </h1>
        <p className="text-sm text-[var(--text-secondary)]">
          Record period dates, flow intensity, symptoms, and personal notes.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-sm sm:p-6"
      >
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold text-[var(--text-primary)]">
            {editingId ? "Edit Cycle Entry" : "New Cycle Entry"}
          </h2>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="text-xs font-semibold text-[var(--accent-primary)] hover:underline"
            >
              Cancel Edit
            </button>
          )}
        </div>

        {statusMessage && (
          <div
            role="status"
            className={cn(
              "mt-4 rounded-xl border px-3.5 py-2.5 text-sm",
              statusMessage.ok
                ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                : "border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-300"
            )}
          >
            {statusMessage.text}
          </div>
        )}

        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="startDate"
              className="block text-sm font-medium text-[var(--text-primary)]"
            >
              Period Start Date
            </label>
            <input
              id="startDate"
              type="date"
              required
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="endDate"
              className="block text-sm font-medium text-[var(--text-primary)]"
            >
              Period End Date{" "}
              <span className="font-normal text-[var(--text-secondary)]">
                (optional)
              </span>
            </label>
            <input
              id="endDate"
              type="date"
              min={startDate}
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
            />
          </div>
        </div>

        <div className="mt-5">
          <span className="block text-sm font-medium text-[var(--text-primary)]">
            Flow Intensity
          </span>
          <div className="mt-2 grid grid-cols-3 gap-2">
            {FLOW_OPTIONS.map((opt) => {
              const active = flowIntensity === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setFlowIntensity(opt.value)}
                  className={cn(
                    "rounded-xl border px-3 py-2.5 text-sm font-semibold transition-colors",
                    active
                      ? "border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--accent-soft-text)]"
                      : "border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:bg-[var(--bg-muted)]"
                  )}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-5">
          <span className="block text-sm font-medium text-[var(--text-primary)]">
            Symptoms
          </span>
          <div className="mt-2 flex flex-wrap gap-2">
            {SYMPTOM_OPTIONS.map((symptom) => {
              const selected = symptoms.includes(symptom);
              return (
                <button
                  key={symptom}
                  type="button"
                  onClick={() => toggleSymptom(symptom)}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors",
                    selected
                      ? "border-[var(--accent-primary)] bg-[var(--accent-primary)] text-[var(--accent-foreground)]"
                      : "border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:bg-[var(--bg-muted)]"
                  )}
                >
                  {selected && <Check className="h-3 w-3" />}
                  {symptom}
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-5">
          <label
            htmlFor="notes"
            className="block text-sm font-medium text-[var(--text-primary)]"
          >
            Notes{" "}
            <span className="font-normal text-[var(--text-secondary)]">
              (optional)
            </span>
          </label>
          <textarea
            id="notes"
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Energy levels, medication, sleep, or anything else..."
            className="mt-1.5 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/70 focus:border-[var(--accent-primary)] focus:outline-none"
          />
        </div>

        <div className="mt-5 flex justify-end">
          <button
            type="submit"
            disabled={isPending}
            className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent-primary)] px-5 py-2.5 text-sm font-semibold text-[var(--accent-foreground)] transition-colors hover:bg-[var(--accent-hover)] disabled:opacity-60"
          >
            <Plus className="h-4 w-4" />
            {isPending
              ? "Saving..."
              : editingId
                ? "Update Entry"
                : "Save Cycle Entry"}
          </button>
        </div>
      </form>

      {/* Logged History */}
      <section className="space-y-3">
        <h2 className="font-display text-xl font-semibold text-[var(--text-primary)]">
          Logged History ({initialLogs.length})
        </h2>

        {initialLogs.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[var(--border-subtle)] bg-[var(--bg-surface)] p-8 text-center text-sm text-[var(--text-secondary)]">
            No cycle entries yet. Use the form above to log your first period.
          </div>
        ) : (
          <div className="space-y-3">
            {initialLogs.map((log) => (
              <div
                key={log.id}
                className="flex flex-col justify-between gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 sm:flex-row sm:items-center"
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-semibold text-[var(--text-primary)]">
                      {formatDisplayDate(log.startDate)}
                      {log.endDate
                        ? ` — ${formatDisplayDate(log.endDate)}`
                        : " (Ongoing)"}
                    </span>
                    <span className="rounded-full bg-[var(--accent-soft)] px-2.5 py-0.5 text-xs font-semibold text-[var(--accent-soft-text)]">
                      {log.flowIntensity}
                    </span>
                  </div>

                  {log.symptoms.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {log.symptoms.map((s) => (
                        <span
                          key={s}
                          className="rounded-md bg-[var(--bg-muted)] px-2 py-0.5 text-xs text-[var(--text-secondary)]"
                        >
                          {s}
                        </span>
                      ))}
                    </div>
                  )}

                  {log.notes && (
                    <p className="text-xs text-[var(--text-secondary)]">
                      {log.notes}
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-2 self-end sm:self-center">
                  <button
                    type="button"
                    onClick={() => handleEdit(log)}
                    aria-label="Edit log"
                    className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-muted)]"
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(log.id)}
                    disabled={isPending}
                    aria-label="Delete log"
                    className="inline-flex items-center gap-1 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-500/20 dark:text-rose-300"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Daily Calendar Notes */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-xl font-semibold text-[var(--text-primary)]">
            Daily Notes ({initialNotes.length})
          </h2>
          <button
            type="button"
            onClick={() => setNoteModalDate(startDate || todayStr)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-muted)]"
          >
            <StickyNote className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
            Add / Edit Note for {startDate || todayStr}
          </button>
        </div>

        {initialNotes.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 text-center text-sm text-[var(--text-secondary)]">
            No daily notes yet. Tap any calendar date on the Dashboard or click
            above to add a note.
          </div>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            {initialNotes.map((note) => (
              <button
                key={note.id}
                type="button"
                onClick={() => setNoteModalDate(note.date)}
                className="flex flex-col items-start gap-1.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 text-left transition-colors hover:bg-[var(--bg-muted)]"
              >
                <div className="flex w-full items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-[var(--text-primary)]">
                    {formatDisplayDate(`${note.date}T00:00:00.000Z`)}
                  </span>
                  <span
                    className={cn(
                      "rounded-full px-2.5 py-0.5 text-[11px] font-semibold",
                      note.category === "COMPLICATION"
                        ? "bg-amber-500/15 text-amber-700 dark:text-amber-300"
                        : note.category === "OBSERVATION"
                          ? "bg-sky-500/15 text-sky-700 dark:text-sky-300"
                          : "bg-violet-500/15 text-violet-700 dark:text-violet-300"
                    )}
                  >
                    {note.category}
                  </span>
                </div>
                <p className="line-clamp-2 text-xs text-[var(--text-secondary)]">
                  {note.content}
                </p>
              </button>
            ))}
          </div>
        )}
      </section>

      {noteModalDate && (
        <DailyNoteModal
          dateKey={noteModalDate}
          existingNote={
            initialNotes.find((n) => n.date === noteModalDate) ?? null
          }
          dayStatusLabel="Daily Note"
          onClose={() => setNoteModalDate(null)}
        />
      )}
    </div>
  );
}
