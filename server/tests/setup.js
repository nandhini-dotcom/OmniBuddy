// Every test file imports this FIRST. The values are fake, so tests can never reach
// your real database, your AI keys, your email account or your Telegram bot.
process.env.NODE_ENV = "test";
process.env.JWT_SECRET = "test-secret-".padEnd(64, "x");
process.env.MONGODB_URI = "mongodb://127.0.0.1:27017/omnibuddy_unit_tests";
process.env.AI_PROVIDERS = "";
process.env.AI_PROVIDER = "mock";
process.env.TELEGRAM_BOT_TOKEN = "";
process.env.SMTP_HOST = "";
process.env.SMTP_USER = "";
process.env.SMTP_PASS = "";