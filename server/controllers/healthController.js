import env from "../config/env.js";
import { isDbConnected } from "../config/db.js";

export const getHealth = (req, res) => {
  res.status(200).json({
    success: true,
    service: "OmniBuddy AI Server",
    status: "running",
    environment: env.nodeEnv,
    database: isDbConnected() ? "connected" : "disconnected",
    // Only modes are shown. Never keys, passwords or addresses.
    ai: { provider: env.ai.provider, mode: env.ai.mode },
    email: { mode: env.email.enabled ? "smtp" : "development" },
    uptimeSeconds: Math.round(process.uptime()),
    timestamp: new Date().toISOString(),
  });
};