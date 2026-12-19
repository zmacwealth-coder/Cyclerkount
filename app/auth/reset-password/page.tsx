"use client";

import { Suspense, useActionState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { resetPasswordAction, type ActionState } from "@/actions/auth";
import { AuthCard } from "@/components/auth-card";

const initialState: ActionState = { success: false };

function ResetPasswordForm() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token") ?? "";
  const [state, formAction, isPending] = useActionState(
    resetPasswordAction,
    initialState
  );

  return (
    <form action={formAction} className="space-y-4">
      <input type="hidden" name="token" value={token} />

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

      {!token && (
        <p className="text-sm text-rose-600 dark:text-rose-400">
          Missing reset token. Please request a new password reset link.
        </p>
      )}

      <div>
        <label
          htmlFor="password"
          className="block text-sm font-medium text-[var(--text-primary)]"
        >
          New Password
        </label>
        <input
          id="password"
          name="password"
          type="password"
          required
          minLength={8}
          placeholder="At least 8 characters"
          className="mt-1.5 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
        />
        {state.errors?.password && (
          <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
            {state.errors.password[0]}
          </p>
        )}
      </div>

      <div>
        <label
          htmlFor="confirmPassword"
          className="block text-sm font-medium text-[var(--text-primary)]"
        >
          Confirm New Password
        </label>
        <input
          id="confirmPassword"
          name="confirmPassword"
          type="password"
          required
          minLength={8}
          placeholder="Re-enter password"
          className="mt-1.5 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
        />
        {state.errors?.confirmPassword && (
          <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
            {state.errors.confirmPassword[0]}
          </p>
        )}
      </div>

      <button
        type="submit"
        disabled={isPending || !token || state.success}
        className="w-full rounded-xl bg-[var(--accent-primary)] px-4 py-2.5 text-sm font-semibold text-[var(--accent-foreground)] transition-colors hover:bg-[var(--accent-hover)] disabled:opacity-60"
      >
        {isPending ? "Updating..." : "Update Password"}
      </button>
    </form>
  );
}

export default function ResetPasswordPage() {
  return (
    <AuthCard
      title="Set a new password"
      subtitle="Choose a strong password of at least 8 characters."
      footer={
        <Link
          href="/auth/signin"
          className="font-semibold text-[var(--accent-primary)] hover:underline"
        >
          Proceed to Sign In
        </Link>
      }
    >
      <Suspense fallback={<p className="text-sm">Loading...</p>}>
        <ResetPasswordForm />
      </Suspense>
    </AuthCard>
  );
}
