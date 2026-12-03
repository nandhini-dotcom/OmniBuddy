import mongoose from "mongoose";

const memorySchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    content: {
      type: String,
      required: [true, "Memory text is required"],
      trim: true,
      maxlength: 500,
    },
    category: {
      type: String,
      enum: ["preference", "personal", "work", "other"],
      default: "preference",
    },
    // Memories are only ever saved with the user's approval
    source: { type: String, enum: ["user_added", "approved_suggestion"], default: "user_added" },
  },
  { timestamps: true }
);

memorySchema.index({ user: 1, createdAt: -1 });

const Memory = mongoose.models.Memory || mongoose.model("Memory", memorySchema);

export default Memory;