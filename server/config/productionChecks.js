import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import env from "./env.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const clientIndex = path.resolve(__dirname, "../../client/dist/index.html");

// Returns { errors, warnings }. In production, any error stops the server from starting.
export const checkProduction = () => {
  const problems = [];
  const warnings = [];

  let url = null;
  try {
    url = new URL(env.clientUrl);
  } catch {
    problems.push("CLIENT_URL is not a valid web address.");
  }
  if (url) {
    if (url.protocol !== "https:") {
      problems.push("CLIENT_URL must start with https:// (login cookies are marked secure).");
    }
    if (["localhost", "127.0.0.1"].includes(url.hostname)) {
      problems.push("CLIENT_URL still points to localhost. Use your real website address.");
    }
    if (env.clientUrl.endsWith("/")) {
      warnings.push("CLIENT_URL should not end with a slash.");
    }
  }

  if (env.jwtSecret.length < 48) warnings.push("JWT_SECRET is short. Use at least 48 random characters.");
  if (env.bcryptRounds < 12) warnings.push("BCRYPT_ROUNDS is below 12.");

  if (env.ai.mode === "mock") {
    problems.push("No real AI provider is configured. People would get simulated replies.");
  }
  if (!env.email.enabled) {
    problems.push("Email is not configured, so password reset cannot work. Fill in the SMTP_* lines.");
  }

  if (env.telegram.token && !env.telegram.enabled) {
    warnings.push(`Telegram is turned off: ${env.telegram.problem}`);
  }
  if (env.telegram.enabled && env.telegram.mode !== "webhook") {
    warnings.push("Telegram is in polling mode. Webhook mode is recommended on a server.");
  }

  if (/127\.0\.0\.1|localhost/.test(env.mongoUri)) {
    warnings.push("MONGODB_URI points to a database on this same computer.");
  }
  if (!fs.existsSync(clientIndex)) {
    problems.push("The website is not built (client/dist is missing). Run: npm run build");
  }

  // Local practice only: shows the problems but does not stop the server
  if (process.env.PRODUCTION_REHEARSAL === "true") {
    return {
      errors: [],
      warnings: [...problems.map((item) => `(rehearsal) ${item}`), ...warnings],
    };
  }

  return { errors: problems, warnings };
};