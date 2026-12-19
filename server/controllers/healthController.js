import env from "../config/env.js";
import { isDbConnected } from "../config/db.js";

// A public address, so in production it reveals as little as possible.
// Details such as AI providers and uptime are in the admin area instead.
export const getHealth = (req, res) => {
  const body = {
    success: true,
    service: "OmniBuddy AI Server",
    status: "running",
    database: isDbConnected() ? "connected" : "disconnected",
    timestamp: new Date().toISOString(),
  };

  if (!env.isProduction) {
    body.environment = env.nodeEnv;
    body.ai = { mode: env.ai.mode, providers: env.ai.providers.map((item) => item.id) };
    body.email = { mode: env.email.enabled ? "smtp" : "development" };
    body.uptimeSeconds = Math.round(process.uptime());
  }

  res.status(200).json(body);
};