import AppError from "../../utils/AppError.js";

// An AI failure. The message is safe to show to the user.
// logDetail is for the server terminal only.
export class AiError extends AppError {
  constructor(message, logDetail = "") {
    super(message, 502);
    this.name = "AiError";
    this.logDetail = logDetail;
  }
}

const messageForStatus = (status) => {
  if (status === 401 || status === 403) {
    return "The AI service is not set up correctly. Please contact support.";
  }
  if (status === 429) return "The AI service is busy right now. Please try again in a moment.";
  if (status >= 500) return "The AI service is having problems. Please try again shortly.";
  return "The AI service could not process this request.";
};

const hintForStatus = (status) => {
  if (status === 401 || status === 403) return " (check AI_PROVIDER and AI_API_KEY in server/.env)";
  if (status === 404) return " (check AI_MODEL and AI_BASE_URL in server/.env)";
  return "";
};

const readProviderMessage = (data, text) => {
  const detail = data?.error?.message || data?.message || text || "";
  return String(detail).replace(/\s+/g, " ").slice(0, 300);
};

// Sends a JSON POST request with a time limit.
export const postJson = async (url, { headers = {}, body, timeoutMs }) => {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...headers },
      body: JSON.stringify(body),
      signal: controller.signal,
    });

    const text = await response.text();
    let data = null;
    try {
      data = text ? JSON.parse(text) : null;
    } catch {
      data = null;
    }

    if (!response.ok) {
      throw new AiError(
        messageForStatus(response.status),
        `Provider answered ${response.status}: ${readProviderMessage(data, text)}${hintForStatus(response.status)}`
      );
    }

    return data;
  } catch (error) {
    if (error instanceof AiError) throw error;
    if (error.name === "AbortError") {
      throw new AiError(
        "The AI service took too long to respond. Please try again.",
        `Request timed out after ${timeoutMs} ms`
      );
    }
    throw new AiError(
      "Could not reach the AI service. Please try again.",
      `Network error: ${error.message}`
    );
  } finally {
    clearTimeout(timer);
  }
};