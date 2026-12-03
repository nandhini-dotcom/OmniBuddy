import Conversation from "../models/Conversation.js";
import Message from "../models/Message.js";
import AppError from "../utils/AppError.js";
import asyncHandler from "../utils/asyncHandler.js";
import { escapeRegex } from "../utils/escapeRegex.js";
import { serializeConversation, serializeMessage } from "../utils/serializers.js";
import { DEFAULT_CONVERSATION_TITLE } from "../config/constants.js";

// Finds a conversation ONLY if it belongs to the logged-in user.
// Someone else's conversation looks exactly like one that does not exist.
const findOwnedConversation = async (req) => {
  const conversation = await Conversation.findOne({
    _id: req.params.id,
    user: req.user._id,
  });
  if (!conversation) throw new AppError("Conversation not found.", 404);
  return conversation;
};

// "  Explain   Java in Tamil ... " -> a short single-line title
const makeTitle = (text) => {
  const clean = text.replace(/\s+/g, " ").trim();
  const characters = Array.from(clean);
  return characters.length > 50 ? `${characters.slice(0, 50).join("").trim()}...` : clean;
};

// GET /api/conversations?page=1&limit=10&search=java
export const listConversations = asyncHandler(async (req, res) => {
  const { page, limit, search } = req.query;

  const filter = { user: req.user._id };
  if (search) {
    filter.title = { $regex: escapeRegex(search), $options: "i" };
  }

  const [items, total] = await Promise.all([
    Conversation.find(filter)
      .sort({ lastMessageAt: -1, _id: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    Conversation.countDocuments(filter),
  ]);

  res.json({
    success: true,
    conversations: items.map(serializeConversation),
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  });
});

// POST /api/conversations
export const createConversation = asyncHandler(async (req, res) => {
  const data = { user: req.user._id };
  if (req.body.title) data.title = req.body.title;

  const conversation = await Conversation.create(data);

  res.status(201).json({
    success: true,
    conversation: serializeConversation(conversation),
  });
});

// GET /api/conversations/:id
export const getConversation = asyncHandler(async (req, res) => {
  const conversation = await findOwnedConversation(req);
  res.json({ success: true, conversation: serializeConversation(conversation) });
});

// PATCH /api/conversations/:id
export const renameConversation = asyncHandler(async (req, res) => {
  const conversation = await Conversation.findOneAndUpdate(
    { _id: req.params.id, user: req.user._id },
    { title: req.body.title },
    { new: true, runValidators: true }
  );
  if (!conversation) throw new AppError("Conversation not found.", 404);

  res.json({ success: true, conversation: serializeConversation(conversation) });
});

// DELETE /api/conversations/:id
export const deleteConversation = asyncHandler(async (req, res) => {
  const conversation = await Conversation.findOneAndDelete({
    _id: req.params.id,
    user: req.user._id,
  });
  if (!conversation) throw new AppError("Conversation not found.", 404);

  await Message.deleteMany({ conversation: conversation._id, user: req.user._id });

  res.json({ success: true, message: "Conversation deleted." });
});

// GET /api/conversations/:id/messages?limit=30&before=<messageId>
// Returns the newest messages first (in reading order). "before" loads older ones.
export const listMessages = asyncHandler(async (req, res) => {
  const conversation = await findOwnedConversation(req);
  const { limit, before } = req.query;

  const filter = { conversation: conversation._id, user: req.user._id };
  if (before) filter._id = { $lt: before };

  // Ask for one extra row to learn whether older messages exist
  const rows = await Message.find(filter)
    .sort({ _id: -1 })
    .limit(limit + 1)
    .lean();

  const hasMore = rows.length > limit;
  const pageRows = rows.slice(0, limit).reverse(); // oldest first, for display

  res.json({
    success: true,
    messages: pageRows.map(serializeMessage),
    hasMore,
    nextCursor: hasMore ? pageRows[0]._id.toString() : null,
  });
});

// POST /api/conversations/:id/messages
// Phase 4: this only SAVES the user's message. Phase 5 adds the AI reply.
export const addMessage = asyncHandler(async (req, res) => {
  const conversation = await findOwnedConversation(req);
  const { content } = req.body;

  const message = await Message.create({
    conversation: conversation._id,
    user: req.user._id,
    role: "user",
    content,
    platform: "web",
  });

  const update = {
    $set: { lastMessageAt: message.createdAt },
    $inc: { messageCount: 1 },
  };
  // The first message names the conversation
  if (conversation.title === DEFAULT_CONVERSATION_TITLE && conversation.messageCount === 0) {
    update.$set.title = makeTitle(content);
  }
  await Conversation.updateOne({ _id: conversation._id }, update);

  const updated = await Conversation.findById(conversation._id);

  res.status(201).json({
    success: true,
    message: serializeMessage(message),
    conversation: serializeConversation(updated),
  });
});