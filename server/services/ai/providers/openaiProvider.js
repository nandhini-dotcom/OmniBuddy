import env from "../../../config/env.js";
import { AiError, postJson } from "../http.js";

// Works with OpenAI and with any OpenAI-compatible provider (set AI_BASE_URL).
export const generateWithOpenAI = async ({ system, messages, maxTokens }) => {
  const { ai } = env;

  const data = await postJson(`${ai.baseUrl}/chat/completions`, {
    headers: { Authorization: `Bearer ${ai.apiKey}` },
    body: {
      model: ai.model,
      max_completion_tokens: maxTokens || ai.maxOutputTokens,
      messages: [{ role: "system", content: system }, ...messages],
    },
    timeoutMs: ai.timeoutMs,
  });

  const text = data?.choices?.[0]?.message?.content;
  if (typeof text !== "string" || !text.trim()) {
    throw new AiError(
      "The AI returned an empty reply. Please try again.",
      "Empty reply from the OpenAI-compatible API (try a higher AI_MAX_OUTPUT_TOKENS)"
    );
  }
  return text.trim();
};