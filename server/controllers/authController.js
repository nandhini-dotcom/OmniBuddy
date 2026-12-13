import crypto from "crypto";
import bcrypt from "bcryptjs";
import env from "../config/env.js";
import User from "../models/User.js";
import AppError from "../utils/AppError.js";
import asyncHandler from "../utils/asyncHandler.js";
import { setAuthCookie, clearAuthCookie } from "../utils/authCookie.js";
import { sendPasswordResetEmail } from "../services/emailService.js";

const RESET_TOKEN_MINUTES = 30;

// Used when the email does not exist, so login takes the same time either way.
const DUMMY_HASH = bcrypt.hashSync("omnibuddy-dummy-password", env.bcryptRounds);

const hashToken = (token) => crypto.createHash("sha256").update(token).digest("hex");

// POST /api/auth/register
export const register = asyncHandler(async (req, res) => {
  const { name, email, password } = req.body;

  const existing = await User.findOne({ email });
  if (existing) {
    throw new AppError("An account with this email already exists.", 409);
  }

  const passwordHash = await bcrypt.hash(password, env.bcryptRounds);
  const user = await User.create({ name, email, passwordHash });

  setAuthCookie(res, user._id);
  res.status(201).json({
    success: true,
    message: "Account created successfully.",
    user: user.toPublic(),
  });
});

// POST /api/auth/login
export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email }).select("+passwordHash");
  const passwordMatches = await bcrypt.compare(password, user ? user.passwordHash : DUMMY_HASH);

  // Same message for "no such email" and "wrong password"
  if (!user || !passwordMatches) {
    throw new AppError("Invalid email or password.", 401);
  }
  if (!user.isActive) {
    throw new AppError("This account has been disabled. Please contact support.", 403);
  }

  await User.updateOne({ _id: user._id }, { lastLoginAt: new Date() });

  setAuthCookie(res, user._id);
  res.json({ success: true, message: "Logged in successfully.", user: user.toPublic() });
});

// POST /api/auth/logout
export const logout = asyncHandler(async (req, res) => {
  clearAuthCookie(res);
  res.json({ success: true, message: "Logged out." });
});

// GET /api/auth/me  (requires login)
export const getMe = asyncHandler(async (req, res) => {
  res.json({ success: true, user: req.user.toPublic() });
});

// POST /api/auth/forgot-password
export const forgotPassword = asyncHandler(async (req, res) => {
  const { email } = req.body;
  const user = await User.findOne({ email });

  if (user && user.isActive) {
    const token = crypto.randomBytes(32).toString("hex");

    // We store only a hash of the token, never the token itself.
    user.passwordResetTokenHash = hashToken(token);
    user.passwordResetExpires = new Date(Date.now() + RESET_TOKEN_MINUTES * 60 * 1000);
    await user.save({ validateBeforeSave: false });

    const resetUrl = `${env.clientUrl}/reset-password?token=${token}`;

        // Not awaited on purpose: the reply takes the same time for every email address.
    sendPasswordResetEmail({ to: user.email, resetUrl }).catch(async (error) => {
      console.error("[auth] Could not send password reset email:", error.message);
      await User.updateOne(
        { _id: user._id },
        { $unset: { passwordResetTokenHash: 1, passwordResetExpires: 1 } }
      );
    });
  }

  // Same answer whether or not the email exists (prevents account guessing)
  res.json({
    success: true,
    message: "If an account exists for that email, a password reset link has been sent.",
  });
});

// POST /api/auth/reset-password
export const resetPassword = asyncHandler(async (req, res) => {
  const { token, password } = req.body;

  const user = await User.findOne({
    passwordResetTokenHash: hashToken(token),
    passwordResetExpires: { $gt: new Date() },
  });

  if (!user) {
    throw new AppError("This reset link is invalid or has expired.", 400);
  }

  user.passwordHash = await bcrypt.hash(password, env.bcryptRounds);
  user.passwordResetTokenHash = undefined;
  user.passwordResetExpires = undefined;
  user.passwordChangedAt = new Date(); // logs out all older sessions
  await user.save();

  clearAuthCookie(res);
  res.json({ success: true, message: "Password updated. You can now log in." });
});