import crypto from "crypto";
import env from "../config/env.js";
import { handleTelegramUpdate } from "../integrations/telegram/telegramService.js";

const digest = (value) => crypto.createHash("sha256").update(String(value)).digest();

// Compares two secrets without leaking, through timing, how much of them matched
const safeEqual = (a, b) => crypto.timingSafeEqual(digest(a), digest(b));

// POST /api/webhooks/telegram
export const telegramWebhook = (req, res) => {
  if (!env.telegram.enabled || env.telegram.mode !== "webhook") {
    return res.sendStatus(404);
  }

  // Telegram sends the secret we gave it. Anything else did not come from Telegram.
  const received = req.get("x-telegram-bot-api-secret-token") || "";
  if (!safeEqual(received, env.telegram.webhookSecret)) {
    return res.sendStatus(401);
  }

  // Answer at once. The AI can take a minute, and Telegram must not wait.
  res.sendStatus(200);

  handleTelegramUpdate(req.body).catch((error) => {
    console.error(`[telegram] Webhook update failed: ${error.message}`);
  });
  return undefined;
};