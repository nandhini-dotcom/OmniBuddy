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
 * THE one place where an AI reply is created.
 * The website now uses it. Telegram, WhatsApp and Instagram will use it later.
 * history = [{ role: "user" | "assistant", content: "..." }, ...] oldest first
 */
export const generateAiReply = async ({ user, history }) => {
  const messages = normalizeHistory(history);

  if (messages.length === 0 || messages[messages.length - 1].role !== "user") {
    throw new AiError(
      "There is no message to answer yet.",
      "History does not end with a user message"
    );
  }

  const generate = providers[env.ai.provider];
  const text = await generate({ system: buildSystemPrompt(user), messages });

  return { content: text.slice(0, MAX_REPLY_CHARS), model: env.ai.model };
};