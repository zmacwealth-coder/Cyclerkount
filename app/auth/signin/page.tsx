"use client";

import { useActionState } from "react";
import Link from "next/link";
import {
  signInWithCredentialsAction,
  signInWithGoogleAction,
  type ActionState,
} from "@/actions/auth";
import { AuthCard, GoogleDividerButton } from "@/components/auth-card";

const initialState: ActionState = { success: false };

export default function SignInPage() {
  const [state, formAction, isPending] = useActionState(
    signInWithCredentialsAction,
    initialState
  );

  return (
    <AuthCard
      title="Welcome back"
      subtitle="Sign in with Google, your email, or your phone number."
      footer={
        <>
          New to CyclerKount?{" "}
          <Link
            href="/auth/signup"
            className="font-semibold text-[var(--accent-primary)] hover:underline"
          >
            Create an account
          </Link>
        </>
      }
    >
      <GoogleDividerButton
        action={signInWithGoogleAction}
        label="Continue with Google"
      />

      <form action={formAction} className="space-y-4">
        {state.message && (
          <div
            role="alert"
            className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-sm text-rose-700 dark:text-rose-300"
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
            autoComplete="username"
            placeholder="you@example.com or +14155551234"
            className="mt-1.5 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/70 focus:border-[var(--accent-primary)] focus:outline-none"
          />
          {state.errors?.identifier && (
            <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
              {state.errors.identifier[0]}
            </p>
          )}
        </div>

        <div>
          <div className="flex items-center justify-between">
            <label
              htmlFor="password"
              className="block text-sm font-medium text-[var(--text-primary)]"
            >
              Password
            </label>
            <Link
              href="/auth/forgot-password"
              className="text-xs font-medium text-[var(--accent-primary)] hover:underline"
            >
              Forgot password?
            </Link>
          </div>
          <input
            id="password"
            name="password"
            type="password"
            required
            autoComplete="current-password"
            placeholder="••••••••"
            className="mt-1.5 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/70 focus:border-[var(--accent-primary)] focus:outline-none"
          />
        </div>

        <button
          type="submit"
          disabled={isPending}
          className="w-full rounded-xl bg-[var(--accent-primary)] px-4 py-2.5 text-sm font-semibold text-[var(--accent-foreground)] transition-colors hover:bg-[var(--accent-hover)] disabled:opacity-60"
        >
          {isPending ? "Signing in..." : "Sign In"}
        </button>
      </form>
    </AuthCard>
  );
}
