import bcrypt from "bcryptjs";
import Conversation from "../models/Conversation.js";
import Memory from "../models/Memory.js";
import Message from "../models/Message.js";
import PlatformIdentity from "../models/PlatformIdentity.js";
import Reminder from "../models/Reminder.js";
import SupportRequest from "../models/SupportRequest.js";
import User from "../models/User.js";
import UserDocument from "../models/UserDocument.js";
import AppError from "../utils/AppError.js";
import asyncHandler from "../utils/asyncHandler.js";
import { escapeRegex } from "../utils/escapeRegex.js";
import { deleteUserAndData } from "../services/accountService.js";
import { logAdminAction } from "../services/auditService.js";

const serializeUser = (user) => ({
  id: user._id.toString(),
  name: user.name,
  email: user.email,
  role: user.role,
  isActive: user.isActive,
  preferredLanguage: user.preferredLanguage,
  createdAt: user.createdAt,
  lastLoginAt: user.lastLoginAt || null,
});

// Finds a normal user that an admin may change. Never yourself, never another admin.
const findManageableUser = async (req) => {
  const user = await User.findById(req.params.id);
  if (!user) throw new AppError("User not found.", 404);
  if (user._id.equals(req.user._id)) {
    throw new AppError("You cannot do this to your own account.", 403);
  }
  if (user.role === "admin") {
    throw new AppError(
      "Administrator accounts can only be changed from the server (see scripts/createAdmin.js).",
      403
    );
  }
  return user;
};

// GET /api/admin/users?search=&role=&status=&page=&limit=
export const listUsers = asyncHandler(async (req, res) => {
  const { search, role, status, page, limit } = req.query;

  const filter = {};
  if (search) {
    const pattern = { $regex: escapeRegex(search), $options: "i" };
    filter.$or = [{ name: pattern }, { email: pattern }];
  }
  if (role !== "all") filter.role = role;
  if (status === "active") filter.isActive = true;
  if (status === "disabled") filter.isActive = false;

  const [items, total] = await Promise.all([
    User.find(filter)
      .sort({ createdAt: -1, _id: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    User.countDocuments(filter),
  ]);

  res.json({
    success: true,
    users: items.map(serializeUser),
    pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
  });
});

// GET /api/admin/users/:id
// COUNTS ONLY. Never any conversation, message, document or memory content.
export const getUserDetails = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id).lean();
  if (!user) throw new AppError("User not found.", 404);

  const [conversations, messages, documents, reminders, memories, supportRequests, identities] =
    await Promise.all([
      Conversation.countDocuments({ user: user._id }),
      Message.countDocuments({ user: user._id }),
      UserDocument.countDocuments({ user: user._id }),
      Reminder.countDocuments({ user: user._id }),
      Memory.countDocuments({ user: user._id }),
      SupportRequest.countDocuments({ user: user._id }),
      PlatformIdentity.find({ user: user._id }).select("platform createdAt").lean(),
    ]);

  await logAdminAction(req, {
    action: "user.view",
    targetUser: user._id,
    targetType: "user",
    details: `Viewed account details of ${user.email}`,
  });

  res.json({
    success: true,
    user: serializeUser(user),
    usage: { conversations, messages, documents, reminders, memories, supportRequests },
    platforms: identities.map((item) => ({ platform: item.platform, connectedAt: item.createdAt })),
  });
});

// PATCH /api/admin/users/:id/status   body: { isActive }
export const setUserStatus = asyncHandler(async (req, res) => {
  const user = await findManageableUser(req);

  user.isActive = req.body.isActive;
  await user.save();

  await logAdminAction(req, {
    action: user.isActive ? "user.enable" : "user.disable",
    targetUser: user._id,
    targetType: "user",
    details: `${user.isActive ? "Enabled" : "Disabled"} the account of ${user.email}`,
  });

  res.json({ success: true, user: serializeUser(user) });
});

// POST /api/admin/users/:id/logout   (signs the person out on every device)
export const forceUserLogout = asyncHandler(async (req, res) => {
  const user = await findManageableUser(req);

  user.passwordChangedAt = new Date(); // every older login becomes invalid
  await user.save();

  await logAdminAction(req, {
    action: "user.force_logout",
    targetUser: user._id,
    targetType: "user",
    details: `Signed out ${user.email} on all devices`,
  });

  res.json({ success: true, message: "The user was signed out on all devices." });
});

// DELETE /api/admin/users/:id   body: { password }   (the ADMIN's own password)
export const deleteUser = asyncHandler(async (req, res) => {
  const user = await findManageableUser(req);

  const admin = await User.findById(req.user._id).select("+passwordHash");
  const matches = await bcrypt.compare(req.body.password, admin.passwordHash);
  // Status 400 (not 401) on purpose: 401 would sign the admin out in the browser
  if (!matches) {
    throw new AppError("Please correct the highlighted fields.", 400, {
      password: "Your password is incorrect",
    });
  }

  const email = user.email;
  await deleteUserAndData(user._id);

  await logAdminAction(req, {
    action: "user.delete",
    targetType: "user",
    details: `Deleted the account of ${email} and all of its data`,
  });

  res.json({ success: true, message: "The account and all its data were deleted." });
});