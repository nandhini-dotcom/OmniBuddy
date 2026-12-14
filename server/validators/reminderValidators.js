import { z } from "zod";
import { isValidTimeZone } from "../utils/timezone.js";

const FIVE_YEARS_MS = 5 * 365 * 24 * 60 * 60 * 1000;

const title = z
  .string({ required_error: "Title is required" })
  .trim()
  .min(1, "Title is required")
  .max(120, "Title must be 120 characters or fewer");

const notes = z.string().trim().max(1000, "Notes must be 1,000 characters or fewer");

const timezone = z
  .string()
  .trim()
  .min(1, "Timezone is required")
  .max(64, "Timezone is too long")
  .refine(isValidTimeZone, "Choose a valid timezone");

// The browser sends the exact moment in UTC, like 2026-12-20T04:00:00.000Z
const remindAt = z
  .string({ required_error: "Reminder time is required" })
  .datetime({ message: "Enter a valid date and time" })
  .transform((value) => new Date(value))
  .refine((date) => date.getTime() > Date.now(), "Choose a time in the future")
  .refine(
    (date) => date.getTime() < Date.now() + FIVE_YEARS_MS,
    "Choose a time within the next 5 years"
  );

export const createReminderSchema = z.object({
  title,
  notes: notes.optional(),
  remindAt,
  timezone: timezone.optional(),
});

export const updateReminderSchema = z
  .object({
    title: title.optional(),
    notes: notes.optional(),
    remindAt: remindAt.optional(),
    timezone: timezone.optional(),
    status: z
      .enum(["pending", "done"], { errorMap: () => ({ message: "Status must be pending or done" }) })
      .optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "Provide at least one field to update",
  });

// ?status=pending&page=1&limit=10
export const listRemindersQuerySchema = z.object({
  status: z.enum(["pending", "done", "all"]).default("pending"),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
});

export const acknowledgeSchema = z.object({
  ids: z
    .array(z.string().regex(/^[a-f\d]{24}$/i, "Invalid reminder id"))
    .min(1, "Provide at least one reminder")
    .max(50, "Too many reminders at once"),
});