import mongoose from "mongoose";
import { PLATFORMS, DEFAULT_CONVERSATION_TITLE } from "../config/constants.js";

const conversationSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    title: {
      type: String,
      trim: true,
      maxlength: 100,
      default: DEFAULT_CONVERSATION_TITLE,
    },
    platform: { type: String, enum: PLATFORMS, default: "web" },
    lastMessageAt: { type: Date, default: Date.now },
    messageCount: { type: Number, default: 0, min: 0 },
  },
  { timestamps: true }
);

// Fast "my conversations, newest first"
conversationSchema.index({ user: 1, lastMessageAt: -1 });

const Conversation =
  mongoose.models.Conversation || mongoose.model("Conversation", conversationSchema);

export default Conversation;