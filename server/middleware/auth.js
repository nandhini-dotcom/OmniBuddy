import jwt from "jsonwebtoken";
import env from "../config/env.js";
import User from "../models/User.js";
import AppError from "../utils/AppError.js";
import asyncHandler from "../utils/asyncHandler.js";

// Blocks the request unless the user has a valid login cookie.
export const protect = asyncHandler(async (req, res, next) => {
  const token = req.cookies?.[env.cookieName];
  if (!token) throw new AppError("Please log in to continue.", 401);

  let decoded;
  try {
    decoded = jwt.verify(token, env.jwtSecret, { algorithms: ["HS256"] });
  } catch {
    throw new AppError("Your session has expired. Please log in again.", 401);
  }

  const user = await User.findById(decoded.sub);
  if (!user || !user.isActive) {
    throw new AppError("Your session is no longer valid. Please log in again.", 401);
  }

  // A password change logs out every older session.
  if (
    user.passwordChangedAt &&
    Math.floor(user.passwordChangedAt.getTime() / 1000) > decoded.iat
  ) {
    throw new AppError("Your password was changed. Please log in again.", 401);
  }

  req.user = user;
  next();
});

// Role check. Use after protect: router.get("/x", protect, restrictTo("admin"), handler)
export const restrictTo =
  (...roles) =>
  (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return next(new AppError("You do not have permission to do this.", 403));
    }
    return next();
  };