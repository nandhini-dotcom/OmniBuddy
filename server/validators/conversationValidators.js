import { z } from "zod";

const OBJECT_ID_PATTERN = /^[a-f\d]{24}$/i;

const title = z
  .string({ required_error: "Title is required" })
  .trim()
  .min(1, "Title cannot be empty")
  .max(100, "Title must be 100 characters or fewer");

export const createConversationSchema = z.object({
  title: title.optional(),
});

export const renameConversationSchema = z.object({ title });

export const addMessageSchema = z.object({
  content: z
    .string({ required_error: "Message is required" })
    .trim()
    .min(1, "Message cannot be empty")
    .max(10000, "Message must be 10,000 characters or fewer"),
});

// ?page=1&limit=10&search=java
export const listConversationsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(20),
  search: z.string().trim().max(100).optional(),
});

// ?limit=30&before=<messageId>
export const listMessagesQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(30),
  before: z.string().regex(OBJECT_ID_PATTERN, "Invalid cursor").optional(),
});