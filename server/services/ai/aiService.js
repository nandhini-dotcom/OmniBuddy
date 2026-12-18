import env from "../../config/env.js";
import { AiError } from "./http.js";
import { buildSystemPrompt } from "./systemPrompt.js";
import { generateWithMock } from "./providers/mockProvider.js";
import { generateWithOpenAI } from "./providers/openaiProvider.js";
import { generateWithAnthropic } from "./providers/anthropicProvider.js";

const MAX_REPLY_CHARS = 20000;
// All attempts together stay below the browser's 90 second limit
const TOTAL_TIME_BUDGET_MS = 85000;
// A provider that just failed is skipped for this long (Auto mode only)
const COOLDOWN_MS = 60 * 1000;

const generators = {
  mock: generateWithMock,
  openai: generateWithOpenAI,
  anthropic: generateWithAnthropic,
};

// provider id -> time until which it is skipped
const downUntil = new Map();

const findProvider = (id) => env.ai.providers.find((provider) => provider.id === id) || null;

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

// Decides which providers to try, and in which order.
// When the request contains an image, only providers that can read images are used.
const buildOrder = (preferred, needsVision = false) => {
  const pool = needsVision
    ? env.ai.providers.filter((provider) => provider.vision)
    : env.ai.providers;

  if (pool.length === 0) {
    throw new AiError(
      "None of the connected AIs can read images. Connect Gemini, Claude or another image-capable AI.",
      "No provider with vision support (check AI_<NAME>_VISION in server/.env)"
    );
  }

  // A specific choice uses ONLY that provider. We never switch companies behind the user's back.
  if (preferred && preferred !== "auto") {
    const chosen = pool.find((provider) => provider.id === preferred);
    if (chosen) return { order: [chosen], explicit: true };

    const known = findProvider(preferred);
    if (known && needsVision) {
      throw new AiError(
        `${known.label} cannot read images. Choose Auto or another AI.`,
        `Chosen provider "${known.id}" has no vision support`
      );
    }
    // The chosen provider was removed from .env: fall back to Auto
  }

  const now = Date.now();
  const healthy = pool.filter((provider) => (downUntil.get(provider.id) || 0) <= now);
  return { order: healthy.length > 0 ? healthy : pool, explicit: false };
};

/**
 * The general function. Every AI feature (chat, translation, documents, images)
 * goes through here, so there is only one AI integration.
 * preferred: "auto" or one provider id. maxTokens overrides AI_MAX_OUTPUT_TOKENS.
 * images: [{ mimeType, data (base64) }] attached to the LAST user message.
 */
export const generateText = async ({
  system,
  messages,
  maxTokens,
  preferred = "auto",
  images = [],
}) => {
  const clean = normalizeHistory(messages);

  if (clean.length === 0 || clean[clean.length - 1].role !== "user") {
    throw new AiError(
      "There is no message to answer yet.",
      "Messages do not end with a user message"
    );
  }

  const needsVision = images.length > 0;
  if (needsVision) {
    const lastIndex = clean.length - 1;
    clean[lastIndex] = { ...clean[lastIndex], images };
  }

  const { order, explicit } = buildOrder(preferred, needsVision);
  const timeoutMs =
    order.length > 1
      ? Math.min(env.ai.timeoutMs, Math.floor(TOTAL_TIME_BUDGET_MS / order.length))
      : env.ai.timeoutMs;

  let lastError = null;

  for (const provider of order) {
    try {
      const text = await generators[provider.type]({
        config: provider,
        system,
        messages: clean,
        maxTokens: maxTokens || env.ai.maxOutputTokens,
        timeoutMs,
      });

      downUntil.delete(provider.id);

      return {
        content: text.slice(0, MAX_REPLY_CHARS),
        model: provider.model,
        provider: provider.id,
        providerLabel: provider.label,
        fellBack: provider !== order[0],
      };
    } catch (error) {
      if (!(error instanceof AiError)) throw error;

      lastError = error;
      console.error(`[ai] ${provider.label} failed: ${error.logDetail || error.message}`);
      if (!explicit) downUntil.set(provider.id, Date.now() + COOLDOWN_MS);

      if (provider !== order[order.length - 1]) {
        console.warn("[ai] Trying the next AI...");
      }
    }
  }

  if (order.length > 1) {
    throw new AiError(
      "None of the AI services could answer right now. Please try again in a moment.",
      "All providers failed"
    );
  }
  throw lastError;
};

/**
 * Chat reply. Used by the website now, and by Telegram, WhatsApp and Instagram later.
 * history = [{ role: "user" | "assistant", content: "..." }, ...] oldest first
 * memories = ["short note", ...] saved and approved by this user
 * attachedDocument = { name, text, truncated } for document chats
 * The user's own AI choice (user.aiProvider) decides between Auto and a specific provider.
 */
export const generateAiReply = ({ user, history, memories = [], attachedDocument = null }) =>
  generateText({
    system: buildSystemPrompt(user, memories, attachedDocument),
    messages: history,
    preferred: user.aiProvider || "auto",
  });
  // For the admin dashboard: which providers are being skipped right now after a failure
export const getProviderStates = () =>
  env.ai.providers.map((provider) => {
    const until = downUntil.get(provider.id) || 0;
    return {
      id: provider.id,
      coolingDownUntil: until > Date.now() ? new Date(until).toISOString() : null,
    };
  });