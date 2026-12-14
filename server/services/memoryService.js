import Memory from "../models/Memory.js";

const MAX_MEMORIES_IN_PROMPT = 30;

// The saved notes that are added to the AI's instructions.
// Returns nothing if the user turned personal memory off in Settings.
export const getMemoriesForPrompt = async (user) => {
  if (!user.memoryEnabled) return [];

  const rows = await Memory.find({ user: user._id })
    .sort({ createdAt: -1 })
    .limit(MAX_MEMORIES_IN_PROMPT)
    .lean();

  return rows.reverse().map((row) => row.content); // oldest first
};