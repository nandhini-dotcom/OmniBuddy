import { AiError, postJson } from "../http.js";

// Plain text message, or images followed by text (the Claude style)
const toAnthropicMessage = (message) => {
  if (!message.images || message.images.length === 0) {
    return { role: message.role, content: message.content };
  }

  return {
    role: message.role,
    content: [
      ...message.images.map((image) => ({
        type: "image",
        source: { type: "base64", media_type: image.mimeType, data: image.data },
      })),
      { type: "text", text: message.content },
    ],
  };
};

export const generateWithAnthropic = async ({ config, system, messages, maxTokens, timeoutMs }) => {
  const data = await postJson(`${config.baseUrl}/v1/messages`, {
    headers: {
      "x-api-key": config.apiKey,
      "anthropic-version": "2023-06-01",
    },
    body: {
      model: config.model,
      max_tokens: maxTokens,
      system,
      messages: messages.map(toAnthropicMessage),
    },
    timeoutMs,
  });

  const text = (data?.content || [])
    .filter((block) => block.type === "text")
    .map((block) => block.text)
    .join("\n")
    .trim();

  if (!text) {
    throw new AiError(
      "The AI returned an empty reply. Please try again.",
      "Empty reply from the Anthropic API"
    );
  }
  return text;
};