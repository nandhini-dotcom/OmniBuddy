import env from "../../config/env.js";
import WebhookEvent from "../../models/WebhookEvent.js";
import {
  findLinkedUser,
  processIncomingMessage,
  startFreshConversation,
} from "../../services/messageProcessor.js";
import { redeemLinkCode, unlinkPlatform } from "../../services/platformLinkService.js";
import { TelegramApiError, sendChatAction, sendMessage } from "./telegramApi.js";
import { normalizeTelegramUpdate, parseCommand } from "./telegramNormalizer.js";
import { splitMessage, toTelegramHtml } from "./telegramFormatter.js";
import { getFeatureFlags } from "../../services/settingsService.js";

const PLATFORM = "telegram";

const UNLINKED_TEXT = [
  "Hi! To chat with OmniBuddy here, connect this Telegram account to your OmniBuddy account:",
  "",
  `1. Log in at ${env.clientUrl}`,
  "2. Open Platforms and choose Connect Telegram",
  "3. Tap the button, or send me the code like this: /link YOURCODE",
].join("\n");

const HELP_TEXT = [
  "OmniBuddy on Telegram",
  "",
  "Send me any message and I will answer.",
  "/new starts a fresh conversation",
  "/unlink disconnects this Telegram account",
  "/help shows this message",
  "",
  "I can read text messages here. For pictures and documents, use the OmniBuddy website.",
].join("\n");

// Too many wrong codes from one Telegram account: block for a while
const MAX_FAILED_CODES = 5;
const BLOCK_MS = 15 * 60 * 1000;
const failedCodes = new Map();

const isBlocked = (userId) => {
  const entry = failedCodes.get(userId);
  return Boolean(entry && entry.resetAt > Date.now() && entry.count >= MAX_FAILED_CODES);
};

const recordFailure = (userId) => {
  const entry = failedCodes.get(userId);
  if (!entry || entry.resetAt <= Date.now()) {
    failedCodes.set(userId, { count: 1, resetAt: Date.now() + BLOCK_MS });
  } else {
    entry.count += 1;
  }
};

const sendPlain = (chatId, text) => sendMessage({ chatId, text: text.slice(0, 4096) });

// Sends an AI answer: nicely formatted, in pieces, and plain text if Telegram rejects the format
const sendFormatted = async (chatId, markdown) => {
  for (const part of splitMessage(markdown)) {
    try {
      await sendMessage({ chatId, text: toTelegramHtml(part), parseMode: "HTML" });
    } catch (error) {
      if (error instanceof TelegramApiError && error.code === 400) {
        await sendMessage({ chatId, text: part.slice(0, 4096) });
      } else {
        throw error;
      }
    }
  }
};

// Shows "typing..." in Telegram while the AI is working
const withTyping = async (chatId, task) => {
  const ping = () => sendChatAction(chatId).catch(() => {});
  ping();
  const timer = setInterval(ping, 4000);
  try {
    return await task();
  } finally {
    clearInterval(timer);
  }
};

const linkWithCode = async (message, code) => {
  const { chatId, userId, displayName, firstName } = message;
  
  // An administrator can switch the Telegram bot or the AI chat off
  const flags = await getFeatureFlags();
  if (!flags.telegram || !flags.chat) {
    return sendPlain(chatId, "OmniBuddy is temporarily unavailable. Please try again later.");
  }

  if (!code) {
    await sendPlain(chatId, "Please send the code from the OmniBuddy website, like this: /link YOURCODE");
    return;
  }
  if (isBlocked(userId)) {
    await sendPlain(chatId, "Too many wrong codes. Please wait 15 minutes and try again.");
    return;
  }

  const result = await redeemLinkCode({
    platform: PLATFORM,
    platformUserId: userId,
    displayName,
    code,
  });

  if (!result.ok) {
    if (result.reason === "taken") {
      await sendPlain(
        chatId,
        "This Telegram account is already connected to an OmniBuddy account. Send /unlink first, or disconnect it on the website."
      );
    } else if (result.reason === "already") {
      await sendPlain(chatId, "That OmniBuddy account already has a Telegram account connected.");
    } else {
      recordFailure(userId);
      await sendPlain(
        chatId,
        "That code is not valid or has expired. Create a new one on the Platforms page of the website."
      );
    }
    return;
  }

  await sendPlain(
    chatId,
    `✅ Connected! Hi ${firstName || "there"}. Send me a message and I will answer.\n\nSend /new for a fresh conversation, or /unlink to disconnect.`
  );
};

