import { z } from "zod";

if (typeof window !== "undefined") {
  throw new Error(
    "lib/env.ts is server-only and must never be imported in client components."
  );
}

const postgresUrlSchema = z
  .string()
  .trim()
  .url("Must be a valid URL")
  .refine(
    (val) => val.startsWith("postgresql://") || val.startsWith("postgres://"),
    "Must be a PostgreSQL connection string (postgresql:// or postgres://)"
  );

const optionalNonEmpty = z
  .string()
  .trim()
  .optional()
  .transform((v) => (v && v.length > 0 ? v : undefined));

const envSchema = z
  .object({
    NODE_ENV: z
      .enum(["development", "test", "production"])
      .default("development"),
    DATABASE_URL: postgresUrlSchema,
    DIRECT_URL: postgresUrlSchema.optional(),
    DATABASE_URL_UNPOOLED: postgresUrlSchema.optional(),
    AUTH_SECRET: z
      .string()
      .trim()
      .min(32, "AUTH_SECRET must be at least 32 characters"),
    AUTH_TRUST_HOST: z
      .enum(["true", "false"])
      .transform((val) => val === "true"),
    GOOGLE_CLIENT_ID: optionalNonEmpty,
    GOOGLE_CLIENT_SECRET: optionalNonEmpty,
  })
  .superRefine((data, ctx) => {
    if (!data.DIRECT_URL && !data.DATABASE_URL_UNPOOLED) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["DIRECT_URL"],
        message:
          "Either DIRECT_URL or DATABASE_URL_UNPOOLED must be set for Prisma migrations",
      });
    }

    if (
      (data.GOOGLE_CLIENT_ID && !data.GOOGLE_CLIENT_SECRET) ||
      (!data.GOOGLE_CLIENT_ID && data.GOOGLE_CLIENT_SECRET)
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["GOOGLE_CLIENT_ID"],
        message:
          "GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET must both be set when enabling Google OAuth",
      });
    }
  });

const parsed = envSchema.safeParse({
  NODE_ENV: process.env.NODE_ENV,
  DATABASE_URL: process.env.DATABASE_URL,
  DIRECT_URL: process.env.DIRECT_URL || undefined,
  DATABASE_URL_UNPOOLED: process.env.DATABASE_URL_UNPOOLED || undefined,
  AUTH_SECRET: process.env.AUTH_SECRET,
  AUTH_TRUST_HOST: process.env.AUTH_TRUST_HOST,
  GOOGLE_CLIENT_ID: process.env.GOOGLE_CLIENT_ID,
  GOOGLE_CLIENT_SECRET: process.env.GOOGLE_CLIENT_SECRET,
});

if (!parsed.success) {
  const formatted = parsed.error.issues
    .map((issue) => `  - ${issue.path.join(".") || "env"}: ${issue.message}`)
    .join("\n");
  throw new Error(`Invalid environment configuration:\n${formatted}`);
}

export const env = {
  NODE_ENV: parsed.data.NODE_ENV,
  DATABASE_URL: parsed.data.DATABASE_URL,
  DIRECT_URL: (parsed.data.DIRECT_URL ?? parsed.data.DATABASE_URL_UNPOOLED)!,
  AUTH_SECRET: parsed.data.AUTH_SECRET,
  AUTH_TRUST_HOST: parsed.data.AUTH_TRUST_HOST,
  GOOGLE_CLIENT_ID: parsed.data.GOOGLE_CLIENT_ID,
  GOOGLE_CLIENT_SECRET: parsed.data.GOOGLE_CLIENT_SECRET,
} as const;
