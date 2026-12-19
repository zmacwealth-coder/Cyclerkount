import { z } from "zod";

export const phoneRegex = /^\+?[1-9]\d{6,14}$/;

export function normalizeIdentifier(raw: string): {
  type: "email" | "phone";
  value: string;
} {
  const trimmed = raw.trim();
  if (trimmed.includes("@")) {
    return { type: "email", value: trimmed.toLowerCase() };
  }
  const cleanedPhone = trimmed.replace(/[\s()-]/g, "");
  return { type: "phone", value: cleanedPhone };
}

export const signUpSchema = z
  .object({
    name: z.string().trim().min(2, "Name must be at least 2 characters").max(60),
    identifier: z.string().trim().min(3, "Enter a valid email or phone number"),
    password: z
      .string()
      .min(8, "Password must be at least 8 characters")
      .max(100),
  })
  .superRefine((data, ctx) => {
    const norm = normalizeIdentifier(data.identifier);
    if (norm.type === "email") {
      if (!z.string().email().safeParse(norm.value).success) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["identifier"],
          message: "Please enter a valid email address",
        });
      }
    } else if (!phoneRegex.test(norm.value)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["identifier"],
        message: "Enter a valid phone number with country code (e.g. +14155551234)",
      });
    }
  });

export const signInSchema = z.object({
  identifier: z.string().trim().min(3, "Email or phone number is required"),
  password: z.string().min(1, "Password is required"),
});

export const forgotPasswordSchema = z.object({
  identifier: z.string().trim().min(3, "Enter your account email or phone number"),
});

export const resetPasswordSchema = z
  .object({
    token: z.string().min(10, "Reset token is required"),
    password: z
      .string()
      .min(8, "Password must be at least 8 characters")
      .max(100),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

export const cycleLogSchema = z
  .object({
    startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Invalid start date"),
    endDate: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, "Invalid end date")
      .optional()
      .nullable()
      .or(z.literal("")),
    flowIntensity: z.enum(["LIGHT", "MEDIUM", "HEAVY"]).default("MEDIUM"),
    symptoms: z.array(z.string().trim().max(40)).max(15).default([]),
    notes: z.string().trim().max(1000).optional().nullable(),
  })
  .refine(
    (data) => {
      if (!data.endDate) return true;
      return data.endDate >= data.startDate;
    },
    {
      message: "End date cannot be earlier than start date",
      path: ["endDate"],
    }
  );

export const updateProfileSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(60),
  cycleGoalDays: z.coerce
    .number()
    .int()
    .min(18, "Cycle goal must be at least 18 days")
    .max(60, "Cycle goal cannot exceed 60 days"),
  periodLengthDays: z.coerce
    .number()
    .int()
    .min(1, "Period length must be at least 1 day")
    .max(14, "Period length cannot exceed 14 days"),
});

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().optional(),
    newPassword: z
      .string()
      .min(8, "New password must be at least 8 characters")
      .max(100),
    confirmPassword: z.string(),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

export const linkContactSchema = z
  .object({
    email: z.string().trim().email("Invalid email").optional().or(z.literal("")),
    phone: z.string().trim().optional().or(z.literal("")),
  })
  .superRefine((data, ctx) => {
    if (data.phone) {
      const cleaned = data.phone.replace(/[\s()-]/g, "");
      if (!phoneRegex.test(cleaned)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["phone"],
          message: "Enter a valid phone number with country code",
        });
      }
    }
  });

export const dailyNoteDateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Invalid date format (expected YYYY-MM-DD)");

export const dailyNoteSchema = z.object({
  date: dailyNoteDateSchema,
  category: z.enum(["OBSERVATION", "COMPLICATION", "GENERAL"]),
  content: z
    .string()
    .trim()
    .min(1, "Note content cannot be empty")
    .max(500, "Note cannot exceed 500 characters"),
});

