import { z } from "zod";

const fullName = z
  .string()
  .trim()
  .min(2, "Enter your name (at least 2 characters).")
  .max(60, "Name can be 60 characters at most.");

const email = z.string().trim().toLowerCase().email("Enter a valid email address.");

const passwordRule = z
  .string()
  .min(8, "Use at least 8 characters.")
  .max(72, "Use 72 characters at most.")
  .regex(/[A-Za-z]/, "Include at least one letter.")
  .regex(/[0-9]/, "Include at least one number.");

export const loginSchema = z.object({
  email,
  password: z.string().min(1, "Enter your password."),
});

export const registerSchema = z
  .object({
    fullName,
    email,
    password: passwordRule,
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    path: ["confirmPassword"],
    message: "Passwords do not match.",
  });

export const profileSchema = z.object({ fullName });

export function firstErrors(error: z.ZodError): Record<string, string> {
  const result: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? "form");
    if (!result[key]) result[key] = issue.message;
  }
  return result;
}

const amountSchema = z.coerce
  .number({ invalid_type_error: "Enter a valid amount." })
  .positive("Enter an amount above 0.")
  .max(100000000, "Amount is too large.")
  .refine((value) => Math.round(value * 100) / 100 === value, "Use at most 2 decimal places.");

export const transactionSchema = z.object({
  type: z.enum(["income", "expense"]),
  title: z.string().trim().min(1, "Enter a title.").max(100, "Keep the title under 100 characters."),
  amount: amountSchema,
  categoryId: z.string(),
  date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Pick a date.")
    .refine((value) => !Number.isNaN(Date.parse(value)), "Pick a valid date."),
  notes: z.string().trim().max(500, "Notes can be 500 characters at most."),
});

export const CATEGORY_COLORS = [
  "#F97316",
  "#EF4444",
  "#EC4899",
  "#A855F7",
  "#6366F1",
  "#3B82F6",
  "#14B8A6",
  "#22C55E",
  "#EAB308",
  "#64748B",
];

export const categorySchema = z.object({
  name: z.string().trim().min(1, "Enter a name.").max(40, "Keep the name under 40 characters."),
  type: z.enum(["income", "expense"]),
  color: z.string().regex(/^#[0-9A-Fa-f]{6}$/, "Pick a color."),
});

export const budgetSchema = z.object({
  categoryId: z.string().uuid("Pick a category."),
  amount: amountSchema,
});

export const forgotPasswordSchema = z.object({ email });

export const resetPasswordSchema = z
  .object({ password: passwordRule, confirmPassword: z.string() })
  .refine((data) => data.password === data.confirmPassword, {
    path: ["confirmPassword"],
    message: "Passwords do not match.",
  });
