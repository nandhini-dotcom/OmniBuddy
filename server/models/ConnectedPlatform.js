import mongoose from "mongoose";
import { EXTERNAL_PLATFORMS } from "../config/constants.js";

// Connection status per user and platform.
// NEVER store access tokens or secrets here. They live in environment variables.
const connectedPlatformSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    platform: { type: String, enum: EXTERNAL_PLATFORMS, required: true },
    status: {
      type: String,
      enum: ["not_connected", "pending", "connected", "error"],
      default: "not_connected",
    },
    // "mock" is development mode only. It must never be shown as a real connection.
    mode: { type: String, enum: ["mock", "live"], default: "mock" },
    displayName: { type: String, trim: true, maxlength: 100 },
    connectedAt: { type: Date },
    lastError: { type: String, trim: true, maxlength: 300 },
    // One-time linking code. Only a hash is stored, and it is never sent to the browser.
    linkCodeHash: { type: String, select: false },
    linkCodeExpires: { type: Date, select: false },
  },
  { timestamps: true }
);

connectedPlatformSchema.index({ user: 1, platform: 1 }, { unique: true });
connectedPlatformSchema.index({ linkCodeHash: 1 }, { sparse: true });

const ConnectedPlatform =
  mongoose.models.ConnectedPlatform ||
  mongoose.model("ConnectedPlatform", connectedPlatformSchema);

export default ConnectedPlatform;