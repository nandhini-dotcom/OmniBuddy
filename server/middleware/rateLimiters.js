import rateLimit from "express-rate-limit";

const createLimiter = ({ windowMs, limit, message, keyGenerator, skipSuccessfulRequests = false }) =>
  rateLimit({
    windowMs,
    limit,
    standardHeaders: "draft-7",
    legacyHeaders: false,
    skipSuccessfulRequests,
    message: { success: false, message },
    ...(keyGenerator ? { keyGenerator } : {}),
  });

const perUser = (req) => (req.user ? String(req.user._id) : "anonymous");

// Applies to every /api request
export const apiLimiter = createLimiter({
  windowMs: 15 * 60 * 1000,
  limit: 600,
  message: "Too many requests. Please try again in a few minutes.",
});

// Register, forgot password, reset password, password change, account deletion
export const authLimiter = createLimiter({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  message: "Too many attempts. Please wait 15 minutes and try again.",
});

// Login: only FAILED attempts count, so guessing passwords is slow but normal use is never blocked
export const loginLimiter = createLimiter({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  skipSuccessfulRequests: true,
  message: "Too many failed login attempts. Please wait 15 minutes and try again.",
});

// Limits AI requests per logged-in user (protects your AI bill)
export const aiLimiter = createLimiter({
  windowMs: 60 * 1000,
  limit: 12,
  message: "You are sending messages too quickly. Please wait a minute and try again.",
  keyGenerator: perUser,
});

// Limits file uploads per logged-in user
export const uploadLimiter = createLimiter({
  windowMs: 10 * 60 * 1000,
  limit: 15,
  message: "Too many uploads. Please wait a few minutes and try again.",
  keyGenerator: perUser,
});

// Messaging platforms send webhooks from a few shared addresses
export const webhookLimiter = createLimiter({
  windowMs: 60 * 1000,
  limit: 300,
  message: "Too many webhook requests.",
});

// Admin screens (generous, but still limited per administrator)
export const adminLimiter = createLimiter({
  windowMs: 60 * 1000,
  limit: 120,
  message: "Too many admin requests. Please wait a moment.",
  keyGenerator: perUser,
});

// Help & Support messages
export const supportLimiter = createLimiter({
  windowMs: 60 * 60 * 1000,
  limit: 5,
  message: "You have sent several requests in a short time. Please try again later.",
  keyGenerator: perUser,
});