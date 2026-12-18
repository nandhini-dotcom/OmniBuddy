import { z } from "zod";

export const createSupportSchema = z.object({
  category: z
    .enum(["general", "bug", "account", "platform", "abuse_report"], {
      errorMap: () => ({ message: "Choose a category" }),
    })
    .default("general"),
  subject: z
    .string({ required_error: "Subject is required" })
    .trim()
    .min(3, "Subject must be at least 3 characters")
    .max(120, "Subject must be 120 characters or fewer"),
  message: z
    .string({ required_error: "Message is required" })
    .trim()
    .min(10, "Please write at least 10 characters")
    .max(2000, "Message must be 2,000 characters or fewer"),
});