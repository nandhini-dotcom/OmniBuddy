import mongoose from "mongoose";
import env from "../config/env.js";
import Conversation from "../models/Conversation.js";
import Memory from "../models/Memory.js";
import Message from "../models/Message.js";
import Reminder from "../models/Reminder.js";
import SupportRequest from "../models/SupportRequest.js";
import User from "../models/User.js";
import UserDocument from "../models/UserDocument.js";

// Statistics only. Nothing here ever returns message text, titles or file names.

const CACHE_MS = 60 * 1000;
const cache = new Map();

const cached = async (key, build) => {
  const hit = cache.get(key);
  if (hit && hit.expires > Date.now()) return hit.value;
  const value = await build();
  cache.set(key, { value, expires: Date.now() + CACHE_MS });
  return value;
};

const daysAgo = (days) => new Date(Date.now() - days * 24 * 60 * 60 * 1000);

// An ObjectId contains the time it was made, so "newer than X" can use the fast _id index
const objectIdFromDate = (date) =>
  new mongoose.Types.ObjectId(Math.floor(date.getTime() / 1000).toString(16) + "0000000000000000");

// ["2026-12-05", ..., "2026-12-18"] (UTC days, oldest first)
const lastDays = (count) => {
  const start = new Date();
  start.setUTCHours(0, 0, 0, 0);
  const days = [];
  for (let i = count - 1; i >= 0; i -= 1) {
    const day = new Date(start);
    day.setUTCDate(day.getUTCDate() - i);
    days.push(day.toISOString().slice(0, 10));
  }
  return days;
};

const providerLabel = (id) => {
  if (!id || id === "unknown") return "Not recorded";
  return env.ai.providers.find((provider) => provider.id === id)?.label || id;
};

export const getOverviewStats = () =>
  cached("overview", async () => {
    const [users, newUsers7d, activeUsers7d, conversations, messages, openReports] =
      await Promise.all([
        User.countDocuments(),
        User.countDocuments({ createdAt: { $gte: daysAgo(7) } }),
        User.countDocuments({ lastLoginAt: { $gte: daysAgo(7) } }),
        Conversation.estimatedDocumentCount(),
        Message.estimatedDocumentCount(),
        SupportRequest.countDocuments({ status: { $in: ["open", "in_progress"] } }),
      ]);

    return { users, newUsers7d, activeUsers7d, conversations, messages, openReports };
  });

export const getUsageStats = () =>
  cached("usage", async () => {
    const days = lastDays(14);
    const start = new Date(`${days[0]}T00:00:00.000Z`);
    const since30 = daysAgo(30);
    const dayFormat = { $dateToString: { format: "%Y-%m-%d", date: "$createdAt", timezone: "UTC" } };

    const [
      messageRows,
      userRows,
      providerRows,
      conversationRows,
      messagePlatformRows,
      documents,
      remindersPending,
      remindersDone,
      memories,
      supportRequests,
    ] = await Promise.all([
      Message.aggregate([
        { $match: { _id: { $gte: objectIdFromDate(start) } } },
        { $group: { _id: { day: dayFormat, role: "$role" }, count: { $sum: 1 } } },
      ]),
      User.aggregate([
        { $match: { createdAt: { $gte: start } } },
        { $group: { _id: dayFormat, count: { $sum: 1 } } },
      ]),
      Message.aggregate([
        { $match: { role: "assistant", _id: { $gte: objectIdFromDate(since30) } } },
        { $group: { _id: { $ifNull: ["$aiProvider", "unknown"] }, count: { $sum: 1 } } },
        { $sort: { count: -1 } },
      ]),
      Conversation.aggregate([{ $group: { _id: "$platform", count: { $sum: 1 } } }]),
      Message.aggregate([
        { $match: { _id: { $gte: objectIdFromDate(since30) } } },
        { $group: { _id: "$platform", count: { $sum: 1 } } },
      ]),
      UserDocument.estimatedDocumentCount(),
      Reminder.countDocuments({ status: "pending" }),
      Reminder.countDocuments({ status: "done" }),
      Memory.estimatedDocumentCount(),
      SupportRequest.estimatedDocumentCount(),
    ]);

    const messagesPerDay = days.map((date) => ({
      date,
      userMessages: messageRows.find((row) => row._id.day === date && row._id.role === "user")?.count || 0,
      aiReplies: messageRows.find((row) => row._id.day === date && row._id.role === "assistant")?.count || 0,
    }));

    const newUsersPerDay = days.map((date) => ({
      date,
      count: userRows.find((row) => row._id === date)?.count || 0,
    }));

    return {
      messagesPerDay,
      newUsersPerDay,
      repliesByProvider: providerRows.map((row) => ({
        id: row._id,
        label: providerLabel(row._id),
        count: row.count,
      })),
      conversationsByPlatform: conversationRows.map((row) => ({ platform: row._id, count: row.count })),
      messagesByPlatform30d: messagePlatformRows.map((row) => ({ platform: row._id, count: row.count })),
      content: { documents, remindersPending, remindersDone, memories, supportRequests },
      generatedAt: new Date().toISOString(),
    };
  });