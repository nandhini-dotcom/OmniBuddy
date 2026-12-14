import Reminder from "../models/Reminder.js";
import AppError from "../utils/AppError.js";
import asyncHandler from "../utils/asyncHandler.js";
import { serializeReminder } from "../utils/serializers.js";

const MAX_PENDING_REMINDERS = 200;

// GET /api/reminders?status=pending&page=1&limit=10
export const listReminders = asyncHandler(async (req, res) => {
  const { status, page, limit } = req.query;

  const filter = { user: req.user._id };
  if (status !== "all") filter.status = status;

  // Upcoming: soonest first. Completed and all: newest first.
  const direction = status === "pending" ? 1 : -1;

  const [items, total, pendingCount, doneCount] = await Promise.all([
    Reminder.find(filter)
      .sort({ remindAt: direction, _id: direction })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    Reminder.countDocuments(filter),
    Reminder.countDocuments({ user: req.user._id, status: "pending" }),
    Reminder.countDocuments({ user: req.user._id, status: "done" }),
  ]);

  res.json({
    success: true,
    reminders: items.map(serializeReminder),
    pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
    counts: { pending: pendingCount, done: doneCount },
  });
});

// POST /api/reminders
export const createReminder = asyncHandler(async (req, res) => {
  const pendingCount = await Reminder.countDocuments({ user: req.user._id, status: "pending" });
  if (pendingCount >= MAX_PENDING_REMINDERS) {
    throw new AppError(
      `You can have up to ${MAX_PENDING_REMINDERS} upcoming reminders. Complete or delete some first.`,
      400
    );
  }

  const { title, notes, remindAt, timezone } = req.body;

  const reminder = await Reminder.create({
    user: req.user._id,
    title,
    notes,
    remindAt,
    timezone: timezone || req.user.timezone || "UTC",
  });

  res.status(201).json({ success: true, reminder: serializeReminder(reminder) });
});

// PATCH /api/reminders/:id
export const updateReminder = asyncHandler(async (req, res) => {
  const changes = { ...req.body };

  // Moving a reminder to a new time makes it upcoming again
  if (changes.remindAt && !changes.status) changes.status = "pending";

  const update = { $set: changes };
  // A new time means it should notify again
  if (changes.remindAt) update.$unset = { notifiedAt: 1 };

  const reminder = await Reminder.findOneAndUpdate(
    { _id: req.params.id, user: req.user._id },
    update,
    { new: true, runValidators: true }
  );
  if (!reminder) throw new AppError("Reminder not found.", 404);

  res.json({ success: true, reminder: serializeReminder(reminder) });
});

// DELETE /api/reminders/:id
export const deleteReminder = asyncHandler(async (req, res) => {
  const reminder = await Reminder.findOneAndDelete({ _id: req.params.id, user: req.user._id });
  if (!reminder) throw new AppError("Reminder not found.", 404);

  res.json({ success: true, message: "Reminder deleted." });
});

// GET /api/reminders/due
// Reminders whose time has come and that were not shown yet.
export const listDueReminders = asyncHandler(async (req, res) => {
  const rows = await Reminder.find({
    user: req.user._id,
    status: "pending",
    remindAt: { $lte: new Date() },
    notifiedAt: null, // matches "not set yet"
  })
    .sort({ remindAt: 1 })
    .limit(20)
    .lean();

  res.json({ success: true, reminders: rows.map(serializeReminder) });
});

// POST /api/reminders/ack   body: { ids: [...] }
// Called when the person dismisses an in-app alert.
export const acknowledgeReminders = asyncHandler(async (req, res) => {
  await Reminder.updateMany(
    { _id: { $in: req.body.ids }, user: req.user._id },
    { $set: { notifiedAt: new Date() } }
  );

  res.json({ success: true });
});