const handleCommand = async (message, command) => {
  const { chatId, userId } = message;

  switch (command.name) {
    case "start": {
      if (command.args) return linkWithCode(message, command.args);
      const linked = await findLinkedUser({ platform: PLATFORM, platformUserId: userId });
      return sendPlain(
        chatId,
        linked
          ? `Welcome back, ${linked.user.name.split(" ")[0]}! Send me a message and I will answer.`
          : UNLINKED_TEXT
      );
    }
    case "link":
      return linkWithCode(message, command.args);
    case "help":
      return sendPlain(chatId, HELP_TEXT);
    case "new": {
      const linked = await findLinkedUser({ platform: PLATFORM, platformUserId: userId });
      if (!linked) return sendPlain(chatId, UNLINKED_TEXT);
      await startFreshConversation(linked.user, PLATFORM);
      return sendPlain(chatId, "Started a new conversation. What would you like to talk about?");
    }
    case "unlink": {
      const linked = await findLinkedUser({ platform: PLATFORM, platformUserId: userId });
      if (!linked) return sendPlain(chatId, "This Telegram account is not connected.");
      await unlinkPlatform({ user: linked.user, platform: PLATFORM });
      return sendPlain(chatId, "Disconnected. Your earlier conversations stay in your OmniBuddy history.");
    }
    default:
      return sendPlain(chatId, "I do not know that command. Send /help to see what I can do.");
  }
};

const handleChat = async (message) => {
  const { chatId } = message;

  const result = await withTyping(chatId, () => processIncomingMessage(message));

  switch (result.status) {
    case "ok":
      return sendFormatted(chatId, result.reply);
    case "ai_error":
      return sendPlain(chatId, `⚠️ ${result.message}`);
    case "unlinked":
      return sendPlain(chatId, UNLINKED_TEXT);
    case "rate_limited":
      return sendPlain(chatId, "You are sending messages too quickly. Please wait a minute and try again.");
    case "busy":
      return sendPlain(chatId, "I am still answering your last message. Please wait a moment.");
    case "disabled":
      return sendPlain(chatId, "This OmniBuddy account has been disabled. Please contact support.");
    default:
      return undefined; // "duplicate": already handled, stay quiet
  }
};

const processUpdate = async (update) => {
  const message = normalizeTelegramUpdate(update);
  if (!message) return;

  if (!message.hasText) {
    await sendPlain(
      message.chatId,
      "I can only read text messages here for now. For pictures and documents, please use the OmniBuddy website."
    );
    return;
  }

  const command = parseCommand(message.message);
  if (command) {
    await handleCommand(message, command);
    return;
  }

  await handleChat(message);
};

/**
 * The single entry point for Telegram updates (polling and webhook both call this).
 * An update that was already handled is ignored.
 */
export const handleTelegramUpdate = async (update) => {
  if (!update || !Number.isInteger(update.update_id)) return;
  const eventId = String(update.update_id);

  try {
    await WebhookEvent.create({ platform: PLATFORM, eventId });
  } catch (error) {
    if (error?.code === 11000) return; // duplicate delivery
    throw error;
  }

  try {
    await processUpdate(update);
    await WebhookEvent.updateOne({ platform: PLATFORM, eventId }, { status: "processed" });
  } catch (error) {
    console.error(`[telegram] Could not handle an update: ${error.message}`);
    await WebhookEvent.updateOne({ platform: PLATFORM, eventId }, { status: "failed" }).catch(
      () => {}
    );
  }
};