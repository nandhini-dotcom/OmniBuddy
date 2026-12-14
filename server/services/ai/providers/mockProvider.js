const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// DEVELOPMENT MODE: no real AI. This lets you test the whole chat screen for free.
export const generateWithMock = async ({ system = "", messages }) => {
  await sleep(700);

  const lastUserMessage = [...messages].reverse().find((item) => item.role === "user");
  const text = (lastUserMessage?.content || "").replace(/\s+/g, " ");
  const preview = text.length > 200 ? `${text.slice(0, 200)}...` : text;

  // Lets you check that saved memories really reach the AI request
  const match = system.match(/Saved notes from the person \((\d+)\)/);
  const noteCount = match ? Number(match[1]) : 0;

  return [
    "**Development mode: no real AI is connected.**",
    "",
    `You wrote: "${preview}"`,
    "",
    `Saved memories included in this request: ${noteCount}`,
    "",
    "This reply is simulated by OmniBuddy's built-in test provider so you can try the chat screen. To get real answers, set `AI_PROVIDER`, `AI_API_KEY` and `AI_MODEL` in `server/.env`, then restart the server.",
  ].join("\n");
};