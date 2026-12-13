import Conversation from "../models/Conversation.js";
import Message from "../models/Message.js";
import AppError from "../utils/AppError.js";
import asyncHandler from "../utils/asyncHandler.js";
import { escapeRegex } from "../utils/escapeRegex.js";
import { serializeConversation, serializeMessage } from "../utils/serializers.js";
import {
  handleUserMessage,
  regenerateReply,
  isConversationBusy,
} from "../services/chatService.js";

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
  if (isConversationBusy(req.params.id)) {
    throw new AppError("OmniBuddy is still answering. Please wait a moment and try again.", 409);
  }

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

const sendReplyResult = async (res, conversationId, result, statusCode) => {
  const updated = await Conversation.findById(conversationId);

  res.status(statusCode).json({
    success: true,
    userMessage: result.userMessage ? serializeMessage(result.userMessage) : null,
    assistantMessage: result.assistantMessage ? serializeMessage(result.assistantMessage) : null,
    // If the AI failed, the message is still saved and this explains what happened.
    aiError: result.aiError || null,
    conversation: serializeConversation(updated),
  });
};

// POST /api/conversations/:id/messages
// Saves the user's message, asks the AI, saves the answer.
export const addMessage = asyncHandler(async (req, res) => {
  const conversation = await findOwnedConversation(req);

  const result = await handleUserMessage({
    user: req.user,
    conversation,
    content: req.body.content,
  });

  await sendReplyResult(res, conversation._id, result, 201);
});

// POST /api/conversations/:id/regenerate
export const regenerate = asyncHandler(async (req, res) => {
  const conversation = await findOwnedConversation(req);

  const result = await regenerateReply({ user: req.user, conversation });

  await sendReplyResult(res, conversation._id, result, 200);
});