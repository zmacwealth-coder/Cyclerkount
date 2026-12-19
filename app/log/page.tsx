import { redirect } from "next/navigation";
import type { DailyNoteEntry } from "@/actions/notes";
import { auth } from "@/lib/auth";
import { withUserContext } from "@/lib/db-scoped";
import type { CycleLogEntry } from "@/lib/cycle-math";
import { AppShell } from "@/components/app-shell";
import { LogClient } from "@/components/log-client";

export const dynamic = "force-dynamic";

export default async function LogPage({
  searchParams,
}: {
  searchParams: Promise<{ date?: string }>;
}) {
  const session = await auth();
  if (!session?.user?.id) {
    redirect("/auth/signin");
  }

  const params = await searchParams;
  const initialDate =
    params.date && /^\d{4}-\d{2}-\d{2}$/.test(params.date)
      ? params.date
      : undefined;

  const userId = session.user.id;
  const [rawLogs, rawNotes] = await withUserContext(userId, (tx) =>
    Promise.all([
      tx.cycleLog.findMany({
        where: { userId },
        orderBy: { startDate: "desc" },
      }),
      tx.dailyNote.findMany({
        where: { userId },
        orderBy: { date: "desc" },
      }),
    ])
  );

  const logs: CycleLogEntry[] = rawLogs.map((l) => ({
    id: l.id,
    startDate: l.startDate.toISOString(),
    endDate: l.endDate ? l.endDate.toISOString() : null,
    flowIntensity: l.flowIntensity,
    symptoms: l.symptoms,
    notes: l.notes,
  }));

  const dailyNotes: DailyNoteEntry[] = rawNotes.map((n) => ({
    id: n.id,
    date: n.date.toISOString().slice(0, 10),
    category: n.category,
    content: n.content,
    updatedAt: n.updatedAt.toISOString(),
  }));

  return (
    <AppShell>
      <LogClient
        initialLogs={logs}
        initialNotes={dailyNotes}
        initialDate={initialDate}
      />
    </AppShell>
  );
}
