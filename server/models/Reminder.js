import mongoose from "mongoose";

const reminderSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    title: {
      type: String,
      required: [true, "Reminder title is required"],
      trim: true,
      maxlength: 120,
    },
    notes: { type: String, trim: true, maxlength: 1000 },
    // Stored in UTC. The timezone below is the one the user chose, used for display.
    remindAt: { type: Date, required: [true, "Reminder time is required"] },
    timezone: { type: String, default: "UTC", trim: true, maxlength: 64 },
    status: { type: String, enum: ["pending", "done", "cancelled"], default: "pending" },
    // Delivery channel. Only in-app for now. The list can grow later (telegram, whatsapp...).
    channel: { type: String, enum: ["in_app"], default: "in_app" },
    notifiedAt: { type: Date },
  },
  { timestamps: true }
);

reminderSchema.index({ user: 1, remindAt: 1 });
// For a future scheduler that looks for due reminders
reminderSchema.index({ status: 1, remindAt: 1 });

const Reminder = mongoose.models.Reminder || mongoose.model("Reminder", reminderSchema);

export default Reminder;