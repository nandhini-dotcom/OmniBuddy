import mongoose from "mongoose";
import { PLATFORMS, MESSAGE_ROLES } from "../config/constants.js";

const messageSchema = new mongoose.Schema(
  {
    conversation: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Conversation",
      required: true,
    },
    // Owner of the message. Every query also checks this, so users never see each other's data.
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    role: { type: String, enum: MESSAGE_ROLES, required: true },
    content: {
      type: String,
      required: [true, "Message content is required"],
      maxlength: 20000,
    },
    platform: { type: String, enum: PLATFORMS, default: "web" },
    // Platform message ID (WhatsApp, Telegram, Instagram). Used to ignore duplicate webhooks.
    externalMessageId: { type: String, trim: true, maxlength: 200 },
    // Which AI model and provider wrote this reply. "mock" means a simulated reply.
    aiModel: { type: String, trim: true, maxlength: 100 },
    aiProvider: { type: String, trim: true, maxlength: 32 },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

// Loading a conversation's messages in order, and paging with a cursor
messageSchema.index({ conversation: 1, _id: 1 });
// Deleting all of a user's messages
messageSchema.index({ user: 1 });
// Duplicate webhook protection: the same platform message can only be stored once
messageSchema.index(
  { platform: 1, externalMessageId: 1 },
  { unique: true, partialFilterExpression: { externalMessageId: { $type: "string" } } }
);

const Message = mongoose.models.Message || mongoose.model("Message", messageSchema);

export default Message;