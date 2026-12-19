"use server";

import bcrypt from "bcryptjs";
import { revalidatePath } from "next/cache";
import { signOut } from "@/lib/auth";
import { requireAuthenticatedUserId, withUserContext } from "@/lib/db-scoped";
import { prisma } from "@/lib/prisma";
import {
  changePasswordSchema,
  linkContactSchema,
  updateProfileSchema,
} from "@/lib/validators";

export interface ProfileActionResult {
  success: boolean;
  message: string;
  data?: string;
}

export async function updateProfileAction(input: {
  name: string;
  cycleGoalDays: number;
  periodLengthDays: number;
}): Promise<ProfileActionResult> {
  try {
    const userId = await requireAuthenticatedUserId();
    const parsed = updateProfileSchema.safeParse(input);
    if (!parsed.success) {
      const firstErr =
        Object.values(parsed.error.flatten().fieldErrors).flat()[0] ??
        "Invalid profile settings.";
      return { success: false, message: firstErr };
    }

    await prisma.user.update({
      where: { id: userId },
      data: {
        name: parsed.data.name,
        cycleGoalDays: parsed.data.cycleGoalDays,
        periodLengthDays: parsed.data.periodLengthDays,
      },
    });

    revalidatePath("/profile");
    revalidatePath("/dashboard");
    revalidatePath("/analytics");
    return { success: true, message: "Profile preferences updated." };
  } catch {
    return { success: false, message: "Failed to update profile." };
  }
}

export async function changePasswordAction(input: {
  currentPassword?: string;
  newPassword: string;
  confirmPassword: string;
}): Promise<ProfileActionResult> {
  try {
    const userId = await requireAuthenticatedUserId();
    const parsed = changePasswordSchema.safeParse(input);
    if (!parsed.success) {
      const firstErr =
        Object.values(parsed.error.flatten().fieldErrors).flat()[0] ??
        "Invalid password input.";
      return { success: false, message: firstErr };
    }

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { passwordHash: true },
    });

    if (!user) {
      return { success: false, message: "Account not found." };
    }

    if (user.passwordHash) {
      if (!parsed.data.currentPassword) {
        return { success: false, message: "Current password is required." };
      }
      const valid = await bcrypt.compare(
        parsed.data.currentPassword,
        user.passwordHash
      );
      if (!valid) {
        return { success: false, message: "Current password is incorrect." };
      }
    }

    const passwordHash = await bcrypt.hash(parsed.data.newPassword, 12);
    await prisma.user.update({
      where: { id: userId },
      data: { passwordHash },
    });

    revalidatePath("/profile");
    return { success: true, message: "Password updated successfully." };
  } catch {
    return { success: false, message: "Failed to update password." };
  }
}

export async function linkContactAction(input: {
  email?: string;
  phone?: string;
}): Promise<ProfileActionResult> {
  try {
    const userId = await requireAuthenticatedUserId();
    const parsed = linkContactSchema.safeParse(input);
    if (!parsed.success) {
      const firstErr =
        Object.values(parsed.error.flatten().fieldErrors).flat()[0] ??
        "Invalid contact details.";
      return { success: false, message: firstErr };
    }

    const cleanEmail = parsed.data.email?.trim().toLowerCase() || null;
    const cleanPhone = parsed.data.phone?.replace(/[\s()-]/g, "") || null;

    if (!cleanEmail && !cleanPhone) {
      return {
        success: false,
        message: "Provide an email address or phone number.",
      };
    }

    if (cleanEmail) {
      const existingEmail = await prisma.user.findFirst({
        where: { email: cleanEmail, NOT: { id: userId } },
      });
      if (existingEmail) {
        return {
          success: false,
          message: "This email is already linked to another account.",
        };
      }
    }

    if (cleanPhone) {
      const existingPhone = await prisma.user.findFirst({
        where: { phone: cleanPhone, NOT: { id: userId } },
      });
      if (existingPhone) {
        return {
          success: false,
          message: "This phone number is already linked to another account.",
        };
      }
    }

    await prisma.user.update({
      where: { id: userId },
      data: {
        ...(cleanEmail !== null ? { email: cleanEmail } : {}),
        ...(cleanPhone !== null ? { phone: cleanPhone } : {}),
      },
    });

    revalidatePath("/profile");
    return { success: true, message: "Contact information updated." };
  } catch {
    return { success: false, message: "Failed to update contact details." };
  }
}

export async function exportUserDataAction(): Promise<ProfileActionResult> {
  try {
    const userId = await requireAuthenticatedUserId();
    const user = await withUserContext(userId, (tx) =>
      tx.user.findUnique({
        where: { id: userId },
        select: {
          id: true,
          name: true,
          email: true,
          phone: true,
          cycleGoalDays: true,
          periodLengthDays: true,
          createdAt: true,
          cycleLogs: {
            where: { userId },
            orderBy: { startDate: "desc" },
            select: {
              id: true,
              startDate: true,
              endDate: true,
              flowIntensity: true,
              symptoms: true,
              notes: true,
              createdAt: true,
            },
          },
          dailyNotes: {
            where: { userId },
            orderBy: { date: "desc" },
            select: {
              id: true,
              date: true,
              category: true,
              content: true,
              createdAt: true,
              updatedAt: true,
            },
          },
        },
      })
    );

    if (!user) {
      return { success: false, message: "User not found." };
    }

    return {
      success: true,
      message: "Export ready.",
      data: JSON.stringify(
        {
          exportedAt: new Date().toISOString(),
          app: "CyclerKount",
          profile: {
            id: user.id,
            name: user.name,
            email: user.email,
            phone: user.phone,
            cycleGoalDays: user.cycleGoalDays,
            periodLengthDays: user.periodLengthDays,
            createdAt: user.createdAt,
          },
          cycleLogs: user.cycleLogs,
          dailyNotes: user.dailyNotes,
        },
        null,
        2
      ),
    };
  } catch {
    return { success: false, message: "Failed to export data." };
  }
}

export async function deleteAccountAction(): Promise<ProfileActionResult> {
  try {
    const userId = await requireAuthenticatedUserId();
    await withUserContext(userId, (tx) =>
      tx.user.delete({ where: { id: userId } })
    );
    await signOut({ redirectTo: "/" });
    return { success: true, message: "Account deleted." };
  } catch (error) {
    // NextAuth signOut throws NEXT_REDIRECT which must propagate
    if (error instanceof Error && error.message === "NEXT_REDIRECT") {
      throw error;
    }
    if (
      typeof error === "object" &&
      error !== null &&
      "digest" in error &&
      String((error as { digest: unknown }).digest).startsWith("NEXT_REDIRECT")
    ) {
      throw error;
    }
    return { success: false, message: "Failed to delete account." };
  }
}
