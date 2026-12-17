import "./env.js"; // makes sure server/.env is loaded before we read it below

export const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"];

const MB = 1024 * 1024;

// A typo or an extreme value in .env can never break the server:
// the number is always kept between min and max.
const readNumber = (name, fallback, min, max) => {
  const raw = process.env[name];
  if (raw === undefined || raw.trim() === "") return fallback;
  const value = Number(raw);
  if (!Number.isFinite(value)) return fallback;
  return Math.min(max, Math.max(min, Math.floor(value)));
};

export const IMAGE_LIMITS = {
  // The browser already shrinks pictures to well under 2 MB. This is the hard limit.
  maxFileBytes: readNumber("IMAGE_MAX_FILE_MB", 10, 1, 20) * MB,
  maxQuestionChars: 2000,
  maxHistoryTurns: 10,
};