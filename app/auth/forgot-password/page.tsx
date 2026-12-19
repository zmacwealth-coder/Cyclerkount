"use client";

import { useActionState } from "react";
import Link from "next/link";
import { requestPasswordResetAction, type ActionState } from "@/actions/auth";
import { AuthCard } from "@/components/auth-card";

const initialState: ActionState = { success: false };

export default function ForgotPasswordPage() {
  const [state, formAction, isPending] = useActionState(
    requestPasswordResetAction,
    initialState
  );

  return (
    <AuthCard
      title="Reset your password"
      subtitle="Enter the email or phone number associated with your account."
      footer={
        <Link
          href="/auth/signin"
          className="font-semibold text-[var(--accent-primary)] hover:underline"
        >
          Back to Sign In
        </Link>
      }
    >
      <form action={formAction} className="space-y-4">
        {state.message && (
          <div
            role="status"
            className={`rounded-xl border px-3.5 py-2.5 text-sm ${
              state.success
                ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                : "border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-300"
            }`}
          >
            {state.message}
          </div>
        )}

        <div>
          <label
            htmlFor="identifier"
            className="block text-sm font-medium text-[var(--text-primary)]"
          >
            Email or Phone Number
          </label>
          <input
            id="identifier"
            name="identifier"
            type="text"
            required
            placeholder="you@example.com or +14155551234"
            className="mt-1.5 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/70 focus:border-[var(--accent-primary)] focus:outline-none"
          />
        </div>

        <button
          type="submit"
          disabled={isPending}
          className="w-full rounded-xl bg-[var(--accent-primary)] px-4 py-2.5 text-sm font-semibold text-[var(--accent-foreground)] transition-colors hover:bg-[var(--accent-hover)] disabled:opacity-60"
        >
          {isPending ? "Sending reset link..." : "Send Reset Link"}
        </button>
      </form>
    </AuthCard>
  );
}
