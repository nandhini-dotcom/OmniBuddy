export const DOCUMENT_TYPES = ["pdf", "docx", "txt", "md"];

export const DOCUMENT_LIMITS = {
  maxFileBytes: 5 * 1024 * 1024, // 5 MB per upload
  maxDocuments: 20, // per user
  maxStoredChars: 200000, // text kept in the database
  promptChars: 60000, // text sent to the AI with each question
  maxPdfPages: 300,
  maxZipEntries: 2000,
  maxZipUncompressedBytes: 50 * 1024 * 1024,
  extractTimeoutMs: 25000,
};