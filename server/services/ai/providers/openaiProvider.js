import { AiError, postJson } from "../http.js";

// Plain text message, or text plus images (the OpenAI style, also used by Gemini)
const toOpenAIMessage = (message) => {
  if (!message.images || message.images.length === 0) {
    return { role: message.role, content: message.content };
  }

  return {
    role: message.role,
    content: [
      { type: "text", text: message.content },
      ...message.images.map((image) => ({
        type: "image_url",
        image_url: { url: `data:${image.mimeType};base64,${image.data}` },
      })),
    ],
  };
};

// Works with OpenAI, Gemini and any OpenAI-compatible service.
export const generateWithOpenAI = async ({ config, system, messages, maxTokens, timeoutMs }) => {
  // A local service (like Ollama) may not need a key
  const headers = config.apiKey ? { Authorization: `Bearer ${config.apiKey}` } : {};

  const data = await postJson(`${config.baseUrl}/chat/completions`, {
    headers,
    body: {
      model: config.model,
      [config.tokenParam]: maxTokens,
      messages: [{ role: "system", content: system }, ...messages.map(toOpenAIMessage)],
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