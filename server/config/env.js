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
const isProduction = nodeEnv === "production";

const jwtSecret = required("JWT_SECRET");
if (jwtSecret.length < 32 || jwtSecret.startsWith("PASTE_")) {
  configError(
    "JWT_SECRET is not set to a real secret. Generate one with:\n" +
      "  node -e \"console.log(require('crypto').randomBytes(48).toString('hex'))\"\n" +
      "and paste it into server/.env"
  );
}

// ---------- AI providers ----------
const PROVIDER_ID_PATTERN = /^[a-z][a-z0-9]{0,19}$/;
const AI_TYPES = ["openai", "anthropic"];
const TOKEN_PARAMS = ["max_tokens", "max_completion_tokens"];
const OPENAI_URL = "https://api.openai.com/v1";
const ANTHROPIC_URL = "https://api.anthropic.com";

// Shortcuts: for these names you only fill in the key and the model.
const PRESETS = {
  gemini: {
    type: "openai",
    label: "Gemini",
    baseUrl: "https://generativelanguage.googleapis.com/v1beta/openai",
    tokenParam: "max_tokens",
  },
  claude: { type: "anthropic", label: "Claude", baseUrl: ANTHROPIC_URL },
  anthropic: { type: "anthropic", label: "Claude", baseUrl: ANTHROPIC_URL },
  openai: {
    type: "openai",
    label: "ChatGPT",
    baseUrl: OPENAI_URL,
    tokenParam: "max_completion_tokens",
  },
};

const isLocalUrl = (url) => /^https?:\/\/(localhost|127\.0\.0\.1)(:|\/|$)/i.test(url);
const capitalize = (text) => text.charAt(0).toUpperCase() + text.slice(1);

// Reads one provider's settings. Returns { provider } or { reason } (why it is turned off).
const buildProvider = (id, read) => {
  const upper = id.toUpperCase();
  const preset = PRESETS[id];

  const type = (read("TYPE") || preset?.type || "openai").toLowerCase();
  if (!AI_TYPES.includes(type)) {
    return { reason: `AI_${upper}_TYPE must be "openai" or "anthropic"` };
  }

  const baseUrl = (
    read("BASE_URL") ||
    preset?.baseUrl ||
    (type === "anthropic" ? ANTHROPIC_URL : "")
  ).replace(/\/+$/, "");
  if (!baseUrl) {
    return { reason: `AI_${upper}_BASE_URL is empty (the service address is required for "${id}")` };
  }

  const local = isLocalUrl(baseUrl);
  if (!local && !baseUrl.startsWith("https://")) {
    return { reason: `AI_${upper}_BASE_URL must start with https://` };
  }

  const apiKey = read("API_KEY");
  if (!local && (!apiKey || /^(PASTE_|your-)/i.test(apiKey))) {
    return { reason: `AI_${upper}_API_KEY is empty` };
  }

  const model = read("MODEL");
  if (!model) return { reason: `AI_${upper}_MODEL is empty` };

  const tokenParam = (read("TOKEN_PARAM") || preset?.tokenParam || "max_tokens").toLowerCase();
  if (!TOKEN_PARAMS.includes(tokenParam)) {
    return { reason: `AI_${upper}_TOKEN_PARAM must be max_tokens or max_completion_tokens` };
  }

    // Gemini, Claude and ChatGPT can read images. For other services set AI_<NAME>_VISION=true.
  const visionSetting = read("VISION").toLowerCase();
  const vision = visionSetting === "" ? Boolean(preset) : visionSetting === "true";

  return {
    provider: {
      id,
      vision,
      type,
      label: read("LABEL").slice(0, 30) || preset?.label || capitalize(id),
      apiKey,
      model,
      baseUrl,
      tokenParam,
    },
  };
};

let providers = [];
const skipped = [];

const listedIds = [
  ...new Set(
    (process.env.AI_PROVIDERS || "")
      .split(",")
      .map((item) => item.trim().toLowerCase())
      .filter(Boolean)
  ),
];

if (listedIds.length > 0) {
  // New style: AI_PROVIDERS=gemini,claude,openai
  for (const id of listedIds) {
    if (!PROVIDER_ID_PATTERN.test(id)) {
      configError(
        `AI_PROVIDERS contains an invalid name "${id}". Use lowercase letters and numbers only, ` +
          "starting with a letter (for example: gemini,claude,openai)."
      );
    }
    const read = (name) => (process.env[`AI_${id.toUpperCase()}_${name}`] || "").trim();
    const result = buildProvider(id, read);
    if (result.provider) providers.push(result.provider);
    else skipped.push({ id, reason: result.reason });
  }

  if (providers.length === 0 && isProduction) {
    configError("AI_PROVIDERS is set but no provider is fully configured. Check the AI_* lines.");
  }
} else {
  // Old style (Phase 5): AI_PROVIDER, AI_API_KEY, AI_MODEL, AI_BASE_URL still work.
  const legacy = (process.env.AI_PROVIDER || "mock").trim().toLowerCase();
  if (!["mock", "openai", "anthropic"].includes(legacy)) {
    configError("AI_PROVIDER must be mock, openai or anthropic. (Or use AI_PROVIDERS.)");
  }

  if (legacy !== "mock") {
    const legacyNames = { API_KEY: "AI_API_KEY", MODEL: "AI_MODEL", BASE_URL: "AI_BASE_URL" };
    const read = (name) =>
      legacyNames[name] ? (process.env[legacyNames[name]] || "").trim() : "";
    const result = buildProvider(legacy, read);
    if (!result.provider) {
      configError(`${result.reason}. Fill it in, or set AI_PROVIDER=mock to use simulated replies.`);
    }
    providers.push(result.provider);
  }
}

