import AdminLog from "../models/AdminLog.js";

// Writes one line to the admin audit log. It never stores message or document content.
export const logAdminAction = async (req, { action, targetUser, targetType, details }) => {
  try {
    await AdminLog.create({
      admin: req.user._id,
      action,
      targetUser,
      targetType,
      details: details ? String(details).slice(0, 500) : undefined,
      ip: req.ip,
    });
  } catch (error) {
    console.error(`[admin] Could not write the audit log: ${error.message}`);
  }
};

export const listAdminActions = async ({ limit = 10, adminId = null } = {}) => {
  const rows = await AdminLog.find(adminId ? { admin: adminId } : {})
    .sort({ createdAt: -1 })
    .limit(limit)
    .populate("admin", "name")
    .lean();

  return rows.map((row) => ({
    id: row._id.toString(),
    action: row.action,
    admin: row.admin?.name || "Deleted admin",
    details: row.details || "",
    ip: row.ip || "",
    createdAt: row.createdAt,
  }));
};