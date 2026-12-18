import SupportRequest from "../models/SupportRequest.js";
import AppError from "../utils/AppError.js";
import asyncHandler from "../utils/asyncHandler.js";
import { logAdminAction } from "../services/auditService.js";

const serializeReport = (report) => ({
  id: report._id.toString(),
  category: report.category,
  subject: report.subject,
  message: report.message,
  status: report.status,
  adminNote: report.adminNote || "",
  handledAt: report.handledAt || null,
  createdAt: report.createdAt,
  user: report.user ? { name: report.user.name, email: report.user.email } : null,
});

// GET /api/admin/reports?status=active&category=all&page=1
// These are messages that people CHOSE to send to the administrators.
export const listReports = asyncHandler(async (req, res) => {
  const { status, category, page, limit } = req.query;

  const filter = {};
  if (status === "active") filter.status = { $in: ["open", "in_progress"] };
  else if (status !== "all") filter.status = status;
  if (category !== "all") filter.category = category;

  const [items, total] = await Promise.all([
    SupportRequest.find(filter)
      .sort({ createdAt: -1, _id: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate("user", "name email")
      .lean(),
    SupportRequest.countDocuments(filter),
  ]);

  res.json({
    success: true,
    reports: items.map(serializeReport),
    pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
  });
});

// PATCH /api/admin/reports/:id   body: { status?, adminNote? }
export const updateReport = asyncHandler(async (req, res) => {
  const report = await SupportRequest.findById(req.params.id).populate("user", "name email");
  if (!report) throw new AppError("Report not found.", 404);

  if (req.body.status !== undefined) report.status = req.body.status;
  if (req.body.adminNote !== undefined) report.adminNote = req.body.adminNote;
  report.handledBy = req.user._id;
  report.handledAt = new Date();
  await report.save();

  await logAdminAction(req, {
    action: "report.update",
    targetType: "report",
    details: `Report "${report.subject.slice(0, 60)}": status ${report.status}${
      req.body.adminNote !== undefined ? ", note updated" : ""
    }`,
  });

  res.json({ success: true, report: serializeReport(report) });
});