const aiMode = providers.length > 0 ? "live" : "mock";

if (providers.length === 0) {
  // DEVELOPMENT ONLY: simulated replies. Never used while a real AI is configured.
  providers = [
    {
      id: "mock",
      type: "mock",
      label: "Simulated (development)",
      apiKey: "",
      model: "mock",
      baseUrl: "",
      tokenParam: "max_tokens",
      vision: true,
    },
  ];
}

if (aiMode === "live") {
  console.log(
    `[ai] Live mode. Order for Auto: ${providers.map((item) => item.label).join(" -> ")}`
  );
} else {
  console.log("[ai] Development mode: no real AI is configured. Replies are simulated.");
}
for (const item of skipped) {
  console.warn(`[ai] ${item.id} is turned off: ${item.reason}`);
}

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
   // ---------- Image Studio (create and edit pictures) ----------
const studioProvider = (process.env.STUDIO_PROVIDER || "").trim().toLowerCase();
let studio = { enabled: false, provider: "", apiKey: "", model: "", baseUrl: "", imageSize: "" };

if (studioProvider) {
  if (!["gemini", "openai"].includes(studioProvider)) {
    console.warn("[studio] STUDIO_PROVIDER must be gemini or openai. Image Studio is turned off.");
  } else {
    // If there is no separate key, the key of the same company in AI_PROVIDERS is used
    const apiKey = (
      process.env.STUDIO_API_KEY ||
      process.env[`AI_${studioProvider.toUpperCase()}_API_KEY`] ||
      ""
    ).trim();
    const model = (process.env.STUDIO_MODEL || "").trim();
    const baseUrl = (
      process.env.STUDIO_BASE_URL ||
      (studioProvider === "gemini"
        ? "https://generativelanguage.googleapis.com/v1beta"
        : "https://api.openai.com/v1")
    )
      .trim()
      .replace(/\/+$/, "");

    if (!apiKey || /^(PASTE_|your-)/i.test(apiKey)) {
      console.warn("[studio] Turned off: no API key (set STUDIO_API_KEY or the AI_* key of the same company).");
    } else if (!model) {
      console.warn("[studio] Turned off: STUDIO_MODEL is empty.");
    } else if (!baseUrl.startsWith("https://")) {
      console.warn("[studio] Turned off: STUDIO_BASE_URL must start with https://");
    } else {
      studio = {
        enabled: true,
        provider: studioProvider,
        apiKey,
        model,
        baseUrl,
        imageSize: (process.env.STUDIO_IMAGE_SIZE || "").trim(),
      };
    }
  }
}
console.log(
  studio.enabled
    ? `[studio] Image Studio is on (${studio.provider}).`
    : "[studio] Image Studio is off."
); 
// ---------- Telegram connector ----------
const telegramToken = (process.env.TELEGRAM_BOT_TOKEN || "").trim();
const telegramMode =
  (process.env.TELEGRAM_MODE || "").trim().toLowerCase() || (isProduction ? "webhook" : "polling");
const telegramWebhookUrl = (process.env.TELEGRAM_WEBHOOK_URL || "").trim();
const telegramWebhookSecret = (process.env.TELEGRAM_WEBHOOK_SECRET || "").trim();

let telegramProblem = "";
if (telegramToken) {
  if (!/^\d{5,}:[A-Za-z0-9_-]{30,}$/.test(telegramToken)) {
    telegramProblem = "TELEGRAM_BOT_TOKEN does not look like a real bot token (copy it again from BotFather).";
  } else if (!["polling", "webhook"].includes(telegramMode)) {
    telegramProblem = "TELEGRAM_MODE must be polling or webhook.";
  } else if (telegramMode === "webhook") {
    if (!telegramWebhookUrl.startsWith("https://")) {
      telegramProblem = "Webhook mode needs TELEGRAM_WEBHOOK_URL starting with https://";
    } else if (!/^[A-Za-z0-9_-]{16,256}$/.test(telegramWebhookSecret)) {
      telegramProblem =
        "Webhook mode needs TELEGRAM_WEBHOOK_SECRET (16 to 256 letters, numbers, _ or -).";
    }
  }
}

const telegram = {
  enabled: Boolean(telegramToken) && !telegramProblem,
  token: telegramToken,
  mode: telegramMode,
  webhookUrl: telegramWebhookUrl,
  webhookSecret: telegramWebhookSecret,
  problem: telegramProblem,
};

const env = {
  nodeEnv,
  isProduction,
  port: Number(process.env.PORT) || 5000,
  clientUrl: process.env.CLIENT_URL || "http://localhost:5173",
  mongoUri: required("MONGODB_URI"),
  jwtSecret,
  jwtExpiresDays: Number(process.env.JWT_EXPIRES_DAYS) || 7,
  bcryptRounds: Number(process.env.BCRYPT_ROUNDS) || 12,
  cookieName: "omnibuddy_token",
  telegram,
  studio,
  ai: {
    mode: aiMode, // "live" or "mock"
    providers, // in fallback order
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