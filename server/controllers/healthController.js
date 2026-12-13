import env from "../config/env.js";
import { isDbConnected } from "../config/db.js";

export const getHealth = (req, res) => {
  res.status(200).json({
    success: true,
    service: "OmniBuddy AI Server",
    status: "running",
    environment: env.nodeEnv,
    database: isDbConnected() ? "connected" : "disconnected",
    // Only the provider name and mode are shown. Never keys or model names.
    ai: { provider: env.ai.provider, mode: env.ai.mode },
    uptimeSeconds: Math.round(process.uptime()),
    timestamp: new Date().toISOString(),
  });
};