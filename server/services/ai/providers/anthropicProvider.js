import env from "../../../config/env.js";
import { AiError, postJson } from "../http.js";

export const generateWithAnthropic = async ({ system, messages, maxTokens }) => {
  const { ai } = env;

  const data = await postJson(`${ai.baseUrl}/v1/messages`, {
    headers: {
      "x-api-key": ai.apiKey,
      "anthropic-version": "2023-06-01",
    },
    body: {
      model: ai.model,
      max_tokens: maxTokens || ai.maxOutputTokens,
      system,
      messages,
    },
    timeoutMs: ai.timeoutMs,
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