"use server";

import { revalidatePath } from "next/cache";
import { requireAuthenticatedUserId, withUserContext } from "@/lib/db-scoped";
import { toUtcDay } from "@/lib/cycle-math";
import { cycleLogSchema } from "@/lib/validators";

export interface CycleActionResult {
  success: boolean;
  message: string;
  id?: string;
}

function parseUtcDateString(dateStr: string): Date {
  const [year, month, day] = dateStr.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day));
}

function revalidateCycleViews() {
  revalidatePath("/dashboard");
  revalidatePath("/log");
  revalidatePath("/analytics");
}

export async function createCycleLogAction(input: {
  startDate: string;
  endDate?: string | null;
  flowIntensity: "LIGHT" | "MEDIUM" | "HEAVY";
  symptoms?: string[];
  notes?: string | null;
}): Promise<CycleActionResult> {
  try {
    const userId = await requireAuthenticatedUserId();
    const parsed = cycleLogSchema.safeParse(input);
    if (!parsed.success) {
      const firstError =
        Object.values(parsed.error.flatten().fieldErrors).flat()[0] ??
        "Invalid cycle log data";
      return { success: false, message: firstError };
    }

    const startDate = parseUtcDateString(parsed.data.startDate);
    const endDate = parsed.data.endDate
      ? parseUtcDateString(parsed.data.endDate)
      : null;

    const created = await withUserContext(userId, (tx) =>
      tx.cycleLog.create({
        data: {
          userId,
          startDate,
          endDate,
          flowIntensity: parsed.data.flowIntensity,
          symptoms: parsed.data.symptoms,
          notes: parsed.data.notes || null,
        },
      })
    );

    revalidateCycleViews();
    return {
      success: true,
      message: "Cycle log saved.",
      id: created.id,
    };
  } catch {
    return { success: false, message: "Failed to save cycle log." };
  }
}

export async function updateCycleLogAction(
  id: string,
  input: {
    startDate: string;
    endDate?: string | null;
    flowIntensity: "LIGHT" | "MEDIUM" | "HEAVY";
    symptoms?: string[];
    notes?: string | null;
  }
): Promise<CycleActionResult> {
  try {
    const userId = await requireAuthenticatedUserId();
    const parsed = cycleLogSchema.safeParse(input);
    if (!parsed.success) {
      const firstError =
        Object.values(parsed.error.flatten().fieldErrors).flat()[0] ??
        "Invalid cycle log data";
      return { success: false, message: firstError };
    }

    const startDate = parseUtcDateString(parsed.data.startDate);
    const endDate = parsed.data.endDate
      ? parseUtcDateString(parsed.data.endDate)
      : null;

    const updated = await withUserContext(userId, async (tx) => {
      const existing = await tx.cycleLog.findFirst({
        where: { id, userId },
        select: { id: true },
      });
      if (!existing) {
        return null;
      }

      return tx.cycleLog.update({
        where: { id: existing.id },
        data: {
          startDate,
          endDate,
          flowIntensity: parsed.data.flowIntensity,
          symptoms: parsed.data.symptoms,
          notes: parsed.data.notes || null,
        },
      });
    });

    if (!updated) {
      return { success: false, message: "Cycle log not found." };
    }

    revalidateCycleViews();
    return { success: true, message: "Cycle log updated.", id };
  } catch {
    return { success: false, message: "Failed to update cycle log." };
  }
}

export async function deleteCycleLogAction(
  id: string
): Promise<CycleActionResult> {
  try {
    const userId = await requireAuthenticatedUserId();

    const deleted = await withUserContext(userId, (tx) =>
      tx.cycleLog.deleteMany({
        where: { id, userId },
      })
    );

    if (deleted.count === 0) {
      return { success: false, message: "Cycle log not found." };
    }

    revalidateCycleViews();
    return { success: true, message: "Cycle log deleted." };
  } catch {
    return { success: false, message: "Failed to delete cycle log." };
  }
}

export async function quickLogPeriodAction(): Promise<CycleActionResult> {
  try {
    const userId = await requireAuthenticatedUserId();
    const today = toUtcDay(new Date());
    const fourteenDaysAgo = new Date(today.getTime() - 14 * 86_400_000);

    const result = await withUserContext(userId, async (tx) => {
      const latestOpen = await tx.cycleLog.findFirst({
        where: {
          userId,
          endDate: null,
          startDate: { lte: today },
        },
        orderBy: { startDate: "desc" },
      });

      if (latestOpen && latestOpen.startDate >= fourteenDaysAgo) {
        await tx.cycleLog.update({
          where: { id: latestOpen.id },
          data: { endDate: today },
        });
        return {
          message: "Period end date logged for today.",
          id: latestOpen.id,
        };
      }

      const created = await tx.cycleLog.create({
        data: {
          userId,
          startDate: today,
          flowIntensity: "MEDIUM",
          symptoms: [],
        },
      });
      return {
        message: "Period start logged for today.",
        id: created.id,
      };
    });

    revalidateCycleViews();
    return {
      success: true,
      message: result.message,
      id: result.id,
    };
  } catch {
    return { success: false, message: "Could not log period." };
  }
}

