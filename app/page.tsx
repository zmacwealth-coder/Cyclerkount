import Link from "next/link";
import { auth } from "@/lib/auth";
import {
  Activity,
  CalendarDays,
  Lock,
  ShieldCheck,
  Smartphone,
} from "lucide-react";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  let session = null;
  try {
    session = await auth();
  } catch (error) {
    console.error("[HomePage] Failed to resolve auth session:", error);
  }

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      <header className="border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-4 sm:px-6">
          <div className="flex items-center gap-2.5 font-display text-xl font-semibold">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[var(--accent-primary)] text-sm font-bold text-[var(--accent-foreground)]">
              CK
            </span>
            <span>CyclerKount</span>
          </div>

          <div className="flex items-center gap-3">
            {session?.user ? (
              <Link
                href="/dashboard"
                className="rounded-lg bg-[var(--accent-primary)] px-4 py-2 text-sm font-semibold text-[var(--accent-foreground)] transition-colors hover:bg-[var(--accent-hover)]"
              >
                Open Dashboard
              </Link>
            ) : (
              <>
                <Link
                  href="/auth/signin"
                  className="rounded-lg px-3.5 py-2 text-sm font-medium text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-muted)] hover:text-[var(--text-primary)]"
                >
                  Sign In
                </Link>
                <Link
                  href="/auth/signup"
                  className="rounded-lg bg-[var(--accent-primary)] px-4 py-2 text-sm font-semibold text-[var(--accent-foreground)] transition-colors hover:bg-[var(--accent-hover)]"
                >
                  Get Started
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-14 sm:px-6 sm:py-20">
        <section className="max-w-2xl">
          <div className="inline-flex items-center gap-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-1.5 text-xs font-medium text-[var(--text-secondary)]">
            <ShieldCheck className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
            <span>Privacy-first • Offline-capable PWA</span>
          </div>

          <h1 className="mt-6 font-display text-4xl font-semibold tracking-tight text-[var(--text-primary)] sm:text-5xl">
            Know your rhythm. Own your data.
          </h1>

          <p className="mt-4 text-base leading-relaxed text-[var(--text-secondary)] sm:text-lg">
            CyclerKount tracks your menstrual cycle, predicts upcoming phases
            from your personal rolling average, and analyzes 3M, 6M, and 1Y
            patterns—without ads, trackers, or third-party data brokering.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Link
              href={session?.user ? "/dashboard" : "/auth/signup"}
              className="rounded-xl bg-[var(--accent-primary)] px-6 py-3 text-sm font-semibold text-[var(--accent-foreground)] transition-colors hover:bg-[var(--accent-hover)]"
            >
              {session?.user ? "Go to Dashboard" : "Create Free Account"}
            </Link>
            {!session?.user && (
              <Link
                href="/auth/signin"
                className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-6 py-3 text-sm font-semibold text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-muted)]"
              >
                Sign In
              </Link>
            )}
          </div>
        </section>

        <section className="mt-16 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              icon: CalendarDays,
              title: "Phase Predictions",
              desc: "Clear cycle day counter, next period countdown, and ovulation window.",
            },
            {
              icon: Activity,
              title: "3M / 6M / 1Y Analytics",
              desc: "Regularity scores, standard deviation, and variance charts.",
            },
            {
              icon: Smartphone,
              title: "Offline Queue & Sync",
              desc: "Log period days even without signal and sync when reconnected.",
            },
            {
              icon: Lock,
              title: "Full Data Control",
              desc: "Export your complete history as JSON or delete your account anytime.",
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5"
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent-soft-text)]">
                  <Icon className="h-5 w-5" />
                </div>
                <h2 className="mt-4 text-base font-semibold text-[var(--text-primary)]">
                  {item.title}
                </h2>
                <p className="mt-1.5 text-sm leading-relaxed text-[var(--text-secondary)]">
                  {item.desc}
                </p>
              </div>
            );
          })}
        </section>
      </main>
    </div>
  );
}
