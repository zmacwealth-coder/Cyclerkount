"use server";

import { revalidatePath } from "next/cache";
import { requireAuthenticatedUserId, withUserContext } from "@/lib/db-scoped";
import { dailyNoteDateSchema, dailyNoteSchema } from "@/lib/validators";

export type NoteCategoryValue = "OBSERVATION" | "COMPLICATION" | "GENERAL";

export interface DailyNoteEntry {
  id: string;
  date: string;
  category: NoteCategoryValue;
  content: string;
  updatedAt: string;
}

export interface NoteActionResult {
  success: boolean;
  message: string;
  note?: DailyNoteEntry;
}

function parseUtcDateOnly(dateStr: string): Date {
  const [year, month, day] = dateStr.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day));
}

export async function upsertDailyNote(
  date: string,
  category: NoteCategoryValue,
  content: string
): Promise<NoteActionResult> {
  try {
    const userId = await requireAuthenticatedUserId();
    const parsed = dailyNoteSchema.safeParse({ date, category, content });

    if (!parsed.success) {
      const firstError =
        Object.values(parsed.error.flatten().fieldErrors).flat()[0] ??
        "Invalid note input.";
      return { success: false, message: firstError };
    }

    const utcDate = parseUtcDateOnly(parsed.data.date);

    const saved = await withUserContext(userId, (tx) =>
      tx.dailyNote.upsert({
        where: {
          userId_date: {
            userId,
            date: utcDate,
          },
        },
        create: {
          userId,
          date: utcDate,
          category: parsed.data.category,
          content: parsed.data.content,
        },
        update: {
          category: parsed.data.category,
          content: parsed.data.content,
        },
      })
    );

    revalidatePath("/dashboard");
    revalidatePath("/log");

    return {
      success: true,
      message: "Daily note saved.",
      note: {
        id: saved.id,
        date: saved.date.toISOString().slice(0, 10),
        category: saved.category,
        content: saved.content,
        updatedAt: saved.updatedAt.toISOString(),
      },
    };
  } catch {
    return { success: false, message: "Failed to save daily note." };
  }
}

export async function deleteDailyNote(date: string): Promise<NoteActionResult> {
  try {
    const userId = await requireAuthenticatedUserId();
    const parsed = dailyNoteDateSchema.safeParse(date);

    if (!parsed.success) {
      return { success: false, message: "Invalid date." };
    }

    const utcDate = parseUtcDateOnly(parsed.data);

    await withUserContext(userId, (tx) =>
      tx.dailyNote.deleteMany({
        where: {
          userId,
          date: utcDate,
        },
      })
    );

    revalidatePath("/dashboard");
    revalidatePath("/log");

    return {
      success: true,
      message: "Daily note deleted.",
    };
  } catch {
    return { success: false, message: "Failed to delete daily note." };
  }
}
