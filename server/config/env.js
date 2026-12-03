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

const nodeEnv = process.env.NODE_ENV || "development";

const jwtSecret = required("JWT_SECRET");
if (jwtSecret.length < 32 || jwtSecret.startsWith("PASTE_")) {
  configError(
    "JWT_SECRET is not set to a real secret. Generate one with:\n" +
      "  node -e \"console.log(require('crypto').randomBytes(48).toString('hex'))\"\n" +
      "and paste it into server/.env"
  );
}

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
};

export default env;