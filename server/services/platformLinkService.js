import crypto from "crypto";
import ConnectedPlatform from "../models/ConnectedPlatform.js";
import PlatformIdentity from "../models/PlatformIdentity.js";
import User from "../models/User.js";
import AppError from "../utils/AppError.js";

// No 0/O or 1/I, so a code is easy to read and type
const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const CODE_LENGTH = 8;
const CODE_MINUTES = 10;

const hashCode = (code) => crypto.createHash("sha256").update(code).digest("hex");

export const normalizeCode = (value) =>
  String(value || "")
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "");

const generateCode = () => {
  let code = "";
  for (let i = 0; i < CODE_LENGTH; i += 1) code += ALPHABET[crypto.randomInt(ALPHABET.length)];
  return code;
};

// Called from the website (the person is logged in)
export const createLinkCode = async ({ user, platform }) => {
  const existing = await PlatformIdentity.findOne({ user: user._id, platform });
  if (existing) {
    throw new AppError("This platform is already connected. Disconnect it first.", 409);
  }

  const code = generateCode();
  const expiresAt = new Date(Date.now() + CODE_MINUTES * 60 * 1000);

  await ConnectedPlatform.findOneAndUpdate(
    { user: user._id, platform },
    {
      $set: {
        status: "pending",
        mode: "live",
        linkCodeHash: hashCode(code),
        linkCodeExpires: expiresAt,
      },
      $unset: { lastError: 1 },
    },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );

  return { code, expiresAt };
};

// Called from the platform (the person sends the code to the bot)
// Returns { ok: true, user } or { ok: false, reason: "invalid" | "taken" | "already" }
export const redeemLinkCode = async ({ platform, platformUserId, displayName, code }) => {
  const normalized = normalizeCode(code);
  if (normalized.length !== CODE_LENGTH) return { ok: false, reason: "invalid" };

  const pending = await ConnectedPlatform.findOne({
    platform,
    linkCodeHash: hashCode(normalized),
    linkCodeExpires: { $gt: new Date() },
  });
  if (!pending) return { ok: false, reason: "invalid" };

  // This platform account may belong to only ONE OmniBuddy account
  const taken = await PlatformIdentity.findOne({ platform, platformUserId });
  if (taken) return { ok: false, reason: "taken" };

  // And an OmniBuddy account has only one account per platform
  const already = await PlatformIdentity.findOne({ user: pending.user, platform });
  if (already) return { ok: false, reason: "already" };

  try {
    await PlatformIdentity.create({
      user: pending.user,
      platform,
      platformUserId,
      displayName,
      verifiedAt: new Date(),
    });
  } catch (error) {
    if (error?.code === 11000) return { ok: false, reason: "taken" };
    throw error;
  }

  // The code can be used only once
  await ConnectedPlatform.updateOne(
    { _id: pending._id },
    {
      $set: { status: "connected", mode: "live", displayName, connectedAt: new Date() },
      $unset: { linkCodeHash: 1, linkCodeExpires: 1, lastError: 1 },
    }
  );

  const user = await User.findById(pending.user);
  return { ok: true, user };
};

// Disconnects. Conversations that already exist are kept in the person's history.
export const unlinkPlatform = async ({ user, platform }) => {
  await PlatformIdentity.deleteMany({ user: user._id, platform });
  await ConnectedPlatform.deleteOne({ user: user._id, platform });
};