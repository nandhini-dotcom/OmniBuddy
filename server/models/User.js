import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Name is required"],
      trim: true,
      minlength: 2,
      maxlength: 60,
    },
    email: {
      type: String,
      required: [true, "Email is required"],
      unique: true, // also creates the database index
      lowercase: true,
      trim: true,
      maxlength: 254,
    },
    // select: false means this field is NEVER returned unless asked for explicitly
    passwordHash: { type: String, required: true, select: false },
    role: { type: String, enum: ["user", "admin"], default: "user" },
    isActive: { type: Boolean, default: true },
    preferredLanguage: { type: String, default: "en", trim: true, maxlength: 10 },
    timezone: { type: String, default: "UTC", trim: true, maxlength: 64 },
    memoryEnabled: { type: Boolean, default: true },
    // "auto" = fallback order. Otherwise the id of one provider, for example "claude".
    aiProvider: { type: String, default: "auto", trim: true, maxlength: 32 },
    lastLoginAt: { type: Date },
    passwordChangedAt: { type: Date },
    passwordResetTokenHash: { type: String, select: false },
    passwordResetExpires: { type: Date, select: false },
  },
  { timestamps: true }
);

userSchema.index({ passwordResetTokenHash: 1 }, { sparse: true });

// The only user data that is ever sent to the browser.
userSchema.methods.toPublic = function toPublic() {
  return {
    id: this._id.toString(),
    name: this.name,
    email: this.email,
    role: this.role,
    preferredLanguage: this.preferredLanguage,
    timezone: this.timezone,
    memoryEnabled: this.memoryEnabled,
    aiProvider: this.aiProvider || "auto",
    createdAt: this.createdAt,
  };
};

const User = mongoose.models.User || mongoose.model("User", userSchema);

export default User;