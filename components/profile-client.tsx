"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  Download,
  KeyRound,
  LogOut,
  Shield,
  Sliders,
  Trash2,
} from "lucide-react";
import { signOutAction } from "@/actions/auth";
import {
  changePasswordAction,
  deleteAccountAction,
  exportUserDataAction,
  linkContactAction,
  updateProfileAction,
} from "@/actions/profile";
import { ExportReportControls } from "@/components/export-report-controls";
import { useTheme, type ThemeMode } from "@/components/theme-provider";
import { cn } from "@/lib/utils";

interface ProfileProps {
  name: string;
  email: string;
  phone: string;
  hasPassword: boolean;
  cycleGoalDays: number;
  periodLengthDays: number;
  linkedProviders: string[];
}

export function ProfileClient({ profile }: { profile: ProfileProps }) {
  const router = useRouter();
  const { theme, setTheme } = useTheme();
  const [isPending, startTransition] = useTransition();

  const [name, setName] = useState(profile.name);
  const [cycleGoalDays, setCycleGoalDays] = useState(profile.cycleGoalDays);
  const [periodLengthDays, setPeriodLengthDays] = useState(
    profile.periodLengthDays
  );
  const [profileMsg, setProfileMsg] = useState<{
    ok: boolean;
    text: string;
  } | null>(null);

  const [email, setEmail] = useState(profile.email);
  const [phone, setPhone] = useState(profile.phone);
  const [contactMsg, setContactMsg] = useState<{
    ok: boolean;
    text: string;
  } | null>(null);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [pwMsg, setPwMsg] = useState<{ ok: boolean; text: string } | null>(
    null
  );

  const [confirmDelete, setConfirmDelete] = useState(false);

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    startTransition(async () => {
      const res = await updateProfileAction({
        name,
        cycleGoalDays,
        periodLengthDays,
      });
      setProfileMsg({ ok: res.success, text: res.message });
      if (res.success) router.refresh();
    });
  };

  const handleSaveContact = (e: React.FormEvent) => {
    e.preventDefault();
    startTransition(async () => {
      const res = await linkContactAction({ email, phone });
      setContactMsg({ ok: res.success, text: res.message });
      if (res.success) router.refresh();
    });
  };

  const handleChangePassword = (e: React.FormEvent) => {
    e.preventDefault();
    startTransition(async () => {
      const res = await changePasswordAction({
        currentPassword: currentPassword || undefined,
        newPassword,
        confirmPassword,
      });
      setPwMsg({ ok: res.success, text: res.message });
      if (res.success) {
        setCurrentPassword("");
        setNewPassword("");
        setConfirmPassword("");
        router.refresh();
      }
    });
  };

  const handleExport = () => {
    startTransition(async () => {
      const res = await exportUserDataAction();
      if (res.success && res.data) {
        const blob = new Blob([res.data], { type: "application/json" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `cyclerkount-export-${new Date().toISOString().slice(0, 10)}.json`;
        a.click();
        URL.revokeObjectURL(url);
      }
    });
  };

  const handleDeleteAccount = () => {
    startTransition(async () => {
      await deleteAccountAction();
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-semibold text-[var(--text-primary)] sm:text-3xl">
            Profile & Security
          </h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Personalize your cycle baselines, appearance, and account security.
          </p>
        </div>

        <form action={signOutAction}>
          <button
            type="submit"
            className="inline-flex items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-2 text-sm font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-muted)]"
          >
            <LogOut className="h-4 w-4" />
            Sign Out
          </button>
        </form>
      </div>

      {/* Personalization */}
      <section className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-sm sm:p-6">
        <div className="flex items-center gap-2">
          <Sliders className="h-5 w-5 text-[var(--accent-primary)]" />
          <h2 className="font-display text-xl font-semibold text-[var(--text-primary)]">
            Cycle Baseline & Appearance
          </h2>
        </div>

        <form onSubmit={handleSaveProfile} className="mt-5 space-y-4">
          {profileMsg && (
            <p
              className={cn(
                "rounded-xl px-3.5 py-2 text-sm",
                profileMsg.ok
                  ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                  : "bg-rose-500/10 text-rose-700 dark:text-rose-300"
              )}
            >
              {profileMsg.text}
            </p>
          )}

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label
                htmlFor="name"
                className="block text-sm font-medium text-[var(--text-primary)]"
              >
                Display Name
              </label>
              <input
                id="name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="cycleGoalDays"
                className="block text-sm font-medium text-[var(--text-primary)]"
              >
                Avg Cycle Goal (days)
              </label>
              <input
                id="cycleGoalDays"
                type="number"
                min={18}
                max={60}
                required
                value={cycleGoalDays}
                onChange={(e) => setCycleGoalDays(Number(e.target.value))}
                className="mt-1.5 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="periodLengthDays"
                className="block text-sm font-medium text-[var(--text-primary)]"
              >
                Avg Period Length (days)
              </label>
              <input
                id="periodLengthDays"
                type="number"
                min={1}
                max={14}
                required
                value={periodLengthDays}
                onChange={(e) => setPeriodLengthDays(Number(e.target.value))}
                className="mt-1.5 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
            <div className="flex items-center gap-2">
              <span className="text-sm font-medium text-[var(--text-primary)]">
                Theme:
              </span>
              {(["light", "dark", "system"] as ThemeMode[]).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setTheme(mode)}
                  className={cn(
                    "rounded-lg border px-3 py-1.5 text-xs font-semibold capitalize transition-colors",
                    theme === mode
                      ? "border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--accent-soft-text)]"
                      : "border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-secondary)]"
                  )}
                >
                  {mode}
                </button>
              ))}
            </div>

            <button
              type="submit"
              disabled={isPending}
              className="rounded-xl bg-[var(--accent-primary)] px-5 py-2.5 text-sm font-semibold text-[var(--accent-foreground)] hover:bg-[var(--accent-hover)] disabled:opacity-60"
            >
              Save Preferences
            </button>
          </div>
        </form>
      </section>

      {/* Linked Auth Methods */}
      <section className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-sm sm:p-6">
        <div className="flex items-center gap-2">
          <Shield className="h-5 w-5 text-[var(--accent-primary)]" />
          <h2 className="font-display text-xl font-semibold text-[var(--text-primary)]">
            Linked Auth Methods
          </h2>
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          <span className="rounded-full bg-[var(--bg-muted)] px-3 py-1 text-xs font-medium text-[var(--text-primary)]">
            Google OAuth:{" "}
            {profile.linkedProviders.includes("google")
              ? "Connected"
              : "Not connected"}
          </span>
          <span className="rounded-full bg-[var(--bg-muted)] px-3 py-1 text-xs font-medium text-[var(--text-primary)]">
            Password: {profile.hasPassword ? "Set" : "Not set"}
          </span>
        </div>

        <form onSubmit={handleSaveContact} className="mt-5 space-y-4">
          {contactMsg && (
            <p
              className={cn(
                "rounded-xl px-3.5 py-2 text-sm",
                contactMsg.ok
                  ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                  : "bg-rose-500/10 text-rose-700 dark:text-rose-300"
              )}
            >
              {contactMsg.text}
            </p>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="email"
                className="block text-sm font-medium text-[var(--text-primary)]"
              >
                Email Address
              </label>
              <input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="mt-1.5 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="phone"
                className="block text-sm font-medium text-[var(--text-primary)]"
              >
                Phone Number
              </label>
              <input
                id="phone"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+14155551234"
                className="mt-1.5 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
              />
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={isPending}
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-4 py-2 text-sm font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-muted)]"
            >
              Update Contact Info
            </button>
          </div>
        </form>
      </section>

      {/* Password */}
      <section className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-sm sm:p-6">
        <div className="flex items-center gap-2">
          <KeyRound className="h-5 w-5 text-[var(--accent-primary)]" />
          <h2 className="font-display text-xl font-semibold text-[var(--text-primary)]">
            {profile.hasPassword ? "Change Password" : "Set a Password"}
          </h2>
        </div>

        <form onSubmit={handleChangePassword} className="mt-5 space-y-4">
          {pwMsg && (
            <p
              className={cn(
                "rounded-xl px-3.5 py-2 text-sm",
                pwMsg.ok
                  ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                  : "bg-rose-500/10 text-rose-700 dark:text-rose-300"
              )}
            >
              {pwMsg.text}
            </p>
          )}

          <div className="grid gap-4 sm:grid-cols-3">
            {profile.hasPassword && (
              <div>
                <label
                  htmlFor="currentPassword"
                  className="block text-sm font-medium text-[var(--text-primary)]"
                >
                  Current Password
                </label>
                <input
                  id="currentPassword"
                  type="password"
                  required
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
                />
              </div>
            )}

            <div>
              <label
                htmlFor="newPassword"
                className="block text-sm font-medium text-[var(--text-primary)]"
              >
                New Password
              </label>
              <input
                id="newPassword"
                type="password"
                required
                minLength={8}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="confirmPassword"
                className="block text-sm font-medium text-[var(--text-primary)]"
              >
                Confirm Password
              </label>
              <input
                id="confirmPassword"
                type="password"
                required
                minLength={8}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
              />
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={isPending}
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-4 py-2 text-sm font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-muted)]"
            >
              Update Password
            </button>
          </div>
        </form>
      </section>

      {/* Data Export & Account Deletion */}
      <section className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-sm sm:p-6">
        <h2 className="font-display text-xl font-semibold text-[var(--text-primary)]">
          Data Portability & Privacy
        </h2>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          Download a complete JSON copy or formatted PDF/CSV health report of
          your cycle history, or permanently delete your account.
        </p>

        <div className="mt-4">
          <ExportReportControls range="all" />
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-4 border-t border-[var(--border-subtle)] pt-4">
          <button
            type="button"
            onClick={handleExport}
            disabled={isPending}
            className="inline-flex items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-4 py-2.5 text-sm font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-muted)]"
          >
            <Download className="h-4 w-4" />
            Export Personal Data (JSON)
          </button>

          {!confirmDelete ? (
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              className="inline-flex items-center gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-2.5 text-sm font-semibold text-rose-700 hover:bg-rose-500/20 dark:text-rose-300"
            >
              <Trash2 className="h-4 w-4" />
              Delete Account
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <span className="text-xs font-medium text-rose-600 dark:text-rose-400">
                Permanent action! Confirm?
              </span>
              <button
                type="button"
                onClick={handleDeleteAccount}
                disabled={isPending}
                className="rounded-xl bg-rose-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-rose-700"
              >
                Yes, Delete Everything
              </button>
              <button
                type="button"
                onClick={() => setConfirmDelete(false)}
                className="rounded-xl border border-[var(--border-subtle)] px-3 py-2 text-xs font-semibold text-[var(--text-primary)]"
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
