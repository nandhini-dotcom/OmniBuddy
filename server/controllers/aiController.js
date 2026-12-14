import env from "../config/env.js";
import asyncHandler from "../utils/asyncHandler.js";

// GET /api/ai/providers
// Names only. Keys, models and addresses never leave the server.
export const listProviders = asyncHandler(async (req, res) => {
  const providers = env.ai.providers.map(({ id, label }) => ({ id, label }));
  const saved = req.user.aiProvider || "auto";
  const current = saved === "auto" || providers.some((item) => item.id === saved) ? saved : "auto";

  res.json({ success: true, mode: env.ai.mode, providers, current });
});