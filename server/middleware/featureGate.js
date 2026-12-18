import AppError from "../utils/AppError.js";
import { getFeatureFlags } from "../services/settingsService.js";

// Which feature a request belongs to. Only requests that CREATE something or ask the AI
// are checked, so people can always still view and delete their own data.
const OBJECT_ID = "[a-f\\d]{24}";
const RULES = [
  { method: "POST", pattern: /^\/auth\/register\/?$/, feature: "registration", message: "New registrations are closed at the moment." },
  { method: "POST", pattern: new RegExp(`^/conversations/${OBJECT_ID}/(messages|regenerate)/?$`, "i"), feature: "chat" },
  { method: "POST", pattern: /^\/documents\/?$/, feature: "documents" },
  { method: "POST", pattern: new RegExp(`^/documents/${OBJECT_ID}/chat/?$`, "i"), feature: "documents" },
  { method: "POST", pattern: /^\/images\/analyze\/?$/, feature: "images" },
  { method: "POST", pattern: /^\/translate\/?$/, feature: "translate" },
  { method: "POST", pattern: /^\/reminders\/?$/, feature: "reminders" },
  { method: "POST", pattern: /^\/memories\/?$/, feature: "memories" },
];

// Mounted once on /api. req.path is the part after /api.
const featureGate = async (req, res, next) => {
  try {
    const rule = RULES.find((item) => item.method === req.method && item.pattern.test(req.path));
    if (!rule) return next();

    const flags = await getFeatureFlags();
    if (flags[rule.feature] !== false) return next();

    return next(
      new AppError(rule.message || "This feature is turned off for now. Please try again later.", 503)
    );
  } catch (error) {
    return next(error);
  }
};

export default featureGate;