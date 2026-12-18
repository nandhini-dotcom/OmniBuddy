import Conversation from "../models/Conversation.js";
import PlatformIdentity from "../models/PlatformIdentity.js";
import User from "../models/User.js";
import AppError from "../utils/AppError.js";
import { handleUserMessage } from "./chatService.js";

// At most this many messages per minute per user, on any platform
const RATE_LIMIT = 12;
const RATE_WINDOW_MS = 60 * 1000;
const recentMessages = new Map(); // user id -> times of recent messages

const allowMessage = (userId) => {
  const now = Date.now();
  const recent = (recentMessages.get(userId) || []).filter((time) => now - time < RATE_WINDOW_MS);
  if (recent.length >= RATE_LIMIT) {
    recentMessages.set(userId, recent);
    return false;
  }
  recent.push(now);
  recentMessages.set(userId, recent);
  return true;
};

// Finds the OmniBuddy account linked to a platform account. Never guesses or merges.
export const findLinkedUser = async ({ platform, platformUserId }) => {
  const identity = await PlatformIdentity.findOne({
    platform,
    platformUserId: String(platformUserId),
  });
  if (!identity) return null;

  const user = await User.findById(identity.user);
  return user ? { identity, user } : null;
};

// The conversation a platform user is currently in (their most recent one on that platform)
const getActiveConversation = async (user, platform) => {
  const existing = await Conversation.findOne({ user: user._id, platform }).sort({
    lastMessageAt: -1,
    _id: -1,
  });
  if (existing) return existing;
  return Conversation.create({ user: user._id, platform });
};

// "/new": start a fresh conversation (an empty one is reused instead of piling up)
export const startFreshConversation = async (user, platform) => {
  const latest = await Conversation.findOne({ user: user._id, platform }).sort({
    lastMessageAt: -1,
    _id: -1,
  });
  if (latest && latest.messageCount === 0) return latest;
  return Conversation.create({ user: user._id, platform });
};

/**
 * ONE function for every platform.
 * Input is the common message format: { platform, userId, message, messageId }.
 * Output is { status, ... } and each connector decides how to show it.
 */
export const processIncomingMessage = async ({ platform, userId, message, messageId }) => {
  const linked = await findLinkedUser({ platform, platformUserId: userId });
  if (!linked) return { status: "unlinked" };

  const { user } = linked;
  if (!user.isActive) return { status: "disabled" };
  if (!allowMessage(String(user._id))) return { status: "rate_limited" };

  const conversation = await getActiveConversation(user, platform);

  try {
    const result = await handleUserMessage({
      user,
      conversation,
      content: message,
      platform,
      externalMessageId: messageId, // a repeated delivery of the same message is rejected
    });

    if (result.aiError) return { status: "ai_error", message: result.aiError };
    return { status: "ok", reply: result.assistantMessage.content };
  } catch (error) {
    if (error?.code === 11000) return { status: "duplicate" };
    if (error instanceof AppError && error.statusCode === 409) return { status: "busy" };
    throw error;
  }
};