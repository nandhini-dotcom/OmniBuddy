import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import env from "./config/env.js";
import healthRoutes from "./routes/healthRoutes.js";
import authRoutes from "./routes/authRoutes.js";
import userRoutes from "./routes/userRoutes.js";
import conversationRoutes from "./routes/conversationRoutes.js";
import translateRoutes from "./routes/translateRoutes.js";
import reminderRoutes from "./routes/reminderRoutes.js";
import memoryRoutes from "./routes/memoryRoutes.js";
import aiRoutes from "./routes/aiRoutes.js";
import documentRoutes from "./routes/documentRoutes.js";
import imageRoutes from "./routes/imageRoutes.js";
import adminRoutes from "./routes/adminRoutes.js";
import supportRoutes from "./routes/supportRoutes.js";
import platformRoutes from "./routes/platformRoutes.js";
import webhookRoutes from "./routes/webhookRoutes.js";
import { apiLimiter } from "./middleware/rateLimiters.js";
import originGuard from "./middleware/originGuard.js";
import featureGate from "./middleware/featureGate.js";
import notFound from "./middleware/notFound.js";
import errorHandler from "./middleware/errorHandler.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const clientDist = path.resolve(__dirname, "../client/dist");
const allowedOrigin = env.clientUrl.replace(/\/+$/, "");

const app = express();

// Behind a hosting proxy, this lets rate limiting see the real visitor IP
// and lets "secure" cookies work.
if (env.isProduction) app.set("trust proxy", 1);
app.disable("x-powered-by");

// Security headers. The extra img-src entries let picture previews work.
app.use(
  helmet({
    contentSecurityPolicy: {
      useDefaults: true,
      directives: { "img-src": ["'self'", "data:", "blob:"] },
    },
  })
);

// Only our own website may call this API from a browser
app.use(cors({ origin: allowedOrigin, credentials: true }));

// Read JSON, form bodies and cookies
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// Webhooks from messaging platforms have their own security check and rate limit,
// so they sit BEFORE the general API protections.
app.use("/api/webhooks", webhookRoutes);

// General API protections, in this order
app.use("/api", apiLimiter);
app.use("/api", originGuard);
app.use("/api", featureGate);

// API routes
app.use("/api/health", healthRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/conversations", conversationRoutes);
app.use("/api/translate", translateRoutes);
app.use("/api/reminders", reminderRoutes);
app.use("/api/memories", memoryRoutes);
app.use("/api/ai", aiRoutes);
app.use("/api/documents", documentRoutes);
app.use("/api/images", imageRoutes);
app.use("/api/platforms", platformRoutes);
app.use("/api/support", supportRoutes);
app.use("/api/admin", adminRoutes);

// In production this server also serves the built website (client/dist)
if (env.isProduction && fs.existsSync(path.join(clientDist, "index.html"))) {
  app.use(
    express.static(clientDist, {
      index: false,
      setHeaders: (res, filePath) => {
        // Files in /assets have a fingerprint in their name, so they can be cached for a year
        if (filePath.includes(`${path.sep}assets${path.sep}`)) {
          res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
        } else {
          res.setHeader("Cache-Control", "no-cache");
        }
      },
    })
  );

  // Every other page address belongs to the React app
  app.get(/^\/(?!api(\/|$)).*/, (req, res) => {
    res.setHeader("Cache-Control", "no-cache");
    res.sendFile(path.join(clientDist, "index.html"));
  });
}

// Must come AFTER all routes
app.use(notFound);
app.use(errorHandler);

export default app;