import "./env.js"; // makes sure server/.env is loaded before we read it below

export const DOCUMENT_TYPES = ["pdf", "docx", "txt", "md"];

// Reads a whole number from .env. A typo or an extreme value can never break the server:
// the number is always kept between min and max.
const readNumber = (name, fallback, min, max) => {
  const raw = process.env[name];
  if (raw === undefined || raw.trim() === "") return fallback;
  const value = Number(raw);
  if (!Number.isFinite(value)) return fallback;
  return Math.min(max, Math.max(min, Math.floor(value)));
};

const MB = 1024 * 1024;

const maxFileBytes = readNumber("DOCUMENT_MAX_FILE_MB", 25, 1, 100) * MB;
const maxStoredChars = readNumber("DOCUMENT_MAX_STORED_CHARS", 1000000, 10000, 2000000);
// The AI can never read more than what we saved
const promptChars = Math.min(
  readNumber("DOCUMENT_PROMPT_CHARS", 120000, 5000, 400000),
  maxStoredChars
);

export const DOCUMENT_LIMITS = {
  maxFileBytes, // biggest upload
  maxDocuments: readNumber("DOCUMENT_MAX_COUNT", 50, 1, 500), // per user
  maxStoredChars, // text kept in the database
  promptChars, // text sent to the AI with each question
  maxPdfPages: readNumber("DOCUMENT_MAX_PDF_PAGES", 1000, 10, 3000),
  maxZipEntries: 2000,
  // A .docx unpacks to much more than its file size. This limit grows with the file limit.
  maxZipUncompressedBytes: Math.min(Math.max(maxFileBytes * 6, 50 * MB), 300 * MB),
  extractTimeoutMs: readNumber("DOCUMENT_EXTRACT_TIMEOUT_SECONDS", 90, 10, 300) * 1000,
};