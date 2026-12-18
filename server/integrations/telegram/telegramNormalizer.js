// Turns a Telegram update into the common message format used by every connector.
// Returns null for anything we do not handle (groups, bots, other update types).
export const normalizeTelegramUpdate = (update) => {
  const message = update?.message;
  if (!message || !message.chat || !message.from) return null;
  if (message.chat.type !== "private" || message.from.is_bot) return null;

  const text = typeof message.text === "string" ? message.text.trim() : "";

  return {
    platform: "telegram",
    userId: String(message.from.id), // the platform-specific user id
    message: text.slice(0, 4096),
    // chat id + message id is unique for every message
    messageId: `${message.chat.id}:${message.message_id}`,
    chatId: message.chat.id,
    hasText: text.length > 0,
    firstName: String(message.from.first_name || "").slice(0, 60),
    displayName: message.from.username
      ? `@${message.from.username}`
      : String(message.from.first_name || "Telegram user").slice(0, 100),
  };
};

// "/link ABCD-EFGH" -> { name: "link", args: "ABCD-EFGH" }.  "/help@MyBot" works too.
export const parseCommand = (text) => {
  const match = /^\/([A-Za-z0-9_]{1,32})(?:@[A-Za-z0-9_]+)?(?:\s+([\s\S]*))?$/.exec(text);
  return match ? { name: match[1].toLowerCase(), args: (match[2] || "").trim() } : null;
};