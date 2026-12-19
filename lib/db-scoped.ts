import type { Prisma } from "@prisma/client";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

/**
 * Resolves the authenticated user's ID strictly from the server session.
 * Never accept a userId from client payloads.
 */
export async function requireAuthenticatedUserId(): Promise<string> {
  const session = await auth();
  if (!session?.user?.id) {
    throw new Error("Unauthorized");
  }
  return session.user.id;
}

/**
 * Executes Prisma operations inside a transaction with `app.current_user_id`
 * scoped to the transaction (`SET LOCAL`), enabling PostgreSQL RLS enforcement
 * on Neon Postgres.
 */
export async function withUserContext<T>(
  userId: string,
  fn: (tx: Prisma.TransactionClient) => Promise<T>
): Promise<T> {
  if (!userId) {
    throw new Error("User context is required");
  }

  return prisma.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT set_config('app.current_user_id', ${userId}, true)`;
    return fn(tx);
  });
}
