const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// DEVELOPMENT MODE: no real AI. This lets you test the whole app screens for free.
export const generateWithMock = async ({ system = "", messages }) => {
  await sleep(700);

  const lastUserMessage = [...messages].reverse().find((item) => item.role === "user");
  const text = (lastUserMessage?.content || "").replace(/\s+/g, " ");
  const preview = text.length > 200 ? `${text.slice(0, 200)}...` : text;

  // Lets you check that saved memories and documents really reach the AI request
  const memoryMatch = system.match(/Saved notes from the person \((\d+)\)/);
  const noteCount = memoryMatch ? Number(memoryMatch[1]) : 0;

  const documentMatch = system.match(/<document name="([^"]*)">\n([\s\S]*?)\n<\/document>/);
  const documentLine = documentMatch
    ? `Document attached: "${documentMatch[1]}" (${documentMatch[2].length.toLocaleString()} characters read)`
    : "Document attached: none";

  // Lets you check that an image really reaches the AI request
  const image = lastUserMessage?.images?.[0];
  const imageLine = image
    ? `Image received: ${image.mimeType}, about ${Math.max(1, Math.round((image.data.length * 0.75) / 1024))} KB (it is NOT analysed in development mode)`
    : "Image received: none";

  return [
    "**Development mode: no real AI is connected.**",
    "",
    `You wrote: "${preview}"`,
    "",
    `Saved memories included in this request: ${noteCount}`,
    "",
    documentLine,
    "",
    imageLine,
    "",
    "This reply is simulated by OmniBuddy's built-in test provider so you can try the screens. To get real answers, add an AI provider in `server/.env`, then restart the server.",
  ].join("\n");
};