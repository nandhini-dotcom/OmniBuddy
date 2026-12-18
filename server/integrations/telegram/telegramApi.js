import env from "../../config/env.js";

const API_ADDRESS = "https://api.telegram.org";

export class TelegramApiError extends Error {
  constructor(message, code = 0) {
    super(message);
    this.name = "TelegramApiError";
    this.code = code;
  }
}

// One call to the Telegram Bot API.
// The token is part of the web address, so the address is NEVER logged.
const call = async (method, params = {}, timeoutMs = 15000) => {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(`${API_ADDRESS}/bot${env.telegram.token}/${method}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(params),
      signal: controller.signal,
    });

    let data = null;
    try {
      data = await response.json();
    } catch {
      data = null;
    }

    if (!response.ok || !data?.ok) {
      throw new TelegramApiError(
        data?.description || `Telegram answered ${response.status}`,
        data?.error_code || response.status
      );
    }
    return data.result;
  } catch (error) {
    if (error instanceof TelegramApiError) throw error;
    if (error.name === "AbortError") throw new TelegramApiError(`${method} timed out`, 0);
    throw new TelegramApiError(`${method} failed (network problem)`, 0);
  } finally {
    clearTimeout(timer);
  }
};

export const getMe = () => call("getMe");

export const sendMessage = ({ chatId, text, parseMode, disablePreview = true }) =>
  call("sendMessage", {
    chat_id: chatId,
    text,
    ...(parseMode ? { parse_mode: parseMode } : {}),
    link_preview_options: { is_disabled: disablePreview },
  });

export const sendChatAction = (chatId, action = "typing") =>
  call("sendChatAction", { chat_id: chatId, action });

// Long polling: Telegram holds the request open for up to `timeout` seconds
export const getUpdates = ({ offset, timeout }) =>
  call("getUpdates", { offset, timeout, allowed_updates: ["message"] }, (timeout + 10) * 1000);

export const setWebhook = (params) => call("setWebhook", params);

export const deleteWebhook = () => call("deleteWebhook", { drop_pending_updates: false });

export const setMyCommands = (commands) => call("setMyCommands", { commands });