import env from "../config/env.js";
import AppError from "../utils/AppError.js";

const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);
const allowedOrigin = env.clientUrl.replace(/\/+$/, "");

// Defence against cross-site request forgery.
// Browsers ALWAYS send an Origin header when another website makes a POST, PATCH or DELETE.
// If that origin is not our own website, we refuse. Tools without an Origin (Postman, curl,
// the smoke test) are not affected, because they cannot ride on a victim's login cookie.
const originGuard = (req, res, next) => {
  if (SAFE_METHODS.has(req.method)) return next();

  const origin = req.get("origin");
  if (!origin || origin === allowedOrigin) return next();

  return next(new AppError("This request was blocked for your safety.", 403));
};

export default originGuard;