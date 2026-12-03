import mongoose from "mongoose";
import { EXTERNAL_PLATFORMS } from "../config/constants.js";

// Remembers webhook events we already received, so a repeated delivery is ignored.
const webhookEventSchema = new mongoose.Schema({
  platform: { type: String, enum: EXTERNAL_PLATFORMS, required: true },
  eventId: { type: String, required: true, trim: true, maxlength: 200 },
  status: { type: String, enum: ["received", "processed", "failed"], default: "received" },
  // Old records delete themselves after 30 days (a TTL index)
  receivedAt: { type: Date, default: Date.now, expires: 60 * 60 * 24 * 30 },
});

webhookEventSchema.index({ platform: 1, eventId: 1 }, { unique: true });

const WebhookEvent =
  mongoose.models.WebhookEvent || mongoose.model("WebhookEvent", webhookEventSchema);

export default WebhookEvent;