import env from "../config/env.js";
import Conversation from "../models/Conversation.js";
import Message from "../models/Message.js";
import AppError from "../utils/AppError.js";
import { DEFAULT_CONVERSATION_TITLE } from "../config/constants.js";
import { generateAiReply } from "./ai/aiService.js";
import { AiError } from "./ai/http.js";
import { getMemoriesForPrompt } from "./memoryService.js";
import { getDocumentForConversation } from "./documentService.js";

// Total characters of history sent to the AI (keeps cost under control)
const MAX_CONTEXT_CHARS = 30000;

// Only one answer per conversation at a time.
// (This works for one server process. A multi-server setup would need a shared lock.)
const busyConversations = new Set();

export const isConversationBusy = (conversationId) =>
  busyConversations.has(String(conversationId));

const withLock = async (conversationId, task) => {
  const key = String(conversationId);
  if (busyConversations.has(key)) {
    throw new AppError("OmniBuddy is still answering in this conversation. Please wait a moment.", 409);
  }
  busyConversations.add(key);
  try {
    return await task();
  } finally {
    busyConversations.delete(key);
  }
};

// "  Explain   Java in Tamil ... " -> a short single-line title
const makeTitle = (text) => {
  const clean = text.replace(/\s+/g, " ").trim();
  const characters = Array.from(clean);
  return characters.length > 50 ? `${characters.slice(0, 50).join("").trim()}...` : clean;
};

// The recent messages of THIS user's conversation, oldest first.
const loadHistory = async ({ user, conversation, excludeId }) => {
  const filter = {
    conversation: conversation._id,
    user: user._id,
    role: { $in: ["user", "assistant"] },
  };
  if (excludeId) filter._id = { $ne: excludeId };

  const rows = await Message.find(filter)
    .sort({ _id: -1 })
    .limit(env.ai.maxContextMessages)
    .lean();

  const picked = [];
  let total = 0;
  for (const row of rows) {
    total += row.content.length;
    if (picked.length > 0 && total > MAX_CONTEXT_CHARS) break;
    picked.push({ role: row.role, content: row.content });
  }
  return picked.reverse();
};

const storeUserMessage = async ({ user, conversation, content, platform, externalMessageId }) => {
  const message = await Message.create({
    conversation: conversation._id,
    user: user._id,
    role: "user",
    content,
    platform,
    ...(externalMessageId ? { externalMessageId } : {}),
  });

  const set = { lastMessageAt: message.createdAt };
  // The first message names the conversation
  if (conversation.title === DEFAULT_CONVERSATION_TITLE && conversation.messageCount === 0) {
    set.title = makeTitle(content);
  }

  await Conversation.updateOne(
    { _id: conversation._id, user: user._id },
    { $set: set, $inc: { messageCount: 1 } }
  );

  return message;
};

// Asks the AI and saves the answer. If the AI fails, the user's message stays saved.
const createReply = async ({ user, conversation, platform, replacing = null }) => {
  try {
    const history = await loadHistory({
      user,
      conversation,
      excludeId: replacing ? replacing._id : null,
    });
        const memories = await getMemoriesForPrompt(user);
    const attachedDocument = await getDocumentForConversation({ user, conversation });
    const reply = await generateAiReply({ user, history, memories, attachedDocument });
    const assistantMessage = await Message.create({
      conversation: conversation._id,
      user: user._id,
      role: "assistant",
      content: reply.content,
      platform,
      aiModel: reply.model,
      aiProvider: reply.provider,
    });

    if (replacing) {
      // Regenerate: the new answer takes the place of the old one
      await Message.deleteOne({ _id: replacing._id, user: user._id });
      await Conversation.updateOne(
        { _id: conversation._id, user: user._id },
        { $set: { lastMessageAt: assistantMessage.createdAt } }
      );
    } else {
      await Conversation.updateOne(
        { _id: conversation._id, user: user._id },
        { $set: { lastMessageAt: assistantMessage.createdAt }, $inc: { messageCount: 1 } }
      );
    }

    return { assistantMessage, aiError: null };
  } catch (error) {
    if (error instanceof AiError) {
      console.error(`[ai] ${error.logDetail || error.message}`);
      return { assistantMessage: null, aiError: error.message };
    }
    throw error;
  }
};

/**
 * Save a user's message and answer it. Used by the website now,
 * and by the Telegram, WhatsApp and Instagram connectors later.
 */
export const handleUserMessage = ({
  user,
  conversation,
  content,
  platform = "web",
  externalMessageId = null,
}) =>
  withLock(conversation._id, async () => {
    const userMessage = await storeUserMessage({
      user,
      conversation,
      content,
      platform,
      externalMessageId,
    });
    const result = await createReply({ user, conversation, platform });
    return { userMessage, ...result };
  });

// Answer again. Replaces the latest AI answer, or retries after a failure.
export const regenerateReply = ({ user, conversation, platform = "web" }) =>
  withLock(conversation._id, async () => {
    const last = await Message.findOne({ conversation: conversation._id, user: user._id }).sort({
      _id: -1,
    });

    if (!last) throw new AppError("There is nothing to answer yet.", 400);

    const replacing = last.role === "assistant" ? last : null;
    return createReply({ user, conversation, platform, replacing });
  });