import env from "../config/env.js";
import { DOCUMENT_LIMITS } from "../config/documents.js";

// The only shapes of data sent to the browser. Internal fields never leave the server.

const providerLabel = (id) => {
  if (!id) return null;
  return env.ai.providers.find((provider) => provider.id === id)?.label || id;
};

export const serializeConversation = (conversation) => ({
  id: conversation._id.toString(),
  title: conversation.title,
  platform: conversation.platform,
  messageCount: conversation.messageCount,
  lastMessageAt: conversation.lastMessageAt,
  createdAt: conversation.createdAt,
  updatedAt: conversation.updatedAt,
  document: conversation.document
    ? { id: conversation.document.toString(), name: conversation.documentName || "Document" }
    : null,
});

export const serializeMessage = (message) => ({
  id: message._id.toString(),
  conversationId: message.conversation.toString(),
  role: message.role,
  content: message.content,
  platform: message.platform,
  isSimulated: message.aiProvider === "mock" || message.aiModel === "mock",
  providerLabel: message.role === "assistant" ? providerLabel(message.aiProvider) : null,
  createdAt: message.createdAt,
});

export const serializeReminder = (reminder) => ({
  id: reminder._id.toString(),
  title: reminder.title,
  notes: reminder.notes || "",
  remindAt: reminder.remindAt,
  timezone: reminder.timezone,
  status: reminder.status,
  notifiedAt: reminder.notifiedAt || null,
  createdAt: reminder.createdAt,
});

export const serializeMemory = (memory) => ({
  id: memory._id.toString(),
  content: memory.content,
  category: memory.category,
  source: memory.source,
  createdAt: memory.createdAt,
});

export const serializeDocument = (document) => ({
  id: document._id.toString(),
  name: document.name,
  extension: document.extension,
  sizeBytes: document.sizeBytes,
  pageCount: document.pageCount ?? null,
  charCount: document.charCount,
  wasCut: Boolean(document.wasCut),
  cutForAi: document.charCount > DOCUMENT_LIMITS.promptChars,
  createdAt: document.createdAt,
});