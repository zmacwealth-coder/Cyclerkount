import Link from "next/link";
import { AuthCard } from "@/components/auth-card";

const ERROR_MESSAGES: Record<string, string> = {
  Configuration:
    "Google sign-in is not configured yet on this deployment. Please check AUTH_GOOGLE_ID and AUTH_GOOGLE_SECRET in Vercel, or sign up with email or phone.",
  AccessDenied:
    "Access was denied during sign-in. Please try again or use email/phone sign-in.",
  OAuthAccountNotLinked:
    "An account with this email already exists using another sign-in method. Sign in with your password first.",
  Verification:
    "The verification link is invalid or has expired. Please request a new one.",
  Default:
    "An authentication error occurred. Please try again or use email/phone sign-in.",
};

export default async function AuthErrorPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const params = await searchParams;
  const code = params.error ?? "Default";
  const description = ERROR_MESSAGES[code] ?? ERROR_MESSAGES.Default;

  return (
    <AuthCard
      title="Authentication Error"
      subtitle="We couldn't complete your sign-in request."
      footer={
        <Link
          href="/auth/signup"
          className="font-semibold text-[var(--accent-primary)] hover:underline"
        >
          Create an account with Email or Phone
        </Link>
      }
    >
      <div className="space-y-4">
        <div
          role="alert"
          className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-700 dark:text-rose-300"
        >
          {description}
        </div>

        <Link
          href="/auth/signin"
          className="block w-full rounded-xl bg-[var(--accent-primary)] px-4 py-2.5 text-center text-sm font-semibold text-[var(--accent-foreground)] transition-colors hover:bg-[var(--accent-hover)]"
        >
          Back to Sign In
        </Link>
      </div>
    </AuthCard>
  );
}
