import SupportRequest from "../models/SupportRequest.js";
import AppError from "../utils/AppError.js";
import asyncHandler from "../utils/asyncHandler.js";

const MAX_ACTIVE_REQUESTS = 10;

const serialize = (request) => ({
  id: request._id.toString(),
  category: request.category,
  subject: request.subject,
  message: request.message,
  status: request.status,
  reply: request.adminNote || "",
  createdAt: request.createdAt,
  updatedAt: request.updatedAt,
});

// GET /api/support   (only the person's OWN requests)
export const listMyRequests = asyncHandler(async (req, res) => {
  const items = await SupportRequest.find({ user: req.user._id })
    .sort({ createdAt: -1 })
    .limit(30)
    .lean();

  res.json({ success: true, requests: items.map(serialize) });
});

// POST /api/support
export const createRequest = asyncHandler(async (req, res) => {
  const active = await SupportRequest.countDocuments({
    user: req.user._id,
    status: { $in: ["open", "in_progress"] },
  });
  if (active >= MAX_ACTIVE_REQUESTS) {
    throw new AppError(
      "You already have several open requests. Please wait for a reply before sending more.",
      400
    );
  }

  const request = await SupportRequest.create({ ...req.body, user: req.user._id });
  res.status(201).json({ success: true, request: serialize(request) });
});