import Setting from "../models/Setting.js";

// The switches an administrator can turn on or off.
export const FEATURES = [
  { key: "registration", label: "New registrations", description: "Let new people create accounts.", default: true },
  { key: "chat", label: "AI chat replies", description: "Let the AI answer chat messages on the website and in Telegram.", default: true },
  { key: "documents", label: "Document assistant", description: "Let people upload documents and ask questions about them.", default: true },
  { key: "images", label: "Image assistant", description: "Let people upload pictures and ask questions about them.", default: true },
  { key: "translate", label: "Translation", description: "Let people translate text.", default: true },
  { key: "reminders", label: "New reminders", description: "Let people create reminders.", default: true },
  { key: "memories", label: "New saved memories", description: "Let people save new memories.", default: true },
  { key: "telegram", label: "Telegram bot", description: "Let the Telegram bot answer messages.", default: true },
];

const CACHE_MS = 15000;
let cache = null;
let cachedAt = 0;

// Returns { registration: true, chat: false, ... }. Cached for a few seconds.
export const getFeatureFlags = async () => {
  if (cache && Date.now() - cachedAt < CACHE_MS) return cache;

  let stored = {};
  try {
    const row = await Setting.findOne({ key: "features" }).lean();
    stored = row?.value || {};
  } catch {
    if (cache) return cache; // keep the last known values if the database hiccups
  }

  const flags = {};
  for (const feature of FEATURES) {
    flags[feature.key] = typeof stored[feature.key] === "boolean" ? stored[feature.key] : feature.default;
  }

  cache = flags;
  cachedAt = Date.now();
  return flags;
};

export const updateFeatureFlags = async (changes, adminId) => {
  const next = { ...(await getFeatureFlags()), ...changes };

  await Setting.findOneAndUpdate(
    { key: "features" },
    { $set: { value: next, updatedBy: adminId } },
    { upsert: true, new: true }
  );

  cache = next;
  cachedAt = Date.now();
  return next;
};