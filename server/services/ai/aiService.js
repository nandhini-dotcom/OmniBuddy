import env from "../../config/env.js";
import { AiError } from "./http.js";
import { buildSystemPrompt } from "./systemPrompt.js";
import { generateWithMock } from "./providers/mockProvider.js";
import { generateWithOpenAI } from "./providers/openaiProvider.js";
import { generateWithAnthropic } from "./providers/anthropicProvider.js";

const MAX_REPLY_CHARS = 20000;

const providers = {
  mock: generateWithMock,
  openai: generateWithOpenAI,
  anthropic: generateWithAnthropic,
};

// AI providers need turns that alternate user/assistant and start with "user".
export const normalizeHistory = (history) => {
  const result = [];

  for (const item of history) {
    if ((item.role !== "user" && item.role !== "assistant") || !item.content) continue;

    const last = result[result.length - 1];
    if (last && last.role === item.role) {
      last.content += `\n\n${item.content}`;
    } else {
      result.push({ role: item.role, content: item.content });
    }
  }

  while (result.length > 0 && result[0].role !== "user") result.shift();
  return result;
};

/**
 * The general function. Every AI feature (chat, translation, later documents
 * and images) goes through here, so there is only one AI integration.
 * maxTokens is optional and overrides AI_MAX_OUTPUT_TOKENS for this request.
 */
export const generateText = async ({ system, messages, maxTokens }) => {
  const clean = normalizeHistory(messages);

  if (clean.length === 0 || clean[clean.length - 1].role !== "user") {
    throw new AiError(
      "There is no message to answer yet.",
      "Messages do not end with a user message"
    );
  }

  const generate = providers[env.ai.provider];
  const text = await generate({ system, messages: clean, maxTokens });

  return { content: text.slice(0, MAX_REPLY_CHARS), model: env.ai.model };
};

/**
 * Chat reply. Used by the website now, and by Telegram, WhatsApp and Instagram later.
 * history = [{ role: "user" | "assistant", content: "..." }, ...] oldest first
 * memories = ["short note", ...] saved and approved by this user
 */
export const generateAiReply = ({ user, history, memories = [] }) =>
  generateText({ system: buildSystemPrompt(user, memories), messages: history });