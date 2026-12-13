import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";

// Always load server/.env, no matter which folder the command is run from.
const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(__dirname, "..", ".env") });

const configError = (message) => {
  console.error(`\n[CONFIG ERROR] ${message}\n`);
  process.exit(1);
};

const required = (name) => {
  const value = process.env[name];
  if (!value || !value.trim()) {
    configError(`${name} is missing. Add it to server/.env (see server/.env.example).`);
  }
  return value.trim();
};

const positiveInt = (name, fallback) => {
  const value = Number(process.env[name]);
  return Number.isInteger(value) && value > 0 ? value : fallback;
};

const nodeEnv = process.env.NODE_ENV || "development";

const jwtSecret = required("JWT_SECRET");
if (jwtSecret.length < 32 || jwtSecret.startsWith("PASTE_")) {
  configError(
    "JWT_SECRET is not set to a real secret. Generate one with:\n" +
      "  node -e \"console.log(require('crypto').randomBytes(48).toString('hex'))\"\n" +
      "and paste it into server/.env"
  );
}

// ---------- AI settings ----------
const AI_PROVIDERS = ["mock", "openai", "anthropic"];
const aiProvider = (process.env.AI_PROVIDER || "mock").trim().toLowerCase();
if (!AI_PROVIDERS.includes(aiProvider)) {
  configError(`AI_PROVIDER must be one of: ${AI_PROVIDERS.join(", ")}.`);
}

const aiApiKey = (process.env.AI_API_KEY || "").trim();
const aiModel = (process.env.AI_MODEL || "").trim();

if (aiProvider !== "mock") {
  if (!aiApiKey || aiApiKey.startsWith("PASTE_")) {
    configError(
      `AI_PROVIDER is "${aiProvider}" but AI_API_KEY is not set in server/.env.\n` +
        "Add your key, or set AI_PROVIDER=mock to keep using simulated replies."
    );
  }
  if (!aiModel) {
    configError(
      `AI_PROVIDER is "${aiProvider}" but AI_MODEL is not set in server/.env.\n` +
        "Copy a model name from your provider's documentation."
    );
  }
}

const defaultBaseUrls = {
  mock: "",
  openai: "https://api.openai.com/v1",
  anthropic: "https://api.anthropic.com",
};

// ---------- Email settings ----------
const smtpHost = (process.env.SMTP_HOST || "").trim();
const smtpUser = (process.env.SMTP_USER || "").trim();
// Google shows App Passwords with spaces. We remove them.
const smtpPass = (process.env.SMTP_PASS || "").replace(/\s+/g, "");
const smtpPort = positiveInt("SMTP_PORT", 465);

// Email is ON only when host, user and password are all filled in.
const emailFilled = [smtpHost, smtpUser, smtpPass].filter(Boolean).length;
if (emailFilled > 0 && emailFilled < 3) {
  configError(
    "Email settings are incomplete. Fill in SMTP_HOST, SMTP_USER and SMTP_PASS in server/.env,\n" +
      "or leave all three empty to use development mode (reset links print in the terminal)."
  );
}
const emailEnabled = emailFilled === 3;

const smtpSecure =
  process.env.SMTP_SECURE !== undefined && process.env.SMTP_SECURE.trim() !== ""
    ? process.env.SMTP_SECURE.trim().toLowerCase() === "true"
    : smtpPort === 465;

const env = {
  nodeEnv,
  isProduction: nodeEnv === "production",
  port: Number(process.env.PORT) || 5000,
  clientUrl: process.env.CLIENT_URL || "http://localhost:5173",
  mongoUri: required("MONGODB_URI"),
  jwtSecret,
  jwtExpiresDays: Number(process.env.JWT_EXPIRES_DAYS) || 7,
  bcryptRounds: Number(process.env.BCRYPT_ROUNDS) || 12,
  cookieName: "omnibuddy_token",
  ai: {
    provider: aiProvider,
    mode: aiProvider === "mock" ? "mock" : "live",
    apiKey: aiApiKey,
    model: aiProvider === "mock" ? "mock" : aiModel,
    baseUrl: (process.env.AI_BASE_URL || defaultBaseUrls[aiProvider]).trim().replace(/\/+$/, ""),
    maxContextMessages: positiveInt("AI_MAX_CONTEXT_MESSAGES", 20),
    maxOutputTokens: positiveInt("AI_MAX_OUTPUT_TOKENS", 1024),
    timeoutMs: positiveInt("AI_TIMEOUT_MS", 60000),
  },
  email: {
    enabled: emailEnabled,
    host: smtpHost,
    port: smtpPort,
    secure: smtpSecure,
    user: smtpUser,
    pass: smtpPass,
    from: (process.env.EMAIL_FROM || "").trim() || (smtpUser ? `OmniBuddy <${smtpUser}>` : ""),
  },
};

export default env;