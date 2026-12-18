import env from "../config/env.js";
import { isDbConnected } from "../config/db.js";
import PlatformIdentity from "../models/PlatformIdentity.js";
import WebhookEvent from "../models/WebhookEvent.js";
import AppError from "../utils/AppError.js";
import asyncHandler from "../utils/asyncHandler.js";
import { getBotInfo } from "../integrations/telegram/telegramRunner.js";
import { generateText, getProviderStates } from "../services/ai/aiService.js";
import { AiError } from "../services/ai/http.js";
import { getOverviewStats, getUsageStats } from "../services/adminStatsService.js";
import { listAdminActions, logAdminAction } from "../services/auditService.js";
import { FEATURES, getFeatureFlags, updateFeatureFlags } from "../services/settingsService.js";
import { getSystemHealth } from "../services/systemHealthService.js";

const featureList = (flags) =>
  FEATURES.map((feature) => ({
    key: feature.key,
    label: feature.label,
    description: feature.description,
    enabled: flags[feature.key],
  }));

// GET /api/admin/overview
export const getOverview = asyncHandler(async (req, res) => {
  const [stats, recentActions] = await Promise.all([
    getOverviewStats(),
    listAdminActions({ limit: 8 }),
  ]);

  res.json({
    success: true,
    stats,
    status: {
      database: isDbConnected() ? "connected" : "disconnected",
      aiMode: env.ai.mode,
      aiProviders: env.ai.providers.length,
      telegram: env.telegram.enabled && getBotInfo() ? "on" : "off",
      email: env.email.enabled ? "smtp" : "development",
    },
    recentActions,
  });
});

// GET /api/admin/usage
export const getUsage = asyncHandler(async (req, res) => {
  res.json({ success: true, usage: await getUsageStats() });
});

// GET /api/admin/platforms   (no secrets: never tokens, never the webhook secret)
export const getPlatforms = asyncHandler(async (req, res) => {
  const since = new Date(Date.now() - 24 * 60 * 60 * 1000);
  const bot = getBotInfo();

  const [linkedAccounts, eventRows] = await Promise.all([
    PlatformIdentity.countDocuments({ platform: "telegram" }),
    WebhookEvent.aggregate([
      { $match: { platform: "telegram", receivedAt: { $gte: since } } },
      { $group: { _id: "$status", count: { $sum: 1 } } },
    ]),
  ]);

  const countOf = (status) => eventRows.find((row) => row._id === status)?.count || 0;

  res.json({
    success: true,
    platforms: [
      {
        id: "telegram",
        name: "Telegram",
        configured: Boolean(env.telegram.token),
        running: env.telegram.enabled && Boolean(bot),
        mode: env.telegram.enabled ? env.telegram.mode : null,
        botUsername: bot?.username || null,
        problem: env.telegram.problem || null,
        linkedAccounts,
        updates24h: {
          processed: countOf("processed"),
          failed: countOf("failed"),
          received: countOf("received"),
        },
      },
      {
        id: "whatsapp",
        name: "WhatsApp",
        running: false,
        note: "Not available. WhatsApp's business terms do not allow general-purpose AI assistants.",
      },
      { id: "instagram", name: "Instagram", running: false, note: "Not available yet." },
    ],
    email: { mode: env.email.enabled ? "smtp" : "development" },
  });
});

// GET /api/admin/ai   (read-only. API keys are never sent)
export const getAiConfig = asyncHandler(async (req, res) => {
  const states = getProviderStates();

  res.json({
    success: true,
    mode: env.ai.mode,
    settings: {
      maxContextMessages: env.ai.maxContextMessages,
      maxOutputTokens: env.ai.maxOutputTokens,
      timeoutSeconds: Math.round(env.ai.timeoutMs / 1000),
    },
    providers: env.ai.providers.map((provider, index) => {
      let host = "";
      try {
        host = provider.baseUrl ? new URL(provider.baseUrl).host : "";
      } catch {
        host = "";
      }
      return {
        id: provider.id,
        label: provider.label,
        type: provider.type,
        model: provider.model,
        vision: Boolean(provider.vision),
        hasKey: Boolean(provider.apiKey),
        host,
        order: index + 1,
        coolingDownUntil: states.find((state) => state.id === provider.id)?.coolingDownUntil || null,
      };
    }),
  });
});

// POST /api/admin/ai/test   body: { providerId }
// Sends one tiny question to one provider, to check that it works.
export const testAiProvider = asyncHandler(async (req, res) => {
  const provider = env.ai.providers.find((item) => item.id === req.body.providerId);
  if (!provider) throw new AppError("That provider is not configured.", 404);

  const started = Date.now();

  try {
    const result = await generateText({
      system: "You are a connection test. Reply with the single word OK.",
      messages: [{ role: "user", content: "Test" }],
      maxTokens: 256,
      preferred: provider.id,
    });

    await logAdminAction(req, {
      action: "ai.test",
      targetType: "ai",
      details: `Tested ${provider.label}: worked`,
    });

    res.json({
      success: true,
      ok: true,
      latencyMs: Date.now() - started,
      reply: result.content.slice(0, 80),
    });
  } catch (error) {
    if (error instanceof AiError) {
      await logAdminAction(req, {
        action: "ai.test",
        targetType: "ai",
        details: `Tested ${provider.label}: failed`,
      });

      return res.json({
        success: true,
        ok: false,
        latencyMs: Date.now() - started,
        message: error.message,
        detail: String(error.logDetail || "").slice(0, 300),
      });
    }
    throw error;
  }
  return undefined;
});

// GET /api/admin/features
export const getFeatures = asyncHandler(async (req, res) => {
  res.json({ success: true, features: featureList(await getFeatureFlags()) });
});

// PATCH /api/admin/features   body: { documents: false, ... }
export const setFeatures = asyncHandler(async (req, res) => {
  const flags = await updateFeatureFlags(req.body, req.user._id);

  await logAdminAction(req, {
    action: "features.update",
    targetType: "feature",
    details: Object.entries(req.body)
      .map(([key, value]) => `${key}=${value ? "on" : "off"}`)
      .join(", "),
  });

  res.json({ success: true, features: featureList(flags) });
});

// GET /api/admin/health
export const getHealth = asyncHandler(async (req, res) => {
  res.json({ success: true, health: await getSystemHealth() });
});

// GET /api/admin/logs?limit=10&mine=1
export const getLogs = asyncHandler(async (req, res) => {
  const logs = await listAdminActions({
    limit: req.query.limit,
    adminId: req.query.mine === "1" ? req.user._id : null,
  });
  res.json({ success: true, logs });
});