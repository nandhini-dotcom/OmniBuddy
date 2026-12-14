import env from "../config/env.js";
import { isDbConnected } from "../config/db.js";

export const getHealth = (req, res) => {
  res.status(200).json({
    success: true,
    service: "OmniBuddy AI Server",
    status: "running",
    environment: env.nodeEnv,
    database: isDbConnected() ? "connected" : "disconnected",
    // Only names and modes are shown. Never keys, models, passwords or addresses.
    ai: { mode: env.ai.mode, providers: env.ai.providers.map((item) => item.id) },
    email: { mode: env.email.enabled ? "smtp" : "development" },
    uptimeSeconds: Math.round(process.uptime()),
    timestamp: new Date().toISOString(),
  });
};