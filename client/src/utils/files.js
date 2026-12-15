// Keep these in sync with server/config/documents.js
export const DOCUMENT_EXTENSIONS = ["pdf", "docx", "txt", "md"];
export const MAX_FILE_BYTES = 25 * 1024 * 1024;

export const getFileExtension = (name = "") => {
  const index = name.lastIndexOf(".");
  return index === -1 ? "" : name.slice(index + 1).toLowerCase();
};

export const formatBytes = (bytes) => {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};