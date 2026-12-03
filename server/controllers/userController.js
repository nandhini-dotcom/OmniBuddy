import bcrypt from "bcryptjs";
import env from "../config/env.js";
import User from "../models/User.js";
import AppError from "../utils/AppError.js";
import asyncHandler from "../utils/asyncHandler.js";
import { setAuthCookie, clearAuthCookie } from "../utils/authCookie.js";
import { deleteUserAndData } from "../services/accountService.js";

// GET /api/users/me
export const getProfile = asyncHandler(async (req, res) => {
  res.json({ success: true, user: req.user.toPublic() });
});

// PATCH /api/users/me
// The validator only lets name, preferredLanguage, timezone and memoryEnabled through.
// Nobody can change their own role or email here.
export const updateProfile = asyncHandler(async (req, res) => {
  Object.assign(req.user, req.body);
  await req.user.save();

  res.json({
    success: true,
    message: "Profile updated.",
    user: req.user.toPublic(),
  });
});

// POST /api/users/me/password
export const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;

  const user = await User.findById(req.user._id).select("+passwordHash");
  const matches = await bcrypt.compare(currentPassword, user.passwordHash);

  // Status 400 (not 401) on purpose: 401 would log the person out in the browser.
  if (!matches) {
    throw new AppError("Please correct the highlighted fields.", 400, {
      currentPassword: "Current password is incorrect",
    });
  }
  if (currentPassword === newPassword) {
    throw new AppError("Please correct the highlighted fields.", 400, {
      newPassword: "New password must be different from the current password",
    });
  }

  user.passwordHash = await bcrypt.hash(newPassword, env.bcryptRounds);
  user.passwordChangedAt = new Date(); // logs out every older session
  await user.save();

  // Keep THIS device logged in with a fresh cookie
  setAuthCookie(res, user._id);

  res.json({
    success: true,
    message: "Password updated. Your other devices have been logged out.",
  });
});

// DELETE /api/users/me   body: { password }
export const deleteAccount = asyncHandler(async (req, res) => {
  const { password } = req.body;

  const user = await User.findById(req.user._id).select("+passwordHash");
  const matches = await bcrypt.compare(password, user.passwordHash);

  if (!matches) {
    throw new AppError("Please correct the highlighted fields.", 400, {
      password: "Password is incorrect",
    });
  }

  await deleteUserAndData(user._id);
  clearAuthCookie(res);

  res.json({ success: true, message: "Your account and data have been deleted." });
});