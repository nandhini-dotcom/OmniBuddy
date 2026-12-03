import mongoose from "mongoose";
import { EXTERNAL_PLATFORMS } from "../config/constants.js";

// Maps one platform account (for example a Telegram user ID) to ONE internal user.
// Accounts are never merged automatically. The user must link them on purpose.
const platformIdentitySchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    platform: { type: String, enum: EXTERNAL_PLATFORMS, required: true },
    platformUserId: { type: String, required: true, trim: true, maxlength: 100 },
    displayName: { type: String, trim: true, maxlength: 100 },
    verifiedAt: { type: Date },
  },
  { timestamps: true }
);

// One platform account can belong to only one OmniBuddy user
platformIdentitySchema.index({ platform: 1, platformUserId: 1 }, { unique: true });
platformIdentitySchema.index({ user: 1 });

const PlatformIdentity =
  mongoose.models.PlatformIdentity ||
  mongoose.model("PlatformIdentity", platformIdentitySchema);

export default PlatformIdentity;