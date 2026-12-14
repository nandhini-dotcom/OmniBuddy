import { AiError, postJson } from "../http.js";

// Works with OpenAI, Gemini and any OpenAI-compatible service.
export const generateWithOpenAI = async ({ config, system, messages, maxTokens, timeoutMs }) => {
  // A local service (like Ollama) may not need a key
  const headers = config.apiKey ? { Authorization: `Bearer ${config.apiKey}` } : {};

  const data = await postJson(`${config.baseUrl}/chat/completions`, {
    headers,
    body: {
      model: config.model,
      [config.tokenParam]: maxTokens,
      messages: [{ role: "system", content: system }, ...messages],
    },
    timeoutMs,
  });

  const text = data?.choices?.[0]?.message?.content;
  if (typeof text !== "string" || !text.trim()) {
    throw new AiError(
      "The AI returned an empty reply. Please try again.",
      "Empty reply (try a higher AI_MAX_OUTPUT_TOKENS)"
    );
  }
  return text.trim();
};