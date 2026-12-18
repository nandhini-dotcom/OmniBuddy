import { z } from "zod";
import { FEATURES } from "../services/settingsService.js";

const page = z.coerce.number().int().min(1).default(1);

export const listUsersQuerySchema = z.object({
  search: z.string().trim().max(100).optional(),
  role: z.enum(["all", "user", "admin"]).default("all"),
  status: z.enum(["all", "active", "disabled"]).default("all"),
  page,
  limit: z.coerce.number().int().min(1).max(50).default(15),
});

export const userStatusSchema = z.object({
  isActive: z.boolean({
    required_error: "Choose active or disabled",
    invalid_type_error: "Choose active or disabled",
  }),
});

export const deleteUserSchema = z.object({
  password: z
    .string({ required_error: "Your password is required" })
    .min(1, "Your password is required")
    .max(72, "Password is too long"),
});

// Unknown keys are dropped, so only real feature names can ever be changed
export const featuresSchema = z
  .object(Object.fromEntries(FEATURES.map((feature) => [feature.key, z.boolean().optional()])))
  .refine((data) => Object.keys(data).length > 0, { message: "Provide at least one feature" });

export const aiTestSchema = z.object({
  providerId: z.string({ required_error: "Choose a provider" }).trim().min(1).max(32),
});

export const reportsQuerySchema = z.object({
  status: z.enum(["active", "open", "in_progress", "resolved", "closed", "all"]).default("active"),
  category: z.enum(["all", "general", "bug", "account", "platform", "abuse_report"]).default("all"),
  page,
  limit: z.coerce.number().int().min(1).max(50).default(10),
});

export const updateReportSchema = z
  .object({
    status: z.enum(["open", "in_progress", "resolved", "closed"]).optional(),
    adminNote: z.string().trim().max(1000, "The note must be 1,000 characters or fewer").optional(),
  })
  .refine((data) => Object.keys(data).length > 0, { message: "Provide a status or a note" });

export const logsQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(50).default(10),
  mine: z.enum(["0", "1"]).default("0"),
});