import { z } from "zod";
import { IMAGE_LIMITS } from "../config/images.js";

const historyItem = z.object({
  role: z.enum(["user", "assistant"]),
  content: z.string().trim().min(1).max(4000),
});

const historyList = z.array(historyItem).max(IMAGE_LIMITS.maxHistoryTurns);

// The form sends text fields, so the history arrives as a JSON string
export const analyzeImageSchema = z.object({
  question: z
    .string({ required_error: "Ask a question about the image" })
    .trim()
    .min(1, "Ask a question about the image")
    .max(
      IMAGE_LIMITS.maxQuestionChars,
      `Question must be ${IMAGE_LIMITS.maxQuestionChars} characters or fewer`
    ),
  history: z
    .string()
    .max(60000, "The conversation is too long")
    .optional()
    .transform((value, ctx) => {
      if (!value) return [];

      let parsed;
      try {
        parsed = JSON.parse(value);
      } catch {
        ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Invalid conversation history" });
        return z.NEVER;
      }

      const result = historyList.safeParse(parsed);
      if (!result.success) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Invalid conversation history" });
        return z.NEVER;
      }
      return result.data;
    }),
});