import Conversation from "../models/Conversation.js";
import Message from "../models/Message.js";
import UserDocument from "../models/UserDocument.js";
import AppError from "../utils/AppError.js";
import asyncHandler from "../utils/asyncHandler.js";
import { serializeDocument } from "../utils/serializers.js";
import { DOCUMENT_LIMITS } from "../config/documents.js";
import { LANGUAGES } from "../config/constants.js";
import { extractDocument } from "../services/documentExtractor.js";
import { handleUserMessage, isConversationBusy } from "../services/chatService.js";

// Reading files uses memory and processor time, so only a few at the same moment
const MAX_PARALLEL_UPLOADS = 3;
let activeUploads = 0;

// A safe label to show in the list. It is never used as a file path.
const cleanName = (value, fallback) => {
  const cleaned = String(value || "")
    .replace(/[\u0000-\u001F\u007F\\\/]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 120);
  return cleaned || fallback;
};

const buildStarterPrompt = (action, user) => {
  const language = LANGUAGES.find((item) => item.code === user.preferredLanguage);
  const suffix =
    user.preferredLanguage && user.preferredLanguage !== "en" && language
      ? ` Answer in ${language.label}.`
      : "";

  if (action === "summarize") {
    return `Please summarize this document. Start with a short overview, then list the key points.${suffix}`;
  }
  if (action === "concepts") {
    return `Explain the most difficult concepts in this document in simple words, with a short example for each.${suffix}`;
  }
  return null; // "chat": an empty conversation. The person types their own questions.
};

// GET /api/documents
export const listDocuments = asyncHandler(async (req, res) => {
  const documents = await UserDocument.find({ user: req.user._id })
    .sort({ createdAt: -1 })
    .limit(DOCUMENT_LIMITS.maxDocuments)
    .lean(); // the text field is not loaded (select: false)

  res.json({
    success: true,
    documents: documents.map(serializeDocument),
    limits: {
      maxDocuments: DOCUMENT_LIMITS.maxDocuments,
      maxFileBytes: DOCUMENT_LIMITS.maxFileBytes,
      promptChars: DOCUMENT_LIMITS.promptChars,
    },
  });
});

// POST /api/documents   (multipart form: file + displayName)
export const uploadDocument = asyncHandler(async (req, res) => {
  if (!req.file) throw new AppError("Choose a file to upload.", 400);

  const count = await UserDocument.countDocuments({ user: req.user._id });
  if (count >= DOCUMENT_LIMITS.maxDocuments) {
    throw new AppError(
      `You can keep up to ${DOCUMENT_LIMITS.maxDocuments} documents. Delete one first.`,
      400
    );
  }

  if (activeUploads >= MAX_PARALLEL_UPLOADS) {
    throw new AppError("The server is busy reading other files. Please try again in a moment.", 503);
  }

  activeUploads += 1;
  let extracted;
  try {
    extracted = await extractDocument({
      buffer: req.file.buffer,
      originalName: req.file.originalname,
    });
  } finally {
    activeUploads -= 1;
  }

  const document = await UserDocument.create({
    user: req.user._id,
    name: cleanName(req.body.displayName, req.file.originalname),
    extension: extracted.extension,
    sizeBytes: req.file.size,
    pageCount: extracted.pageCount ?? undefined,
    charCount: extracted.text.length,
    wasCut: extracted.wasCut,
    text: extracted.text,
  });

  res.status(201).json({ success: true, document: serializeDocument(document) });
});

// POST /api/documents/:id/chat   body: { action: "summarize" | "concepts" | "chat" }
// Creates a conversation about the document. For summarize and concepts it also asks the AI.
export const startDocumentChat = asyncHandler(async (req, res) => {
  const document = await UserDocument.findOne({ _id: req.params.id, user: req.user._id }).select(
    "name"
  );
  if (!document) throw new AppError("Document not found.", 404);

  const conversation = await Conversation.create({
    user: req.user._id,
    title: `Document: ${document.name}`.slice(0, 100),
    document: document._id,
    documentName: document.name,
  });

  const prompt = buildStarterPrompt(req.body.action, req.user);
  let result = null;
  if (prompt) {
    result = await handleUserMessage({ user: req.user, conversation, content: prompt });
  }

  res.status(201).json({
    success: true,
    conversationId: conversation._id.toString(),
    // If the AI failed, the chat still opens and offers a "Get an answer" button
    aiError: result?.aiError || null,
  });
});

// DELETE /api/documents/:id   (also deletes the chats about it)
export const deleteDocument = asyncHandler(async (req, res) => {
  const document = await UserDocument.findOne({ _id: req.params.id, user: req.user._id }).select(
    "_id"
  );
  if (!document) throw new AppError("Document not found.", 404);

  const conversations = await Conversation.find({ user: req.user._id, document: document._id })
    .select("_id")
    .lean();
  const ids = conversations.map((item) => item._id);

  if (ids.some((id) => isConversationBusy(id))) {
    throw new AppError("OmniBuddy is still answering. Please wait a moment and try again.", 409);
  }

  await Message.deleteMany({ conversation: { $in: ids }, user: req.user._id });
  await Conversation.deleteMany({ _id: { $in: ids }, user: req.user._id });
  await UserDocument.deleteOne({ _id: document._id, user: req.user._id });

  res.json({ success: true, message: "Document and its chats deleted." });
});