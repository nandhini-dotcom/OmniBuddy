import { z } from "zod";

export const documentChatSchema = z.object({
  action: z.enum(["summarize", "concepts", "chat"], {
    errorMap: () => ({ message: "Choose summarize, concepts or chat" }),
  }),
});