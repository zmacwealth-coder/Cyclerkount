"use client";

import { useActionState } from "react";
import Link from "next/link";
import {
  signInWithGoogleAction,
  signUpAction,
  type ActionState,
} from "@/actions/auth";
import { AuthCard, GoogleDividerButton } from "@/components/auth-card";

const initialState: ActionState = { success: false };

export default function SignUpPage() {
  const [state, formAction, isPending] = useActionState(
    signUpAction,
    initialState
  );

  return (
    <AuthCard
      title="Create your account"
      subtitle="Private, encrypted cycle tracking with email, phone, or Google."
      footer={
        <>
          Already have an account?{" "}
          <Link
            href="/auth/signin"
            className="font-semibold text-[var(--accent-primary)] hover:underline"
          >
            Sign in
          </Link>
        </>
      }
    >
      <GoogleDividerButton
        action={signInWithGoogleAction}
        label="Sign up with Google"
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
            htmlFor="name"
            className="block text-sm font-medium text-[var(--text-primary)]"
          >
            Display Name
          </label>
          <input
            id="name"
            name="name"
            type="text"
            required
            autoComplete="name"
            placeholder="Maya"
            className="mt-1.5 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/70 focus:border-[var(--accent-primary)] focus:outline-none"
          />
          {state.errors?.name && (
            <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
              {state.errors.name[0]}
            </p>
          )}
        </div>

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
          <label
            htmlFor="password"
            className="block text-sm font-medium text-[var(--text-primary)]"
          >
            Password
          </label>
          <input
            id="password"
            name="password"
            type="password"
            required
            minLength={8}
            autoComplete="new-password"
            placeholder="At least 8 characters"
            className="mt-1.5 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/70 focus:border-[var(--accent-primary)] focus:outline-none"
          />
          {state.errors?.password && (
            <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
              {state.errors.password[0]}
            </p>
          )}
        </div>

        <button
          type="submit"
          disabled={isPending}
          className="w-full rounded-xl bg-[var(--accent-primary)] px-4 py-2.5 text-sm font-semibold text-[var(--accent-foreground)] transition-colors hover:bg-[var(--accent-hover)] disabled:opacity-60"
        >
          {isPending ? "Creating account..." : "Create Account"}
        </button>
      </form>
    </AuthCard>
  );
}
