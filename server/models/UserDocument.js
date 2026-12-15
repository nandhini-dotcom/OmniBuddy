import mongoose from "mongoose";
import { DOCUMENT_TYPES, DOCUMENT_LIMITS } from "../config/documents.js";

// Only the extracted TEXT is stored. The uploaded file itself is never saved.
const userDocumentSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    name: { type: String, required: true, trim: true, maxlength: 120 },
    extension: { type: String, enum: DOCUMENT_TYPES, required: true },
    sizeBytes: { type: Number, required: true, min: 0 },
    pageCount: { type: Number, min: 0 },
    charCount: { type: Number, required: true, min: 0 },
    // True when the text was longer than we keep
    wasCut: { type: Boolean, default: false },
    // select: false means the text is only loaded when asked for on purpose
    text: {
      type: String,
      required: true,
      select: false,
      maxlength: DOCUMENT_LIMITS.maxStoredChars,
    },
  },
  { timestamps: true }
);

userDocumentSchema.index({ user: 1, createdAt: -1 });

const UserDocument =
  mongoose.models.UserDocument || mongoose.model("UserDocument", userDocumentSchema);

export default UserDocument;