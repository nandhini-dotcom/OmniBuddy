import { z } from "zod";
import { looksSensitive } from "../utils/sensitive.js";

export const MEMORY_CATEGORIES = ["preference", "personal", "work", "other"];

export const createMemorySchema = z.object({
  content: z
    .string({ required_error: "Memory text is required" })
    .trim()
    .min(2, "Memory must be at least 2 characters")
    .max(500, "Memory must be 500 characters or fewer")
    .refine(
      (value) => !looksSensitive(value),
      "For your safety, do not save passwords, card or ID numbers, or other long numbers."
    ),
  category: z
    .enum(MEMORY_CATEGORIES, { errorMap: () => ({ message: "Choose a valid category" }) })
    .default("preference"),
});