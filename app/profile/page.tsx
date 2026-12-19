import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { withUserContext } from "@/lib/db-scoped";
import { AppShell } from "@/components/app-shell";
import { ProfileClient } from "@/components/profile-client";

export const dynamic = "force-dynamic";

export default async function ProfilePage() {
  const session = await auth();
  if (!session?.user?.id) {
    redirect("/auth/signin");
  }

  const userId = session.user.id;
  const user = await withUserContext(userId, (tx) =>
    tx.user.findUnique({
      where: { id: userId },
      select: {
        name: true,
        email: true,
        phone: true,
        passwordHash: true,
        cycleGoalDays: true,
        periodLengthDays: true,
        accounts: {
          where: { userId },
          select: { provider: true },
        },
      },
    })
  );

  if (!user) {
    redirect("/auth/signin");
  }

  return (
    <AppShell>
      <ProfileClient
        profile={{
          name: user.name ?? "",
          email: user.email ?? "",
          phone: user.phone ?? "",
          hasPassword: Boolean(user.passwordHash),
          cycleGoalDays: user.cycleGoalDays,
          periodLengthDays: user.periodLengthDays,
          linkedProviders: user.accounts.map((a) => a.provider),
        }}
      />
    </AppShell>
  );
}
