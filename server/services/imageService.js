import env from "../config/env.js";
import { generateText } from "./ai/aiService.js";
import { buildImageSystemPrompt } from "./ai/imagePrompt.js";

// Answers about pictures can be long, so they get a bigger output limit than normal chat.
const MIN_IMAGE_ANSWER_TOKENS = 2048;

/**
 * Asks the AI about ONE image. Nothing is stored.
 * image = { mimeType: "image/jpeg", data: "<base64>" }
 * history = [{ role: "user" | "assistant", content: "..." }] earlier questions and answers (text only)
 */
export const describeImage = async ({ user, image, question, history = [] }) => {
  const messages = [
    ...history.map((item) => ({ role: item.role, content: item.content })),
    { role: "user", content: question },
  ];

  const result = await generateText({
    system: buildImageSystemPrompt(user),
    messages,
    images: [image],
    maxTokens: Math.max(env.ai.maxOutputTokens, MIN_IMAGE_ANSWER_TOKENS),
    preferred: user.aiProvider || "auto",
  });

  return {
    content: result.content,
    providerLabel: result.providerLabel,
    simulated: result.provider === "mock",
  };
};