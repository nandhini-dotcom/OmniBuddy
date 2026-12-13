import rateLimit from "express-rate-limit";

const createLimiter = ({ windowMs, limit, message, keyGenerator }) =>
  rateLimit({
    windowMs,
    limit,
    standardHeaders: "draft-7",
    legacyHeaders: false,
    message: { success: false, message },
    ...(keyGenerator ? { keyGenerator } : {}),
  });

// Applies to every /api request
export const apiLimiter = createLimiter({
  windowMs: 15 * 60 * 1000,
  limit: 600,
  message: "Too many requests. Please try again in a few minutes.",
});

// Stricter limit for login, register and password reset (blocks password guessing)
export const authLimiter = createLimiter({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  message: "Too many attempts. Please wait 15 minutes and try again.",
});

// Limits AI requests per logged-in user (protects your AI bill)
export const aiLimiter = createLimiter({
  windowMs: 60 * 1000,
  limit: 12,
  message: "You are sending messages too quickly. Please wait a minute and try again.",
  keyGenerator: (req) => (req.user ? String(req.user._id) : "anonymous"),
});