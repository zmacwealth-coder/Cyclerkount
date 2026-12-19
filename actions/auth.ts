"use server";

import crypto from "crypto";
import bcrypt from "bcryptjs";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { AuthError } from "next-auth";
import { isGoogleOAuthConfigured } from "@/lib/env";
import { prisma } from "@/lib/prisma";
import { signIn, signOut } from "@/lib/auth";
import { sendPasswordResetNotification } from "@/lib/notifications";
import {
  forgotPasswordSchema,
  normalizeIdentifier,
  resetPasswordSchema,
  signInSchema,
  signUpSchema,
} from "@/lib/validators";

export interface ActionState {
  success: boolean;
  message?: string;
  errors?: Record<string, string[]>;
}

function hashToken(rawToken: string): string {
  return crypto.createHash("sha256").update(rawToken).digest("hex");
}

export async function signUpAction(
  _prevState: ActionState,
  formData: FormData
): Promise<ActionState> {
  const raw = {
    name: String(formData.get("name") ?? ""),
    identifier: String(formData.get("identifier") ?? ""),
    password: String(formData.get("password") ?? ""),
  };

  const parsed = signUpSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      success: false,
      message: "Please fix the highlighted fields.",
      errors: parsed.error.flatten().fieldErrors,
    };
  }

  const norm = normalizeIdentifier(parsed.data.identifier);

  try {
    const existing =
      norm.type === "email"
        ? await prisma.user.findUnique({ where: { email: norm.value } })
        : await prisma.user.findUnique({ where: { phone: norm.value } });

    if (existing) {
      return {
        success: false,
        message: `An account with this ${norm.type} already exists.`,
      };
    }

    const passwordHash = await bcrypt.hash(parsed.data.password, 12);

    await prisma.user.create({
      data: {
        name: parsed.data.name,
        email: norm.type === "email" ? norm.value : null,
        phone: norm.type === "phone" ? norm.value : null,
        passwordHash,
      },
    });
  } catch (error) {
    console.error("[signUpAction] Database error during sign-up:", error);
    return {
      success: false,
      message:
        "Unable to create your account right now. Please verify your connection and try again.",
    };
  }

  try {
    await signIn("credentials", {
      identifier: parsed.data.identifier,
      password: parsed.data.password,
      redirectTo: "/dashboard",
    });
  } catch (error) {
    if (error instanceof AuthError) {
      return {
        success: false,
        message: "Account created, but automatic sign-in failed. Please sign in.",
      };
    }
    throw error;
  }

  return { success: true };
}

export async function signInWithCredentialsAction(
  _prevState: ActionState,
  formData: FormData
): Promise<ActionState> {
  const raw = {
    identifier: String(formData.get("identifier") ?? ""),
    password: String(formData.get("password") ?? ""),
  };

  const parsed = signInSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      success: false,
      message: "Please enter your email or phone and password.",
      errors: parsed.error.flatten().fieldErrors,
    };
  }

  try {
    await signIn("credentials", {
      identifier: parsed.data.identifier,
      password: parsed.data.password,
      redirectTo: "/dashboard",
    });
  } catch (error) {
    if (error instanceof AuthError) {
      return {
        success: false,
        message: "Invalid email/phone or password.",
      };
    }
    throw error;
  }

  return { success: true };
}

export async function signInWithGoogleAction() {
  if (!isGoogleOAuthConfigured) {
    redirect("/auth/error?error=Configuration");
  }
  await signIn("google", { redirectTo: "/dashboard" });
}

export async function signOutAction() {
  await signOut({ redirectTo: "/auth/signin" });
}

export async function requestPasswordResetAction(
  _prevState: ActionState,
  formData: FormData
): Promise<ActionState> {
  const raw = {
    identifier: String(formData.get("identifier") ?? ""),
  };

  const parsed = forgotPasswordSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      success: false,
      message: "Enter a valid email address or phone number.",
      errors: parsed.error.flatten().fieldErrors,
    };
  }

  const norm = normalizeIdentifier(parsed.data.identifier);
  const user =
    norm.type === "email"
      ? await prisma.user.findUnique({ where: { email: norm.value } })
      : await prisma.user.findUnique({ where: { phone: norm.value } });

  if (user) {
    const rawToken = crypto.randomBytes(32).toString("hex");
    const hashedToken = hashToken(rawToken);
    const expiresAt = new Date(Date.now() + 30 * 60 * 1000);

    await prisma.passwordResetToken.deleteMany({
      where: { identifier: norm.value },
    });

    await prisma.passwordResetToken.create({
      data: {
        identifier: norm.value,
        token: hashedToken,
        expiresAt,
      },
    });

    const requestHeaders = await headers();
    const host =
      requestHeaders.get("x-forwarded-host") ?? requestHeaders.get("host");
    const proto = requestHeaders.get("x-forwarded-proto") ?? "https";
    const baseUrl =
      process.env.AUTH_URL ??
      (host ? `${proto}://${host}` : undefined) ??
      (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "");
    const resetUrl = `${baseUrl}/auth/reset-password?token=${rawToken}`;

    await sendPasswordResetNotification({
      recipient: norm.value,
      channel: norm.type === "email" ? "email" : "sms",
      subject: "Reset your CyclerKount password",
      message: `Reset your CyclerKount password using this link (expires in 30 minutes): ${resetUrl}`,
      resetUrl,
    });
  }

  return {
    success: true,
    message:
      "If an account matches that email or phone, a reset link has been sent.",
  };
}

export async function resetPasswordAction(
  _prevState: ActionState,
  formData: FormData
): Promise<ActionState> {
  const raw = {
    token: String(formData.get("token") ?? ""),
    password: String(formData.get("password") ?? ""),
    confirmPassword: String(formData.get("confirmPassword") ?? ""),
  };

  const parsed = resetPasswordSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      success: false,
      message: "Please check your password inputs.",
      errors: parsed.error.flatten().fieldErrors,
    };
  }

  const hashedToken = hashToken(parsed.data.token);
  const record = await prisma.passwordResetToken.findUnique({
    where: { token: hashedToken },
  });

  if (!record || record.expiresAt.getTime() < Date.now()) {
    return {
      success: false,
      message: "This reset link is invalid or has expired.",
    };
  }

  const norm = normalizeIdentifier(record.identifier);
  const user =
    norm.type === "email"
      ? await prisma.user.findUnique({ where: { email: norm.value } })
      : await prisma.user.findUnique({ where: { phone: norm.value } });

  if (!user) {
    return {
      success: false,
      message: "Account not found.",
    };
  }

  const passwordHash = await bcrypt.hash(parsed.data.password, 12);

  await prisma.$transaction([
    prisma.user.update({
      where: { id: user.id },
      data: { passwordHash },
    }),
    prisma.passwordResetToken.deleteMany({
      where: { identifier: record.identifier },
    }),
  ]);

  return {
    success: true,
    message: "Your password has been updated. You can now sign in.",
  };
}
