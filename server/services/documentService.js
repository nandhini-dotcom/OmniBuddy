import UserDocument from "../models/UserDocument.js";
import { DOCUMENT_LIMITS } from "../config/documents.js";

// The document text that is added to the AI request for a document chat.
// Returns null for normal chats. Only the owner's document can ever be loaded.
export const getDocumentForConversation = async ({ user, conversation }) => {
  if (!conversation.document) return null;

  const document = await UserDocument.findOne({ _id: conversation.document, user: user._id })
    .select("name +text")
    .lean();
  if (!document) return null;

  return {
    name: document.name,
    text: document.text.slice(0, DOCUMENT_LIMITS.promptChars),
    truncated: document.text.length > DOCUMENT_LIMITS.promptChars,
  };
};