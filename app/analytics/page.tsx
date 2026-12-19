import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { withUserContext } from "@/lib/db-scoped";
import {
  getAnalyticsBreakdown,
  type CycleLogEntry,
} from "@/lib/cycle-math";
import { AppShell } from "@/components/app-shell";
import { AnalyticsClient } from "@/components/analytics-client";

export const dynamic = "force-dynamic";

type AnalyticsViewTimeframe = "3M" | "6M" | "1Y";

export default async function AnalyticsPage() {
  const session = await auth();
  if (!session?.user?.id) {
    redirect("/auth/signin");
  }

  const userId = session.user.id;
  const user = await withUserContext(userId, (tx) =>
    tx.user.findUnique({
      where: { id: userId },
      select: {
        cycleGoalDays: true,
        periodLengthDays: true,
        cycleLogs: {
          where: { userId },
          orderBy: { startDate: "asc" },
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

  const now = new Date();
  const breakdowns: Record<
    AnalyticsViewTimeframe,
    ReturnType<typeof getAnalyticsBreakdown>
  > = {
    "3M": getAnalyticsBreakdown(
      logs,
      "3M",
      now,
      user.cycleGoalDays,
      user.periodLengthDays
    ),
    "6M": getAnalyticsBreakdown(
      logs,
      "6M",
      now,
      user.cycleGoalDays,
      user.periodLengthDays
    ),
    "1Y": getAnalyticsBreakdown(
      logs,
      "1Y",
      now,
      user.cycleGoalDays,
      user.periodLengthDays
    ),
  };

  return (
    <AppShell>
      <AnalyticsClient
        breakdowns={breakdowns}
        cycleGoalDays={user.cycleGoalDays}
      />
    </AppShell>
  );
}
