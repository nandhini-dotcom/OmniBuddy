import { z } from "zod";
import { LANGUAGE_CODES } from "../config/constants.js";

const languageError = { errorMap: () => ({ message: "Choose a supported language" }) };

export const translateSchema = z
  .object({
    text: z
      .string({ required_error: "Enter some text to translate" })
      .trim()
      .min(1, "Enter some text to translate")
      .max(2000, "Text must be 2,000 characters or fewer"),
    sourceLanguage: z.enum(["auto", ...LANGUAGE_CODES], languageError).default("auto"),
    targetLanguage: z.enum(LANGUAGE_CODES, languageError),
  })
  .refine((data) => data.sourceLanguage === "auto" || data.sourceLanguage !== data.targetLanguage, {
    message: "Choose two different languages",
    path: ["targetLanguage"],
  });