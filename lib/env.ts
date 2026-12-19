import { z } from "zod";

if (typeof window !== "undefined") {
  throw new Error(
    "lib/env.ts is server-only and must never be imported in client components."
  );
}

const postgresUrlSchema = z
  .string()
  .trim()
  .min(1, "DATABASE_URL is required")
  .url("DATABASE_URL must be a valid URL")
  .refine(
    (val) => val.startsWith("postgresql://") || val.startsWith("postgres://"),
    "DATABASE_URL must be a PostgreSQL connection string (postgresql:// or postgres://)"
  );

const optionalNonEmpty = z
  .string()
  .trim()
  .optional()
  .transform((v) => (v && v.length > 0 ? v : undefined));

const envSchema = z.object({
  NODE_ENV: z
    .enum(["development", "test", "production"])
    .default("development"),
  DATABASE_URL: postgresUrlSchema,
  DIRECT_URL: optionalNonEmpty,
  DATABASE_URL_UNPOOLED: optionalNonEmpty,
  AUTH_SECRET: z
    .string()
    .trim()
    .min(32, "AUTH_SECRET is required and must be at least 32 characters"),
  AUTH_TRUST_HOST: z
    .enum(["true", "false"])
    .optional()
    .default("true")
    .transform((val) => val === "true"),
  AUTH_GOOGLE_ID: optionalNonEmpty,
  AUTH_GOOGLE_SECRET: optionalNonEmpty,
  RESEND_API_KEY: optionalNonEmpty,
  TERMII_API_KEY: optionalNonEmpty,
  TERMII_SENDER_ID: optionalNonEmpty,
});

const parsed = envSchema.safeParse({
  NODE_ENV: process.env.NODE_ENV,
  DATABASE_URL: process.env.DATABASE_URL,
  DIRECT_URL: process.env.DIRECT_URL,
  DATABASE_URL_UNPOOLED: process.env.DATABASE_URL_UNPOOLED,
  AUTH_SECRET: process.env.AUTH_SECRET,
  AUTH_TRUST_HOST: process.env.AUTH_TRUST_HOST || "true",
  AUTH_GOOGLE_ID:
    process.env.AUTH_GOOGLE_ID || process.env.GOOGLE_CLIENT_ID,
  AUTH_GOOGLE_SECRET:
    process.env.AUTH_GOOGLE_SECRET || process.env.GOOGLE_CLIENT_SECRET,
  RESEND_API_KEY: process.env.RESEND_API_KEY,
  TERMII_API_KEY: process.env.TERMII_API_KEY,
  TERMII_SENDER_ID: process.env.TERMII_SENDER_ID,
});

if (!parsed.success) {
  const formatted = parsed.error.issues
    .map((issue) => `  - ${issue.path.join(".") || "env"}: ${issue.message}`)
    .join("\n");
  const message = `Invalid environment configuration:\n${formatted}`;
  console.error(`[env] ${message}`);
  throw new Error(message);
}

if (
  (parsed.data.AUTH_GOOGLE_ID && !parsed.data.AUTH_GOOGLE_SECRET) ||
  (!parsed.data.AUTH_GOOGLE_ID && parsed.data.AUTH_GOOGLE_SECRET)
) {
  console.warn(
    "[env] Both AUTH_GOOGLE_ID and AUTH_GOOGLE_SECRET must be set to enable Google OAuth."
  );
}

export const env = {
  NODE_ENV: parsed.data.NODE_ENV,
  DATABASE_URL: parsed.data.DATABASE_URL,
  DIRECT_URL:
    parsed.data.DIRECT_URL ??
    parsed.data.DATABASE_URL_UNPOOLED ??
    parsed.data.DATABASE_URL,
  AUTH_SECRET: parsed.data.AUTH_SECRET,
  AUTH_TRUST_HOST: parsed.data.AUTH_TRUST_HOST,
  AUTH_GOOGLE_ID: parsed.data.AUTH_GOOGLE_ID,
  AUTH_GOOGLE_SECRET: parsed.data.AUTH_GOOGLE_SECRET,
  RESEND_API_KEY: parsed.data.RESEND_API_KEY,
  TERMII_API_KEY: parsed.data.TERMII_API_KEY,
  TERMII_SENDER_ID: parsed.data.TERMII_SENDER_ID,
} as const;

export const isGoogleOAuthConfigured = Boolean(
  env.AUTH_GOOGLE_ID && env.AUTH_GOOGLE_SECRET
);
