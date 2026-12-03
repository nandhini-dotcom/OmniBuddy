import mongoose from "mongoose";

// A record of what admins do. It never stores private conversation content.
const adminLogSchema = new mongoose.Schema(
  {
    admin: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    action: { type: String, required: true, trim: true, maxlength: 100 },
    targetUser: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    targetType: { type: String, trim: true, maxlength: 50 },
    details: { type: String, trim: true, maxlength: 500 },
    ip: { type: String, trim: true, maxlength: 64 },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

adminLogSchema.index({ createdAt: -1 });
adminLogSchema.index({ admin: 1, createdAt: -1 });

const AdminLog = mongoose.models.AdminLog || mongoose.model("AdminLog", adminLogSchema);

export default AdminLog;