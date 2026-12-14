import Memory from "../models/Memory.js";
import AppError from "../utils/AppError.js";
import asyncHandler from "../utils/asyncHandler.js";
import { serializeMemory } from "../utils/serializers.js";

const MAX_MEMORIES = 100;

// GET /api/memories
// Viewing is always allowed, even when memory is turned off.
export const listMemories = asyncHandler(async (req, res) => {
  const rows = await Memory.find({ user: req.user._id })
    .sort({ createdAt: -1 })
    .limit(MAX_MEMORIES)
    .lean();

  res.json({ success: true, memories: rows.map(serializeMemory) });
});

// POST /api/memories   body: { content, category }
export const createMemory = asyncHandler(async (req, res) => {
  if (!req.user.memoryEnabled) {
    throw new AppError(
      "Personal memory is turned off. Turn it on in Settings to save memories.",
      403
    );
  }

  const count = await Memory.countDocuments({ user: req.user._id });
  if (count >= MAX_MEMORIES) {
    throw new AppError(
      `You can save up to ${MAX_MEMORIES} memories. Delete some to add new ones.`,
      400
    );
  }

  const memory = await Memory.create({
    user: req.user._id,
    content: req.body.content,
    category: req.body.category,
    source: "user_added",
  });

  res.status(201).json({ success: true, memory: serializeMemory(memory) });
});

// DELETE /api/memories/:id
export const deleteMemory = asyncHandler(async (req, res) => {
  const memory = await Memory.findOneAndDelete({ _id: req.params.id, user: req.user._id });
  if (!memory) throw new AppError("Memory not found.", 404);

  res.json({ success: true, message: "Memory deleted." });
});

// DELETE /api/memories   (deletes all of this user's memories)
export const deleteAllMemories = asyncHandler(async (req, res) => {
  const result = await Memory.deleteMany({ user: req.user._id });

  res.json({ success: true, deleted: result.deletedCount, message: "All memories deleted." });
});