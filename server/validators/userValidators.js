import { z } from "zod";
import env from "../config/env.js";
import { LANGUAGE_CODES } from "../config/constants.js";

const isValidTimeZone = (value) => {
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: value });
    return true;
  } catch {
    return false;
  }
};

// Same password rules as validators/authValidators.js. Keep them in sync.
const newPassword = z
  .string({ required_error: "New password is required" })
  .min(8, "Password must be at least 8 characters")
  .max(72, "Password must be 72 characters or fewer")
  .regex(/[A-Za-z]/, "Password must contain at least one letter")
  .regex(/\d/, "Password must contain at least one number");

export const updateProfileSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, "Name must be at least 2 characters")
      .max(60, "Name must be 60 characters or fewer")
      .optional(),
    preferredLanguage: z
      .enum(LANGUAGE_CODES, { errorMap: () => ({ message: "Choose a supported language" }) })
      .optional(),
    timezone: z
      .string()
      .trim()
      .min(1, "Timezone is required")
      .max(64, "Timezone is too long")
      .refine(isValidTimeZone, "Choose a valid timezone")
      .optional(),
    memoryEnabled: z
      .boolean({ invalid_type_error: "Memory setting must be true or false" })
      .optional(),
    // "auto" or the id of a provider that is configured on this server
    aiProvider: z
      .string()
      .trim()
      .min(1, "Choose an AI")
      .max(32, "Choose an AI")
      .refine(
        (value) => value === "auto" || env.ai.providers.some((provider) => provider.id === value),
        "Choose an available AI"
      )
      .optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "Provide at least one field to update",
  });

export const changePasswordSchema = z.object({
  currentPassword: z
    .string({ required_error: "Current password is required" })
    .min(1, "Current password is required")
    .max(72, "Current password is too long"),
  newPassword,
});

export const deleteAccountSchema = z.object({
  password: z
    .string({ required_error: "Password is required" })
    .min(1, "Password is required")
    .max(72, "Password is too long"),
});