import { redirect } from "next/navigation";
import type { DailyNoteEntry } from "@/actions/notes";
import { auth } from "@/lib/auth";
import { withUserContext } from "@/lib/db-scoped";
import { getDashboardPrediction, type CycleLogEntry } from "@/lib/cycle-math";
import { AppShell } from "@/components/app-shell";
import { DashboardClient } from "@/components/dashboard-client";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const session = await auth();
  if (!session?.user?.id) {
    redirect("/auth/signin");
  }

  const userId = session.user.id;
  const user = await withUserContext(userId, (tx) =>
    tx.user.findUnique({
      where: { id: userId },
      select: {
        name: true,
        cycleGoalDays: true,
        periodLengthDays: true,
        cycleLogs: {
          where: { userId },
          orderBy: { startDate: "asc" },
        },
        dailyNotes: {
          where: { userId },
          orderBy: { date: "desc" },
        },
      },
    })
  );

  if (!user) {
    redirect("/auth/signin");
  }

  const logs: CycleLogEntry[] = user.cycleLogs.map((l) => ({
    id: l.id,
    startDate: l.startDate.toISOString(),
    endDate: l.endDate ? l.endDate.toISOString() : null,
    flowIntensity: l.flowIntensity,
    symptoms: l.symptoms,
    notes: l.notes,
  }));

  const dailyNotes: DailyNoteEntry[] = user.dailyNotes.map((n) => ({
    id: n.id,
    date: n.date.toISOString().slice(0, 10),
    category: n.category,
    content: n.content,
    updatedAt: n.updatedAt.toISOString(),
  }));

  const now = new Date();
  const prediction = getDashboardPrediction(
    logs,
    now,
    user.cycleGoalDays,
    user.periodLengthDays
  );

  return (
    <AppShell>
      <DashboardClient
        userName={user.name ?? "there"}
        serverNowIso={now.toISOString()}
        logs={logs}
        dailyNotes={dailyNotes}
        prediction={{
          ...prediction,
          nextPredictedStart: prediction.nextPredictedStart
            ? prediction.nextPredictedStart.toISOString()
            : null,
          nextPredictedEnd: prediction.nextPredictedEnd
            ? prediction.nextPredictedEnd.toISOString()
            : null,
          ovulationWindow: prediction.ovulationWindow
            ? {
                start: prediction.ovulationWindow.start.toISOString(),
                end: prediction.ovulationWindow.end.toISOString(),
              }
            : null,
        }}
      />
    </AppShell>
  );
}
