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
import platformRoutes from "./routes/platformRoutes.js";
import webhookRoutes from "./routes/webhookRoutes.js";
import imageRoutes from "./routes/imageRoutes.js";
import adminRoutes from "./routes/adminRoutes.js";
import supportRoutes from "./routes/supportRoutes.js";
import featureGate from "./middleware/featureGate.js";
import { apiLimiter } from "./middleware/rateLimiters.js";
import notFound from "./middleware/notFound.js";
import errorHandler from "./middleware/errorHandler.js";

const app = express();

// Behind a hosting proxy, this lets rate limiting see the real visitor IP.
if (env.isProduction) app.set("trust proxy", 1);

// Security headers
app.use(helmet());

// Only our own frontend may call this API from a browser
app.use(
  cors({
    origin: env.clientUrl,
    credentials: true,
  })
);

// Read JSON, form bodies and cookies
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
// Webhooks from messaging platforms. They have their own security check and rate limit,
// so they sit BEFORE the general API limiter.
app.use("/api/webhooks", webhookRoutes);
// Rate limit every API request
app.use("/api", apiLimiter);

// Turns features off when an administrator has switched them off
app.use("/api", featureGate);

// Routes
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
app.use("/api/admin", adminRoutes);
app.use("/api/support", supportRoutes);
app.use("/api/platforms", platformRoutes);

// Must come AFTER all routes
app.use(notFound);
app.use(errorHandler);

export default app;