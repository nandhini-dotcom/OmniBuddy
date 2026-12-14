import { AiError, postJson } from "../http.js";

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
      messages,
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