import env from "../config/env.js";
import ConnectedPlatform from "../models/ConnectedPlatform.js";
import PlatformIdentity from "../models/PlatformIdentity.js";
import AppError from "../utils/AppError.js";
import asyncHandler from "../utils/asyncHandler.js";
import { getBotInfo } from "../integrations/telegram/telegramRunner.js";
import { createLinkCode, unlinkPlatform } from "../services/platformLinkService.js";

const telegramEntry = async (user) => {
  const [identity, record] = await Promise.all([
    PlatformIdentity.findOne({ user: user._id, platform: "telegram" }),
    ConnectedPlatform.findOne({ user: user._id, platform: "telegram" }).select("+linkCodeExpires"),
  ]);

  let status = "not_connected";
  if (identity) status = "connected";
  else if (record?.status === "pending" && record.linkCodeExpires > new Date()) status = "pending";

  const bot = getBotInfo();

  return {
    id: "telegram",
    name: "Telegram",
    // Available only when the server has a working bot
    available: env.telegram.enabled && Boolean(bot),
    status,
    displayName: record?.displayName || identity?.displayName || null,
    connectedAt: record?.connectedAt || null,
    botUsername: bot?.username || null,
  };
};

// GET /api/platforms
export const listPlatforms = asyncHandler(async (req, res) => {
  const telegram = await telegramEntry(req.user);

  res.json({
    success: true,
    platforms: [
      telegram,
      { id: "whatsapp", name: "WhatsApp", available: false, status: "not_connected", note: "Not available. WhatsApp's business terms do not allow general-purpose AI assistants." },
      { id: "instagram", name: "Instagram", available: false, status: "not_connected", note: "Not available yet." },
    ],
  });
});

// POST /api/platforms/telegram/link
export const startTelegramLink = asyncHandler(async (req, res) => {
  const bot = getBotInfo();
  if (!env.telegram.enabled || !bot) {
    throw new AppError("Telegram is not set up on this server yet.", 503);
  }

  const { code, expiresAt } = await createLinkCode({ user: req.user, platform: "telegram" });

  res.status(201).json({
    success: true,
    code,
    displayCode: `${code.slice(0, 4)}-${code.slice(4)}`,
    expiresAt: expiresAt.toISOString(),
    botUsername: bot.username,
    // Opens Telegram and sends "/start CODE" for the person
    deepLink: `https://t.me/${bot.username}?start=${code}`,
  });
});

// DELETE /api/platforms/telegram
export const disconnectTelegram = asyncHandler(async (req, res) => {
  await unlinkPlatform({ user: req.user, platform: "telegram" });
  res.json({ success: true, message: "Telegram disconnected." });
});